'use client';

import Navbar from '@/components/Navbar';
import { AnimeSearchResult, getTrendingAnime, searchAnime } from '@/lib/anilist';
import { getImageUrl, getPopularMovies, getPopularTV, getTrending, Movie, searchMulti, discoverMedia } from '@/lib/tmdb';
import { Film, Grid, List, Loader2, Play, Search, Sparkles, Tv, Users, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

type MediaType = 'all' | 'movie' | 'tv' | 'anime';
type ViewMode = 'grid' | 'list';

const GENRES = [
    { id: 'all', name: 'All Genres' },
    { id: 'action', name: 'Action' },
    { id: 'comedy', name: 'Comedy' },
    { id: 'drama', name: 'Drama' },
    { id: 'horror', name: 'Horror' },
    { id: 'romance', name: 'Romance' },
    { id: 'sci-fi', name: 'Sci-Fi' },
    { id: 'thriller', name: 'Thriller' },
    { id: 'animation', name: 'Animation' },
    { id: 'family', name: 'Family' },
    { id: 'mystery', name: 'Mystery' },
];

const TMDB_GENRES: Record<string, { movie: string; tv: string }> = {
    action: { movie: '28', tv: '10759' },
    comedy: { movie: '35', tv: '35' },
    drama: { movie: '18', tv: '18' },
    horror: { movie: '27', tv: '27' },
    romance: { movie: '10749', tv: '10749' },
    'sci-fi': { movie: '878', tv: '10765' },
    thriller: { movie: '53', tv: '80' },
    animation: { movie: '16', tv: '16' },
    family: { movie: '10751', tv: '10751' },
    mystery: { movie: '9648', tv: '9648' },
};

const TMDB_PROVIDERS: Record<string, string> = {
    netflix: '8',
    'amazon-prime': '9',
    'disney-plus': '337',
    'apple-tv': '350',
    'jio-cinema': '220',
};

const LANGUAGES = [
    { id: 'all', name: 'All Languages', tmdb: '' },
    { id: 'hi', name: 'Bollywood (Hindi)', tmdb: 'hi' },
    { id: 'te', name: 'Tollywood (Telugu)', tmdb: 'te' },
    { id: 'south', name: 'South Indian (All)', tmdb: 'te|ta|ml|kn' },
    { id: 'ta', name: 'Kollywood (Tamil)', tmdb: 'ta' },
    { id: 'ml', name: 'Mollywood (Malayalam)', tmdb: 'ml' },
    { id: 'kn', name: 'Sandalwood (Kannada)', tmdb: 'kn' },
    { id: 'en', name: 'Hollywood (English)', tmdb: 'en' },
    { id: 'ko', name: 'Korean', tmdb: 'ko' },
    { id: 'ja', name: 'Japanese', tmdb: 'ja' },
];

const LANGUAGE_MAP: Record<string, { label: string; tmdb: string }> = Object.fromEntries(
    LANGUAGES.filter((l) => l.id !== 'all').map((l) => [l.id, { label: l.name, tmdb: l.tmdb }])
);

function buildBrowseDiscoverParams(
    pageNum: number,
    genre: string,
    provider: string,
    lang: string
): { movie: Record<string, string>; tv: Record<string, string> } {
    const base: Record<string, string> = { page: String(pageNum), sort_by: 'popularity.desc' };
    const paramsMovie: Record<string, string> = { ...base };
    const paramsTV: Record<string, string> = { ...base };

    if (provider !== 'all') {
        const providerId = TMDB_PROVIDERS[provider];
        if (providerId) {
            const watchRegion = provider === 'jio-cinema' ? 'IN' : 'US';
            paramsMovie.with_watch_providers = providerId;
            paramsMovie.watch_region = watchRegion;
            paramsTV.with_watch_providers = providerId;
            paramsTV.watch_region = watchRegion;
        }
    }

    if (genre !== 'all') {
        const genreIds = TMDB_GENRES[genre];
        if (genreIds) {
            paramsMovie.with_genres = genreIds.movie;
            paramsTV.with_genres = genreIds.tv;
        }
    }

    if (lang !== 'all' && LANGUAGE_MAP[lang]) {
        const tmdbLang = LANGUAGE_MAP[lang].tmdb;
        paramsMovie.with_original_language = tmdbLang;
        paramsMovie['vote_count.gte'] = '25';
        paramsTV.with_original_language = tmdbLang;
        paramsTV['vote_count.gte'] = '15';
    }

    return { movie: paramsMovie, tv: paramsTV };
}

const mediaKey = (item: Movie) => `${item.media_type || 'movie'}:${item.imdbID || item.id}`;

function uniqueMedia(items: Movie[]) {
    const seen = new Set<string>();
    return items.filter((item) => {
        const key = mediaKey(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function BrowseContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const typeFromUrl = searchParams.get('type') as MediaType | null;
    const genreFromUrl = searchParams.get('genre');
    const providerFromUrl = searchParams.get('provider');
    const langFromUrl = searchParams.get('lang');
    const queryFromUrl = searchParams.get('q');

    const [searchQuery, setSearchQuery] = useState(queryFromUrl || '');
    const [mediaType, setMediaType] = useState<MediaType>(typeFromUrl || 'all');
    const [genre, setGenre] = useState(genreFromUrl || 'all');
    const [provider, setProvider] = useState(providerFromUrl || 'all');
    const [lang, setLang] = useState(langFromUrl || 'all');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isSearching, setIsSearching] = useState(false);

    const [movies, setMovies] = useState<Movie[]>([]);
    const [tvShows, setTvShows] = useState<Movie[]>([]);
    const [animeList, setAnimeList] = useState<AnimeSearchResult[]>([]);
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [animeSearchResults, setAnimeSearchResults] = useState<AnimeSearchResult[]>([]);

    const observerTargetRef = useRef<HTMLDivElement>(null);

    // Sync state variables when search query parameters change
    useEffect(() => {
        setMediaType(typeFromUrl || 'all');
        setGenre(genreFromUrl || 'all');
        setProvider(providerFromUrl || 'all');
        setLang(langFromUrl || 'all');
        setSearchQuery(queryFromUrl || '');
    }, [typeFromUrl, genreFromUrl, providerFromUrl, langFromUrl, queryFromUrl]);

    // Load initial data based on current active filters
    useEffect(() => {
        let isMounted = true;

        const loadInitialData = async () => {
            setIsLoading(true);
            setPage(1);
            setHasMore(true);

            try {
                if (genre !== 'all' || provider !== 'all' || lang !== 'all') {
                    const { movie: paramsMovie, tv: paramsTV } = buildBrowseDiscoverParams(1, genre, provider, lang);

                    const [discoveredMovies, discoveredTV] = await Promise.all([
                        discoverMedia('movie', paramsMovie),
                        discoverMedia('tv', paramsTV),
                    ]);

                    if (isMounted) {
                        setMovies(uniqueMedia(discoveredMovies));
                        setTvShows(uniqueMedia(discoveredTV));
                        setAnimeList([]);
                    }
                } else {
                    const [trending, popularMovies, popularTV, trendingAnime] = await Promise.all([
                        getTrending(1),
                        getPopularMovies(1),
                        getPopularTV(1),
                        getTrendingAnime(1),
                    ]);

                    if (isMounted) {
                        setMovies(uniqueMedia([...trending, ...popularMovies]));
                        setTvShows(uniqueMedia(popularTV));
                        setAnimeList(trendingAnime);
                    }
                }
            } catch (error) {
                console.error('Error loading browse data:', error);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        loadInitialData();

        return () => {
            isMounted = false;
        };
    }, [genre, provider, lang]);

    // Infinite Scroll: Load Next Page
    const loadMore = useCallback(async () => {
        if (isLoading || isLoadingMore || !hasMore || searchQuery.trim()) return;

        setIsLoadingMore(true);
        const nextPage = page + 1;

        try {
            if (genre !== 'all' || provider !== 'all' || lang !== 'all') {
                const { movie: paramsMovie, tv: paramsTV } = buildBrowseDiscoverParams(nextPage, genre, provider, lang);

                const [discoveredMovies, discoveredTV] = await Promise.all([
                    discoverMedia('movie', paramsMovie),
                    discoverMedia('tv', paramsTV),
                ]);

                const newMovies = discoveredMovies || [];
                const newTV = discoveredTV || [];

                if (newMovies.length === 0 && newTV.length === 0) {
                    setHasMore(false);
                } else {
                    setMovies((prev) => uniqueMedia([...prev, ...newMovies]));
                    setTvShows((prev) => uniqueMedia([...prev, ...newTV]));
                    setPage(nextPage);
                }
            } else {
                const [popularMovies, popularTV, trendingAnime] = await Promise.all([
                    getPopularMovies(nextPage),
                    getPopularTV(nextPage),
                    getTrendingAnime(nextPage),
                ]);

                const newMovies = popularMovies || [];
                const newTV = popularTV || [];
                const newAnime = trendingAnime || [];

                if (newMovies.length === 0 && newTV.length === 0 && newAnime.length === 0) {
                    setHasMore(false);
                } else {
                    setMovies((prev) => uniqueMedia([...prev, ...newMovies]));
                    setTvShows((prev) => uniqueMedia([...prev, ...newTV]));
                    setAnimeList((prev) => [...prev, ...newAnime]);
                    setPage(nextPage);
                }
            }
        } catch (error) {
            console.error('Error loading more items:', error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [isLoading, isLoadingMore, hasMore, searchQuery, page, genre, provider, lang]);

    // Attach IntersectionObserver for Endless Scroll
    useEffect(() => {
        const target = observerTargetRef.current;
        if (!target) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isLoading && !isLoadingMore && hasMore && !searchQuery.trim()) {
                    loadMore();
                }
            },
            { threshold: 0.1, rootMargin: '300px' }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [isLoading, isLoadingMore, hasMore, searchQuery, loadMore]);

    // Search with debounce
    const performSearch = useCallback(async (query: string) => {
        if (!query.trim()) {
            setSearchResults([]);
            setAnimeSearchResults([]);
            setIsSearching(false);
            return;
        }

        setIsSearching(true);
        try {
            if (mediaType === 'anime') {
                const animeResults = await searchAnime(query);
                setAnimeSearchResults(animeResults);
            } else {
                const results = await searchMulti(query);
                setSearchResults(results);
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setIsSearching(false);
        }
    }, [mediaType]);

    useEffect(() => {
        const timer = setTimeout(() => {
            performSearch(searchQuery);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery, performSearch]);

    // Filter content based on type
    const getDisplayContent = (): Movie[] | AnimeSearchResult[] => {
        if (searchQuery.trim()) {
            if (mediaType === 'anime') {
                return animeSearchResults;
            }
            const filtered = searchResults.filter(item => {
                if (mediaType === 'all') return true;
                return item.media_type === mediaType;
            });
            return uniqueMedia(filtered);
        }

        if (mediaType === 'movie') return uniqueMedia(movies.filter(m => m.media_type !== 'tv'));
        if (mediaType === 'tv') return uniqueMedia(tvShows);
        if (mediaType === 'anime') return animeList;
        return uniqueMedia([...movies, ...tvShows]);
    };

    const displayContent = getDisplayContent();

    const handleWatchTogether = (e: React.MouseEvent, movie: Movie) => {
        e.preventDefault();
        e.stopPropagation();
        const id = movie.imdbID || movie.id;
        const type = movie.media_type || 'movie';
        router.push(`/room/create?type=${type}&id=${id}`);
    };

    return (
        <main className="min-h-screen bg-bg-primary">
            <Navbar />

            <div className="pt-20 pb-12">
                {/* Hero Search Section */}
                <div className="relative py-12 px-4 overflow-hidden">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[380px] ambient-glow-red pointer-events-none -z-10" />
                    <div className="max-w-4xl mx-auto text-center">
                        <div className="inline-flex items-center gap-2 liquid-glass-pill rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-accent mb-4">
                            <Sparkles className="w-3.5 h-3.5 text-accent" />
                            Endless Discovery
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black mb-3 tracking-tight text-white">
                            Discover &amp; Watch <span className="text-accent">Together</span>
                        </h1>
                        <p className="text-text-secondary mb-8 font-medium">
                            Explore trending cinema, TV sagas, and anime curated in fluid glass
                        </p>

                        {/* Liquid Glass Search Bar */}
                        <div className="relative max-w-2xl mx-auto">
                            <div className="liquid-glass-panel rounded-full p-1.5 shadow-2xl flex items-center">
                                <Search className="ml-4 w-5 h-5 text-white/50" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search movies, TV shows, and anime..."
                                    className="w-full px-4 py-2.5 bg-transparent text-white placeholder-white/40
                                             text-base md:text-lg outline-none font-medium"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        className="mr-2 w-8 h-8 rounded-full liquid-glass-pill flex items-center justify-center hover:text-white cursor-pointer"
                                    >
                                        <X className="w-4 h-4 text-white/60" />
                                    </button>
                                )}
                                {isSearching && (
                                    <Loader2 className="mr-4 w-5 h-5 text-accent animate-spin" />
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="px-4 py-4 border-b border-white/5">
                    <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-3">
                            {/* Type Filter Liquid Glass Track */}
                            <div className="liquid-glass-track rounded-full p-1 flex flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
                                <button
                                    onClick={() => setMediaType('all')}
                                    className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0
                                              ${mediaType === 'all' ? 'liquid-btn-accent' : 'text-white/70 hover:text-white'}`}
                                >
                                    All
                                </button>
                                <button
                                    onClick={() => setMediaType('movie')}
                                    className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0
                                              ${mediaType === 'movie' ? 'liquid-btn-accent' : 'text-white/70 hover:text-white'}`}
                                >
                                    <Film className="w-3.5 h-3.5" />
                                    Movies
                                </button>
                                <button
                                    onClick={() => setMediaType('tv')}
                                    className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0
                                              ${mediaType === 'tv' ? 'liquid-btn-accent' : 'text-white/70 hover:text-white'}`}
                                >
                                    <Tv className="w-3.5 h-3.5" />
                                    TV Shows
                                </button>
                                <button
                                    onClick={() => setMediaType('anime')}
                                    className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0
                                              ${mediaType === 'anime' ? 'liquid-btn-accent' : 'text-white/70 hover:text-white'}`}
                                >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    Anime
                                </button>
                            </div>

                            {/* Genre Filter */}
                            <div className="relative">
                                <select
                                    value={genre}
                                    onChange={(e) => {
                                        const newGenre = e.target.value;
                                        const params = new URLSearchParams(searchParams.toString());
                                        if (newGenre === 'all') {
                                            params.delete('genre');
                                        } else {
                                            params.set('genre', newGenre);
                                        }
                                        router.push(`/browse?${params.toString()}`);
                                    }}
                                    className="appearance-none px-4 py-2 pr-10 liquid-glass-pill rounded-full
                                             text-xs sm:text-sm font-semibold outline-none text-white/90 cursor-pointer bg-transparent"
                                >
                                    {GENRES.map((g) => (
                                        <option key={g.id} value={g.id} className="bg-[#121216] text-white">{g.name}</option>
                                    ))}
                                </select>
                                <svg className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/50 pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                            </div>

                            {/* Language / Cinema Filter */}
                            <div className="relative">
                                <select
                                    value={lang}
                                    aria-label="Filter by cinema or language"
                                    onChange={(e) => {
                                        const newLang = e.target.value;
                                        const params = new URLSearchParams(searchParams.toString());
                                        if (newLang === 'all') {
                                            params.delete('lang');
                                        } else {
                                            params.set('lang', newLang);
                                        }
                                        router.push(`/browse?${params.toString()}`);
                                    }}
                                    className="appearance-none px-4 py-2 pr-10 liquid-glass-pill rounded-full
                                             text-xs sm:text-sm font-semibold outline-none text-white/90 cursor-pointer bg-transparent"
                                >
                                    {LANGUAGES.map((l) => (
                                        <option key={l.id} value={l.id} className="bg-[#121216] text-white">{l.name}</option>
                                    ))}
                                </select>
                                <svg className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/50 pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                            </div>
                        </div>

                        {/* View Toggle */}
                        <div className="liquid-glass-pill p-1 rounded-full flex items-center gap-1">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-1.5 rounded-full transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'}`}
                            >
                                <Grid className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-1.5 rounded-full transition-all cursor-pointer ${viewMode === 'list' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'}`}
                            >
                                <List className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Results */}
                <div className="px-4 py-8">
                    <div className="max-w-7xl mx-auto">
                        {/* Results Count */}
                        <div className="flex items-center justify-between mb-6">
                            <p className="text-text-secondary font-medium">
                                {searchQuery ? (
                                    <>Showing {displayContent.length} results for <span className="text-white">&quot;{searchQuery}&quot;</span></>
                                ) : (
                                    <>
                                        Showing {displayContent.length} titles
                                        {(genre !== 'all' || lang !== 'all') && (
                                            <>
                                                {' '}in{' '}
                                                <span className="text-accent capitalize font-semibold">
                                                    {[
                                                        lang !== 'all' ? (LANGUAGE_MAP[lang]?.label || lang) : null,
                                                        genre !== 'all' ? genre : null,
                                                    ].filter(Boolean).join(' · ')}
                                                </span>
                                            </>
                                        )}
                                        {provider !== 'all' && (
                                            <>
                                                {' '}on{' '}
                                                <span className="text-accent capitalize font-semibold">
                                                    {provider.replace('-', ' ')}
                                                </span>
                                            </>
                                        )}
                                    </>
                                )}
                            </p>
                        </div>

                        {isLoading ? (
                            <div className="flex items-center justify-center py-20">
                                <Loader2 className="w-12 h-12 animate-spin text-accent" />
                            </div>
                        ) : displayContent.length === 0 ? (
                            <div className="text-center py-20">
                                <Film className="w-16 h-16 text-text-muted mx-auto mb-4" />
                                <h3 className="text-xl font-semibold mb-2">No results found</h3>
                                <p className="text-text-secondary">Try adjusting your search or filters</p>
                            </div>
                        ) : viewMode === 'grid' ? (
                            /* Grid View */
                            <>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                                    {mediaType === 'anime' ? (
                                        /* Anime Cards */
                                        (displayContent as AnimeSearchResult[]).map((anime, index) => (
                                            <Link
                                                key={anime.id}
                                                href={`/details/anime/${anime.id}`}
                                                prefetch={false}
                                                className="group select-none"
                                            >
                                                <div className="liquid-poster-frame aspect-[2/3] relative rounded-2xl overflow-hidden bg-[#101014] shadow-lg transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-[0_16px_36px_rgba(0,0,0,0.85)]">
                                                    <Image
                                                        src={anime.coverImage.large}
                                                        alt={anime.title.english || anime.title.romaji}
                                                        fill
                                                        priority={index < 4}
                                                        decoding="async"
                                                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
                                                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />

                                                    {/* Overlay */}
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent 
                                                                  opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                                                        <div className="flex items-center gap-1.5 mb-2.5">
                                                            <span className="liquid-poster-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white">
                                                                {anime.format || 'Anime'}
                                                            </span>
                                                            {anime.averageScore && (
                                                                <span className="liquid-poster-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold text-yellow-400">
                                                                    ★ {(anime.averageScore / 10).toFixed(1)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <span className="flex-1 liquid-btn-accent rounded-full text-white text-xs 
                                                                           py-2 px-3 flex items-center justify-center gap-1 font-bold">
                                                                <Play className="w-3 h-3 fill-white" />
                                                                Watch
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <h3 className="mt-2 text-xs sm:text-sm font-bold truncate text-white group-hover:text-accent transition-colors">
                                                    {anime.title.english || anime.title.romaji}
                                                </h3>
                                                <p className="text-[11px] font-medium text-text-muted mt-0.5">
                                                    {anime.episodes ? `${anime.episodes} Episodes` : 'Ongoing'}
                                                </p>
                                            </Link>
                                        ))
                                    ) : (
                                        /* Movie/TV Cards */
                                        (displayContent as Movie[]).map((item, index) => (
                                            <Link
                                                key={mediaKey(item)}
                                                href={`/details/${item.media_type || 'movie'}/${item.imdbID || item.id}`}
                                                prefetch={false}
                                                className="group select-none"
                                            >
                                                <div className="liquid-poster-frame aspect-[2/3] relative rounded-2xl overflow-hidden bg-[#101014] shadow-lg transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-[0_16px_36px_rgba(0,0,0,0.85)]">
                                                    <Image
                                                        src={getImageUrl(item.poster_path, 'w342')}
                                                        alt={item.title || item.name || ''}
                                                        fill
                                                        priority={index < 4}
                                                        decoding="async"
                                                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
                                                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />

                                                    {/* Overlay */}
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent 
                                                                  opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                                                        <div className="flex items-center gap-1.5 mb-2.5">
                                                            <span className="liquid-poster-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white">
                                                                {item.media_type === 'tv' ? 'TV' : 'Movie'}
                                                            </span>
                                                            {item.vote_average > 0 && (
                                                                <span className="liquid-poster-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold text-yellow-400">
                                                                    ★ {item.vote_average.toFixed(1)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <span className="flex-1 liquid-btn-accent rounded-full text-white text-xs 
                                                                           py-2 px-3 flex items-center justify-center gap-1 font-bold">
                                                                <Play className="w-3 h-3 fill-white" />
                                                                Watch
                                                            </span>
                                                            <button
                                                                onClick={(e) => handleWatchTogether(e, item)}
                                                                title="Watch Party"
                                                                className="liquid-glass-pill rounded-full text-white text-xs 
                                                                         w-8 h-8 flex items-center justify-center hover:text-white cursor-pointer"
                                                            >
                                                                <Users className="w-3.5 h-3.5 text-accent" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                                <h3 className="mt-2 text-xs sm:text-sm font-bold truncate text-white group-hover:text-accent transition-colors">
                                                    {item.title || item.name}
                                                </h3>
                                                <p className="text-[11px] font-medium text-text-muted mt-0.5">
                                                    {item.release_date ? new Date(item.release_date).getFullYear() : item.first_air_date ? new Date(item.first_air_date).getFullYear() : ''}
                                                </p>
                                            </Link>
                                        ))
                                    )}
                                </div>

                                {/* Infinite Scroll Loader Sentinel */}
                                <div ref={observerTargetRef} className="py-12 flex flex-col items-center justify-center min-h-[100px]">
                                    {isLoadingMore && (
                                        <div className="flex items-center gap-3 text-accent font-semibold liquid-glass-panel px-6 py-3 rounded-full shadow-lg">
                                            <Loader2 className="w-4 h-4 animate-spin text-accent" />
                                            <span className="text-sm">Loading more titles...</span>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            /* List View */
                            <>
                                <div className="space-y-3">
                                    {mediaType === 'anime' ? (
                                        (displayContent as AnimeSearchResult[]).map((anime) => (
                                            <Link
                                                key={anime.id}
                                                href={`/details/anime/${anime.id}`}
                                                prefetch={false}
                                                className="liquid-glass-card flex items-center gap-4 p-3 rounded-2xl hover:bg-white/[0.06] transition-all group"
                                            >
                                                <div className="relative w-14 h-20 sm:w-16 sm:h-24 rounded-xl overflow-hidden bg-[#101014] shrink-0 border border-white/10">
                                                    <Image
                                                        src={anime.coverImage.large}
                                                        alt={anime.title.english || anime.title.romaji}
                                                        fill
                                                        decoding="async"
                                                        sizes="64px"
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="text-sm sm:text-base font-bold text-white truncate group-hover:text-accent transition-colors">
                                                        {anime.title.english || anime.title.romaji}
                                                    </h3>
                                                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-white/60 font-medium">
                                                        <span className="liquid-poster-badge px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                                            {anime.format || 'Anime'}
                                                        </span>
                                                        {anime.episodes && <span>{anime.episodes} {anime.episodes === 1 ? 'Episode' : 'Episodes'}</span>}
                                                        {anime.averageScore && (
                                                            <span className="text-yellow-400 font-bold">
                                                                ★ {(anime.averageScore / 10).toFixed(1)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <span className="liquid-btn-accent rounded-full px-4 py-2 text-xs font-bold text-white hidden sm:inline-flex items-center gap-1.5 shrink-0">
                                                    <Play className="w-3.5 h-3.5 fill-white" />
                                                    Details
                                                </span>
                                            </Link>
                                        ))
                                    ) : (
                                        (displayContent as Movie[]).map((item) => {
                                            const itemTitle = item.title || item.name || 'Untitled';
                                            const itemYear = (item.release_date || item.first_air_date)?.slice(0, 4);
                                            return (
                                                <Link
                                                    key={`${item.media_type || 'movie'}:${item.id}`}
                                                    href={`/details/${item.media_type || 'movie'}/${item.imdbID || item.id}`}
                                                    prefetch={false}
                                                    className="liquid-glass-card flex items-center gap-4 p-3 rounded-2xl hover:bg-white/[0.06] transition-all group"
                                                >
                                                    <div className="relative w-14 h-20 sm:w-16 sm:h-24 rounded-xl overflow-hidden bg-[#101014] shrink-0 border border-white/10">
                                                        <Image
                                                            src={getImageUrl(item.poster_path, 'w185')}
                                                            alt={itemTitle}
                                                            fill
                                                            decoding="async"
                                                            sizes="64px"
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-sm sm:text-base font-bold text-white truncate group-hover:text-accent transition-colors">
                                                            {itemTitle}
                                                        </h3>
                                                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-white/60 font-medium">
                                                            <span className="liquid-poster-badge px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                                                {item.media_type === 'tv' ? 'TV' : 'Movie'}
                                                            </span>
                                                            {itemYear && <span>{itemYear}</span>}
                                                            {item.vote_average > 0 && (
                                                                <span className="text-yellow-400 font-bold">
                                                                    ★ {item.vote_average.toFixed(1)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {item.overview && (
                                                            <p className="text-xs text-white/45 line-clamp-1 mt-1.5 hidden sm:block">
                                                                {item.overview}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={(e) => handleWatchTogether(e, item)}
                                                        title="Watch Party"
                                                        className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white hover:text-white cursor-pointer shrink-0"
                                                    >
                                                        <Users className="w-4 h-4 text-accent" />
                                                    </button>
                                                </Link>
                                            );
                                        })
                                    )}
                                </div>
                                <div ref={observerTargetRef} className="py-12 flex flex-col items-center justify-center min-h-[100px]">
                                    {isLoadingMore && (
                                        <div className="flex items-center gap-3 text-accent font-semibold liquid-glass-panel px-6 py-3 rounded-full shadow-lg">
                                            <Loader2 className="w-4 h-4 animate-spin text-accent" />
                                            <span className="text-sm">Loading more titles...</span>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}

export default function BrowsePage() {
    return (
        <Suspense fallback={
            <main className="min-h-screen bg-bg-primary flex items-center justify-center">
                <Loader2 className="w-12 h-12 animate-spin text-accent" />
            </main>
        }>
            <BrowseContent />
        </Suspense>
    );
}
