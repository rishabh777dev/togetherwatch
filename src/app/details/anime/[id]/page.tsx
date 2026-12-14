'use client';

import { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ShareButton from '@/components/ShareButton';
import WatchlistButton from '@/components/WatchlistButton';
import ActorsRow from '@/components/ActorsRow';
import { Anime, getAnimeDetails } from '@/lib/anilist';
import { getMovieDetails, getTVDetails, Movie, searchMulti } from '@/lib/tmdb';
import { ArrowLeft, Clock, ExternalLink, Film, Play, Star, Users, X } from 'lucide-react';

function sanitizeHtml(html: string): string {
    return html
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
        .replace(/\son\w+="[^"]*"/gi, '')
        .replace(/\son\w+='[^']*'/gi, '')
        .replace(/javascript:/gi, '');
}

export default function AnimeDetailsPage() {
    return (
        <Suspense fallback={<AnimeDetailsSkeleton />}>
            <AnimeDetailsContent />
        </Suspense>
    );
}

function AnimeDetailsContent() {
    const params = useParams();
    const router = useRouter();
    const idParam = params.id as string;

    const [anime, setAnime] = useState<Anime | null>(null);
    const [tmdbDetails, setTmdbDetails] = useState<Movie | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showTrailerModal, setShowTrailerModal] = useState(false);

    useEffect(() => {
        let isMounted = true;
        async function loadAnime() {
            setLoading(true);
            setError(null);
            try {
                const data = await getAnimeDetails(parseInt(idParam, 10));
                if (!data) {
                    if (isMounted) setError('Could not find details for this anime.');
                    return;
                }
                if (!isMounted) return;
                setAnime(data);
                setLoading(false);

                const searchTitle = data.title.english || data.title.romaji;
                if (searchTitle) {
                    const desiredType = data.format === 'MOVIE' ? 'movie' : 'tv';
                    const results = await searchMulti(searchTitle).catch(() => []);
                    const best =
                        results.find((r) => r.media_type === desiredType && r.original_language === 'ja') ||
                        results.find((r) => r.media_type === desiredType) ||
                        results[0];

                    if (best?.id && isMounted) {
                        const richTmdb =
                            best.media_type === 'movie'
                                ? await getMovieDetails(best.id).catch(() => null)
                                : await getTVDetails(best.id).catch(() => null);
                        if (isMounted && richTmdb) {
                            setTmdbDetails(richTmdb);
                        }
                    }
                }
            } catch {
                if (isMounted) setError('An error occurred while loading anime details.');
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        loadAnime();
        return () => {
            isMounted = false;
        };
    }, [idParam]);

    if (loading) {
        return <AnimeDetailsSkeleton />;
    }

    if (error || !anime) {
        return (
            <main className="min-h-screen bg-[#070709] text-white">
                <Navbar />
                <div className="pt-32 px-4 flex flex-col items-center justify-center text-center">
                    <div className="liquid-glass-panel p-8 rounded-3xl max-w-md w-full">
                        <Film className="w-12 h-12 text-accent mx-auto mb-4" />
                        <h1 className="text-xl font-bold mb-2">Anime Not Found</h1>
                        <p className="text-white/60 text-sm mb-6">{error || 'Unable to load anime details.'}</p>
                        <button
                            onClick={() => router.back()}
                            className="liquid-glass-pill px-6 py-2.5 rounded-full text-sm font-bold text-white hover:bg-white/10 transition-all cursor-pointer"
                        >
                            Go Back
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    const title = anime.title.english || anime.title.romaji || 'Untitled Anime';
    const romajiSubtitle = anime.title.english && anime.title.romaji !== anime.title.english ? anime.title.romaji : null;
    const heroImage = anime.bannerImage || anime.coverImage?.extraLarge || anime.coverImage?.large;
    const score = anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null;
    const totalEpisodes = anime.episodes || 12;
    const studioName = anime.studios?.nodes?.[0]?.name || 'N/A';
    const formattedDuration = anime.duration ? `${anime.duration}m / ep` : '24m / ep';
    const trailerId = anime.trailer?.site === 'youtube' ? anime.trailer.id : null;
    const watchUrl = `/watch/anime/${idParam}`;
    const watchTogetherUrl = tmdbDetails?.id
        ? `/room/create?type=${tmdbDetails.media_type || 'tv'}&id=${tmdbDetails.id}&s=1&e=1`
        : '/room/create';

    const recommendations = (anime.recommendations?.nodes || [])
        .map((n) => n.mediaRecommendation)
        .filter((item): item is NonNullable<typeof item> => Boolean(item?.id));

    return (
        <main className="min-h-screen bg-[#070709] text-text-primary selection:bg-accent/30 selection:text-white relative overflow-x-hidden">
            <Navbar />

            {/* Ambient Liquid Glass Refraction Glow Blobs */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                <div className="absolute -top-[10%] -left-[10%] w-[700px] h-[700px] rounded-full bg-accent/15 filter blur-[140px] opacity-60" />
                <div className="absolute top-[20%] -right-[15%] w-[800px] h-[800px] rounded-full bg-cyan-500/10 filter blur-[160px] opacity-50" />
                <div className="absolute bottom-[20%] left-[20%] w-[600px] h-[600px] rounded-full bg-amber-500/15 filter blur-[150px] opacity-40" />
            </div>

            {/* HERO SECTION */}
            <div className="relative w-full min-h-screen flex items-end overflow-hidden pb-8 pt-24">
                <div className="absolute inset-0 z-0">
                    {heroImage ? (
                        <Image
                            src={heroImage}
                            alt={title}
                            fill
                            priority
                            sizes="100vw"
                            className="object-cover object-center filter brightness-[0.65] contrast-[1.08] saturate-[110%]"
                        />
                    ) : (
                        <div className="w-full h-full bg-[#0a0a0e]" />
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/80 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/95 via-[#070709]/65 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/60 via-transparent to-transparent" />
                </div>

                <div className="relative z-10 w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-14">
                    <button
                        onClick={() => router.back()}
                        className="liquid-glass-pill mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white transition-all cursor-pointer group"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                        <span>Back</span>
                    </button>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
                        {/* LEFT COLUMN */}
                        <div className="lg:col-span-8 flex flex-col justify-end">
                            {anime.genres && anime.genres.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 mb-3.5">
                                    {anime.genres.slice(0, 5).map((genre) => (
                                        <span
                                            key={genre}
                                            className="liquid-glass-pill px-3 py-1 rounded-full text-xs font-bold text-white/90 tracking-wide uppercase shadow-sm cursor-default"
                                        >
                                            {genre}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white tracking-tight leading-[1.05] drop-shadow-[0_4px_35px_rgba(0,0,0,0.95)] mb-3">
                                {title}
                            </h1>

                            {romajiSubtitle && (
                                <p className="text-base sm:text-lg italic text-white/70 font-medium mb-5 drop-shadow-sm">
                                    {romajiSubtitle}
                                </p>
                            )}

                            {/* Action Buttons Bar */}
                            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-6">
                                <Link
                                    href={watchUrl}
                                    className="liquid-btn-primary flex items-center gap-2.5 px-8 sm:px-10 py-3.5 rounded-full font-black text-black text-sm sm:text-base group"
                                >
                                    <Play className="w-5 h-5 fill-black group-hover:scale-110 transition-transform" />
                                    <span>Play</span>
                                </Link>

                                <div className="flex items-center">
                                    <WatchlistButton
                                        item={{
                                            id: idParam,
                                            title,
                                            poster_path: anime.coverImage?.large || null,
                                            media_type: 'anime',
                                            vote_average: anime.averageScore ? anime.averageScore / 10 : 0,
                                            release_date: anime.seasonYear ? String(anime.seasonYear) : undefined,
                                        }}
                                        variant="full"
                                    />
                                </div>

                                <Link
                                    href={watchTogetherUrl}
                                    className="liquid-btn-accent flex items-center gap-2 text-white px-6 sm:px-8 py-3.5 rounded-full font-bold text-sm sm:text-base"
                                    title="Host a synchronized watch party"
                                >
                                    <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <span>Watch Together</span>
                                </Link>

                                {trailerId && (
                                    <button
                                        onClick={() => setShowTrailerModal(true)}
                                        className="liquid-glass-pill flex items-center gap-2 text-white px-5 sm:px-6 py-3.5 rounded-full font-bold text-sm sm:text-base cursor-pointer"
                                    >
                                        <Film className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                                        <span>Trailer</span>
                                    </button>
                                )}

                                <ShareButton title={title} variant="hero" />
                            </div>

                            {/* Metadata Badges Row */}
                            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-6 text-xs sm:text-sm font-bold">
                                {anime.seasonYear && (
                                    <span className="liquid-glass-pill px-3 py-1 rounded-full text-white/90">
                                        {anime.seasonYear}
                                    </span>
                                )}

                                <span className="liquid-glass-pill px-3 py-1 rounded-full text-white/90 flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-white/60" />
                                    {formattedDuration}
                                </span>

                                <span className="liquid-glass-pill px-3 py-1 rounded-full text-cyan-300 font-black tracking-wider border-cyan-400/30">
                                    1080p FHD
                                </span>

                                {anime.format && (
                                    <span className="liquid-glass-pill px-3 py-1 rounded-full text-pink-300 uppercase">
                                        {anime.format}
                                    </span>
                                )}

                                {score && (
                                    <div className="liquid-glass-pill px-3 py-1 rounded-full text-yellow-400 flex items-center gap-1.5">
                                        <Star className="w-3.5 h-3.5 fill-yellow-400" />
                                        <span className="text-white font-black">{score}</span>
                                        <span className="text-white/40 text-[11px] font-semibold">AniList</span>
                                    </div>
                                )}
                            </div>

                            {/* Synopsis */}
                            <div
                                className="text-white/85 text-sm sm:text-base leading-relaxed max-w-3xl font-medium mb-2 drop-shadow-sm"
                                dangerouslySetInnerHTML={{
                                    __html: sanitizeHtml(anime.description || 'No synopsis available for this anime.'),
                                }}
                            />
                        </div>

                        {/* RIGHT COLUMN: LIQUID GLASS MEDIA OVERVIEW SLATE */}
                        <div className="lg:col-span-4 w-full">
                            <div className="liquid-glass-panel rounded-[2rem] p-6 sm:p-7 overflow-hidden">
                                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
                                    <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-cyan-400 to-accent animate-pulse" />
                                    <span className="text-xs font-black uppercase tracking-[0.2em] text-white/70">
                                        Media Overview
                                    </span>
                                </div>

                                <div className="space-y-3.5 text-sm font-semibold relative z-10">
                                    <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                                        <span className="text-white/50">Format</span>
                                        <span className="text-white font-bold">{anime.format || 'TV'}</span>
                                    </div>

                                    <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                                        <span className="text-white/50">Episodes</span>
                                        <span className="text-white font-bold">{anime.episodes || 'Ongoing'}</span>
                                    </div>

                                    <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                                        <span className="text-white/50">Duration</span>
                                        <span className="text-white">{formattedDuration}</span>
                                    </div>

                                    <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                                        <span className="text-white/50">Quality</span>
                                        <span className="text-cyan-400 font-extrabold tracking-wide drop-shadow-[0_0_12px_rgba(6,182,212,0.5)]">
                                            1080p FHD
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                                        <span className="text-white/50">Studio</span>
                                        <span className="text-white text-right max-w-[60%] truncate font-medium">
                                            {studioName}
                                        </span>
                                    </div>

                                    {anime.status && (
                                        <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                                            <span className="text-white/50">Status</span>
                                            <span className="text-white capitalize">{anime.status.toLowerCase().replace(/_/g, ' ')}</span>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between pt-1">
                                        <span className="text-white/50">Database</span>
                                        <a
                                            href={`https://anilist.co/anime/${idParam}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 text-cyan-400 hover:underline text-xs font-bold"
                                        >
                                            <span>AniList #{idParam}</span>
                                            <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* LOWER SECTIONS */}
            <div className="relative z-10 w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-14 pb-20 space-y-14 mt-4">
                {/* Cast from TMDB enrichment if available */}
                {tmdbDetails?.credits?.cast && tmdbDetails.credits.cast.length > 0 && (
                    <section>
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-[3px] h-6 bg-accent rounded-full" />
                            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">Voice Cast</h2>
                        </div>
                        <ActorsRow cast={tmdbDetails.credits.cast} />
                    </section>
                )}

                {/* Episodes Quick-Play Grid */}
                <section className="liquid-glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl">
                    <div className="flex items-center justify-between gap-4 mb-5 pb-4 border-b border-white/10">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
                                <span className="w-1.5 h-6 bg-accent rounded-full" />
                                Episodes
                            </h2>
                            <p className="text-xs text-white/50 mt-1 font-medium">
                                {totalEpisodes} {totalEpisodes === 1 ? 'Episode' : 'Episodes'} available — tap any episode to start watching
                            </p>
                        </div>
                    </div>

                    <div
                        data-lenis-prevent
                        className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2.5 max-h-[340px] overflow-y-auto py-1 pr-1 no-scrollbar"
                    >
                        {Array.from({ length: totalEpisodes }, (_, i) => i + 1).map((ep) => (
                            <Link
                                key={ep}
                                href={`/watch/anime/${idParam}?e=${ep}`}
                                prefetch={false}
                                className="py-2.5 px-2 rounded-xl text-xs font-bold text-center liquid-glass-pill text-white/85 hover:text-white hover:border-accent/50 transition-all cursor-pointer"
                            >
                                EP {ep}
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Recommended Anime */}
                {recommendations.length > 0 && (
                    <section>
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-[3px] h-6 bg-accent rounded-full" />
                            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">You Might Also Like</h2>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                            {recommendations.slice(0, 12).map((rec) => {
                                const recTitle = rec.title.english || rec.title.romaji;
                                return (
                                    <Link
                                        key={rec.id}
                                        href={`/details/anime/${rec.id}`}
                                        prefetch={false}
                                        className="group cursor-pointer select-none block"
                                    >
                                        <div className="liquid-poster-frame relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-[#101014] shadow-lg transition-all duration-300 group-hover:scale-[1.04]">
                                            <Image
                                                src={rec.coverImage.large}
                                                alt={recTitle}
                                                fill
                                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                            {rec.averageScore && (
                                                <div className="absolute top-2.5 left-2.5 liquid-glass-pill rounded-full flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-black text-white z-10">
                                                    <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
                                                    <span>{(rec.averageScore / 10).toFixed(1)}</span>
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="mt-2.5 text-xs sm:text-sm font-bold text-white truncate group-hover:text-accent transition-colors">
                                            {recTitle}
                                        </h3>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}
            </div>

            {/* Trailer Modal */}
            {showTrailerModal && trailerId && (
                <div
                    data-lenis-prevent
                    className="fixed inset-0 z-50 bg-black/85 backdrop-blur-2xl flex items-center justify-center p-4 sm:p-8 animate-fade-in"
                    onClick={() => setShowTrailerModal(false)}
                >
                    <div
                        className="relative w-full max-w-5xl aspect-video rounded-3xl overflow-hidden shadow-2xl liquid-glass-panel"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setShowTrailerModal(false)}
                            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full liquid-glass-pill flex items-center justify-center text-white hover:bg-white/20 transition-all cursor-pointer"
                            aria-label="Close trailer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <iframe
                            src={`https://www.youtube.com/embed/${trailerId}?autoplay=1`}
                            className="w-full h-full border-0"
                            allowFullScreen
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        />
                    </div>
                </div>
            )}
        </main>
    );
}

function AnimeDetailsSkeleton() {
    return (
        <main className="min-h-screen bg-[#070709]">
            <Navbar />
            <div className="pt-28 pb-16 px-4 sm:px-8 lg:px-14 max-w-[1600px] mx-auto">
                <div className="h-[60vh] rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse mb-8" />
                <div className="h-8 w-72 rounded-full bg-white/[0.06] animate-pulse mb-4" />
                <div className="h-4 w-full max-w-2xl rounded-full bg-white/[0.04] animate-pulse" />
            </div>
        </main>
    );
}
