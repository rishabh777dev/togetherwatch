'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import ShareButton from '@/components/ShareButton';
import { Anime, getAnimeDetails } from '@/lib/anilist';
import { searchMulti } from '@/lib/tmdb';
import {
    getAutoPlayNext,
    getContinueWatchingItem,
    getPreferredServer,
    saveAutoPlayNext,
    saveContinueWatchingItem,
    savePreferredServer,
} from '@/lib/watchProgress';
import { ChevronDown, ChevronLeft, ChevronRight, Info, Loader2, Play, Sparkles, Star, Users, X } from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';

const ANIME_SOURCES = [
    { id: 'vidrift', name: 'Vidrift Anime', icon: '🌸', isAnime: true, hasAutoNext: true },
    { id: 'vidlink', name: 'VidLink PRO', icon: '🚀', isAnime: true, hasAutoNext: true },
    { id: 'autoembed', name: 'AutoEmbed', icon: '⚡', isAnime: true, hasAutoNext: true },
    { id: 'vidbolt', name: 'VidBolt', icon: '🍡', isAnime: false, hasAutoNext: false },
    { id: 'vidout', name: 'VIDOUT', icon: '🎌', isAnime: false, hasAutoNext: true },
] as const;

const ANIME_SOURCE_IDS: readonly string[] = ANIME_SOURCES.map((s) => s.id);

function sanitizeHtml(html: string): string {
    return html
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
        .replace(/\son\w+="[^"]*"/gi, '')
        .replace(/\son\w+='[^']*'/gi, '')
        .replace(/javascript:/gi, '');
}

/**
 * Universal parser for cross-origin player events (VidLink, VidRift, HTML5, Video.js, etc.)
 */
function parsePlaybackEvent(eventData: unknown) {
    let data: any = eventData;
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch {
            const str = String(data).trim().toLowerCase();
            if (str === 'ended' || str === 'vidrift:ended' || str === 'player:ended') {
                return { isEnded: true, currentTime: null, duration: null };
            }
            return null;
        }
    }
    if (!data || typeof data !== 'object') return null;

    const typeStr = String(data.type || data.event || data.action || data.status || '').toLowerCase();
    const subEvent = String(data.data?.event || data.data?.type || '').toLowerCase();

    const isEnded =
        typeStr === 'ended' ||
        typeStr === 'player:ended' ||
        typeStr === 'vidrift:ended' ||
        typeStr.endsWith(':ended') ||
        typeStr.includes('playbackended') ||
        subEvent === 'ended' ||
        subEvent === 'player:ended' ||
        subEvent.endsWith(':ended') ||
        subEvent.includes('playbackended') ||
        data.ended === true ||
        data.data?.ended === true;

    const payload = data.type === 'PLAYER_EVENT' && data.data ? data.data : data;
    const currentTime = Number(
        payload.currentTime ?? payload.position ?? payload.time ?? payload.current_time ?? payload.seconds
    );
    const duration = Number(
        payload.duration ?? payload.totalTime ?? payload.total_time ?? payload.length
    );

    return {
        isEnded,
        currentTime: !isNaN(currentTime) && currentTime > 0 ? currentTime : null,
        duration: !isNaN(duration) && duration > 0 ? duration : null,
    };
}

function AnimeWatchContent() {
    const params = useParams();
    const searchParams = useSearchParams();
    const animeId = params.id as string;

    const urlEp = searchParams.get('e') || searchParams.get('ep');

    const [anime, setAnime] = useState<Anime | null>(null);
    const [tmdbMatch, setTmdbMatch] = useState<{ id: number; mediaType: 'movie' | 'tv' } | null>(null);

    const [currentEpisode, setCurrentEpisode] = useState<number>(() => {
        if (urlEp && !isNaN(Number(urlEp))) return Number(urlEp);
        if (typeof window !== 'undefined') {
            const saved = getContinueWatchingItem(animeId, 'anime') || getContinueWatchingItem(animeId, 'tv');
            if (saved?.episode) return saved.episode;
        }
        return 1;
    });

    const [selectedSource, setSelectedSource] = useState('vidrift');
    const [isServerListExpanded, setIsServerListExpanded] = useState(false);
    const [loading, setLoading] = useState(true);
    const lastSavedTime = useRef<number>(0);

    const [autoPlayNext, setAutoPlayNext] = useState<boolean>(() => getAutoPlayNext());
    const autoPlayNextRef = useRef<boolean>(autoPlayNext);
    useEffect(() => {
        autoPlayNextRef.current = autoPlayNext;
    }, [autoPlayNext]);

    const [countdownActive, setCountdownActive] = useState<boolean>(false);
    const [countdownSeconds, setCountdownSeconds] = useState<number>(5);
    const lastHandledEpisodeKey = useRef<string>('');

    useEffect(() => {
        if (urlEp && !isNaN(Number(urlEp))) {
            const ep = Number(urlEp);
            setCurrentEpisode((prev) => (prev !== ep ? ep : prev));
        }
    }, [urlEp]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const currentE = searchParams.get('e') || searchParams.get('ep');
            if (!currentE) {
                window.history.replaceState(null, '', `/watch/anime/${animeId}?e=${currentEpisode}`);
            }
        }
    }, [animeId, currentEpisode, searchParams]);

    useEffect(() => {
        const saved = getPreferredServer();
        if (saved && ANIME_SOURCE_IDS.includes(saved)) {
            setSelectedSource(saved);
        }
    }, []);

    const cancelCountdown = useCallback(() => {
        setCountdownActive(false);
    }, []);

    const handleEpisodeChange = useCallback(
        (epNum: number) => {
            cancelCountdown();
            lastSavedTime.current = 0;
            setCurrentEpisode(epNum);
            if (typeof window !== 'undefined') {
                window.history.replaceState(null, '', `/watch/anime/${animeId}?e=${epNum}`);
            }
        },
        [cancelCountdown, animeId]
    );

    const startAutoPlayCountdown = useCallback(() => {
        if (!autoPlayNextRef.current || !anime) return;
        const total = anime.episodes || 12;
        if (currentEpisode >= total) return;

        const epKey = `ep:${currentEpisode}`;
        if (lastHandledEpisodeKey.current === epKey) return;
        if (countdownActive) return;

        lastHandledEpisodeKey.current = epKey;
        setCountdownSeconds(5);
        setCountdownActive(true);
    }, [anime, currentEpisode, countdownActive]);

    const triggerNextEpisodeNow = useCallback(() => {
        cancelCountdown();
        const total = anime?.episodes || 12;
        if (currentEpisode < total) {
            handleEpisodeChange(currentEpisode + 1);
        }
    }, [cancelCountdown, anime, currentEpisode, handleEpisodeChange]);

    useEffect(() => {
        if (!countdownActive) return;

        if (countdownSeconds <= 0) {
            setCountdownActive(false);
            const total = anime?.episodes || 12;
            if (currentEpisode < total) {
                handleEpisodeChange(currentEpisode + 1);
            }
            return;
        }

        const timer = setTimeout(() => {
            setCountdownSeconds((prev) => prev - 1);
        }, 1000);

        return () => clearTimeout(timer);
    }, [countdownActive, countdownSeconds, anime, currentEpisode, handleEpisodeChange]);

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            try {
                const parsed = parsePlaybackEvent(event.data);
                if (!parsed) return;

                if (parsed.isEnded) {
                    if (anime) {
                        saveContinueWatchingItem({
                            id: `anime:${animeId}:ep${currentEpisode}`,
                            media_id: animeId,
                            media_type: 'anime',
                            title: anime.title.english || anime.title.romaji || 'Anime',
                            poster_path: anime.coverImage?.large,
                            backdrop_path: anime.bannerImage || anime.coverImage?.large,
                            season: 1,
                            episode: currentEpisode,
                            progress: 100,
                            timestamp: 0,
                            duration: 0,
                            updated_at: new Date().toISOString(),
                        });
                    }
                    if (autoPlayNextRef.current) {
                        startAutoPlayCountdown();
                    }
                }

                if (parsed.currentTime !== null) {
                    const currentTime = parsed.currentTime;
                    const duration = parsed.duration ?? 0;
                    const progressPercent = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

                    if (duration > 60 && autoPlayNextRef.current && (currentTime >= duration - 4 || progressPercent >= 98)) {
                        startAutoPlayCountdown();
                    }

                    if (anime && Math.abs(currentTime - lastSavedTime.current) > 3) {
                        lastSavedTime.current = currentTime;
                        saveContinueWatchingItem({
                            id: `anime:${animeId}:ep${currentEpisode}`,
                            media_id: animeId,
                            media_type: 'anime',
                            title: anime.title.english || anime.title.romaji || 'Anime',
                            poster_path: anime.coverImage?.large,
                            backdrop_path: anime.bannerImage || anime.coverImage?.large,
                            season: 1,
                            episode: currentEpisode,
                            progress: progressPercent,
                            timestamp: Math.floor(currentTime),
                            duration: Math.floor(duration),
                            updated_at: new Date().toISOString(),
                        });
                    }
                }
            } catch {
                // Ignore parsing errors
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [anime, animeId, currentEpisode, startAutoPlayCountdown]);

    useEffect(() => {
        if (!anime) return;
        const existing = getContinueWatchingItem(animeId, 'anime');
        const isSameEp = existing && existing.episode === currentEpisode;
        saveContinueWatchingItem({
            id: `anime:${animeId}:ep${currentEpisode}`,
            media_id: animeId,
            media_type: 'anime',
            title: anime.title.english || anime.title.romaji || 'Anime',
            poster_path: anime.coverImage?.large,
            backdrop_path: anime.bannerImage || anime.coverImage?.large,
            season: 1,
            episode: currentEpisode,
            progress: isSameEp ? existing.progress || 0 : 0,
            timestamp: isSameEp ? existing.timestamp || 0 : 0,
            duration: isSameEp ? existing.duration || 0 : 0,
            updated_at: new Date().toISOString(),
        });
    }, [anime, currentEpisode, animeId]);

    useEffect(() => {
        async function loadAnime() {
            try {
                const data = await getAnimeDetails(parseInt(animeId, 10));
                setAnime(data);
                setLoading(false);

                const searchTitle = data?.title?.english || data?.title?.romaji;
                if (searchTitle) {
                    const desiredType = data?.format === 'MOVIE' ? 'movie' : 'tv';
                    const results = await searchMulti(searchTitle).catch(() => []);
                    const best =
                        results.find((r) => r.media_type === desiredType && r.original_language === 'ja') ||
                        results.find((r) => r.media_type === desiredType) ||
                        results[0];
                    if (best?.id) {
                        setTmdbMatch({
                            id: best.id,
                            mediaType: best.media_type === 'movie' ? 'movie' : 'tv',
                        });
                    }
                }
            } catch (error) {
                console.error('Error loading anime:', error);
                setLoading(false);
            }
        }
        loadAnime();
    }, [animeId]);

    if (loading) {
        return (
            <main className="min-h-screen bg-[#0b0b0b]">
                <Navbar />
                <div className="pt-20 flex items-center justify-center h-[80vh]">
                    <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                </div>
            </main>
        );
    }

    if (!anime) {
        return (
            <main className="min-h-screen bg-[#0b0b0b]">
                <Navbar />
                <div className="pt-20 flex items-center justify-center h-[80vh] text-white/50 text-xl font-medium">
                    Anime not found
                </div>
            </main>
        );
    }

    const title = anime.title.english || anime.title.romaji || 'Anime';
    const totalEpisodes = anime.episodes || 12;
    const score = anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null;
    const backdropUrl = anime.bannerImage || anime.coverImage?.extraLarge || anime.coverImage?.large;

    const apParam = autoPlayNext ? '?autoplay=1' : '?autoplay=0';
    const fallbackVidriftUrl = `https://embed.vidrift.net/embed/anilist/${animeId}/${currentEpisode}${apParam}`;
    let embedUrl = fallbackVidriftUrl;

    if (selectedSource === 'vidlink') {
        if (anime.idMal) {
            embedUrl = `https://vidlink.pro/anime/${anime.idMal}/${currentEpisode}/sub?fallback=true&primaryColor=E50914&autoplay=${autoPlayNext ? 'true' : 'false'}&nextbutton=true`;
        } else if (tmdbMatch) {
            embedUrl =
                tmdbMatch.mediaType === 'movie'
                    ? `https://vidlink.pro/movie/${tmdbMatch.id}?primaryColor=E50914&autoplay=${autoPlayNext ? 'true' : 'false'}`
                    : `https://vidlink.pro/tv/${tmdbMatch.id}/1/${currentEpisode}?primaryColor=E50914&autoplay=${autoPlayNext ? 'true' : 'false'}&nextbutton=true`;
        }
    } else if (selectedSource === 'autoembed' && tmdbMatch) {
        embedUrl =
            tmdbMatch.mediaType === 'movie'
                ? `https://autoembed.co/movie/tmdb/${tmdbMatch.id}${apParam}`
                : `https://autoembed.co/tv/tmdb/${tmdbMatch.id}-1-${currentEpisode}${apParam}`;
    } else if (selectedSource === 'vidbolt' && tmdbMatch) {
        embedUrl =
            tmdbMatch.mediaType === 'movie'
                ? `https://vidbolt.xyz/movie/${tmdbMatch.id}${apParam}`
                : `https://vidbolt.xyz/tv/${tmdbMatch.id}/1/${currentEpisode}${apParam}`;
    } else if (selectedSource === 'vidout' && tmdbMatch) {
        embedUrl =
            tmdbMatch.mediaType === 'movie'
                ? `https://vidout.pages.dev/movie/${tmdbMatch.id}${apParam}`
                : `https://vidout.pages.dev/tv/${tmdbMatch.id}/1/${currentEpisode}${apParam}`;
    }

    const watchTogetherHref = tmdbMatch?.id
        ? `/room/create?type=${tmdbMatch.mediaType}&id=${tmdbMatch.id}&s=1&e=${currentEpisode}`
        : '/room/create';

    return (
        <main className="min-h-screen bg-[#0b0b0b] text-text-primary selection:bg-accent/30 selection:text-white relative overflow-x-hidden">
            <Navbar />

            {/* Dynamic Blurred Artwork Background (matches Movie/TV watch page) */}
            {backdropUrl && (
                <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none transition-all duration-1000">
                    <div
                        className="absolute inset-0 bg-cover bg-center scale-110 filter blur-2xl opacity-25 brightness-50"
                        style={{ backgroundImage: `url(${backdropUrl})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0b0b0b]/80 via-[#0b0b0b]/95 to-[#0b0b0b]" />
                </div>
            )}

            {/* Main Stage: Theater Mode Cinema Player & Integrated Meta Bar */}
            <div className="relative z-10 pt-[72px] sm:pt-24 px-2 sm:px-4 md:px-6 lg:px-8 max-w-[1700px] mx-auto">
                {/* 1. Large Cinema Video Player */}
                <div className="liquid-glass-card w-full aspect-video bg-black/95 relative rounded-2xl sm:rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.85)] overflow-hidden z-10 group">
                    <iframe
                        key={`${selectedSource}-${tmdbMatch?.id || 'anilist'}-${animeId}-ep-${currentEpisode}`}
                        src={embedUrl}
                        className="w-full h-full border-0"
                        allowFullScreen
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    />

                    {/* Floating Next Episode Countdown Overlay */}
                    {countdownActive && currentEpisode < totalEpisodes && (
                        <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 max-w-sm w-[calc(100%-2rem)] sm:w-auto liquid-glass-panel p-4 rounded-2xl shadow-2xl animate-fade-in pointer-events-auto">
                            <div className="flex items-start justify-between gap-3 mb-2.5">
                                <div className="flex items-center gap-3">
                                    <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
                                        <span className="text-xs font-black text-accent">{countdownSeconds}</span>
                                        <svg className="absolute inset-0 w-full h-full -rotate-90">
                                            <circle
                                                cx="16"
                                                cy="16"
                                                r="13"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                className="text-white/10 fill-none"
                                            />
                                            <circle
                                                cx="16"
                                                cy="16"
                                                r="13"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                className="text-accent fill-none transition-all duration-1000"
                                                strokeDasharray={81.68}
                                                strokeDashoffset={81.68 * (1 - countdownSeconds / 5)}
                                            />
                                        </svg>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-white/50">
                                            Up Next in {countdownSeconds}s
                                        </p>
                                        <h4 className="text-xs font-bold text-white truncate max-w-[210px]">
                                            Episode {currentEpisode + 1}
                                        </h4>
                                    </div>
                                </div>
                                <button
                                    onClick={cancelCountdown}
                                    className="liquid-glass-pill text-white/50 hover:text-white p-1 rounded-full cursor-pointer shrink-0"
                                    title="Cancel Auto-Play"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="flex items-center gap-2 pt-1">
                                <button
                                    onClick={triggerNextEpisodeNow}
                                    className="flex-1 liquid-btn-accent text-white text-xs font-black uppercase tracking-wider py-2 px-3 rounded-full flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-accent/30"
                                >
                                    <Play className="w-3.5 h-3.5 fill-white" />
                                    Play Now
                                </button>
                                <button
                                    onClick={cancelCountdown}
                                    className="liquid-glass-pill text-white/80 hover:text-white text-xs font-bold uppercase tracking-wider py-2 px-3 rounded-full cursor-pointer"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* 2. Media Title, Quick Details, Actions & Expandable Server Selector */}
                <div className="mt-4 sm:mt-6 liquid-glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl">
                    {/* Top Row: Title, Metadata & Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 sm:pb-5 border-b border-white/10">
                        <div className="min-w-0">
                            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black uppercase text-white tracking-tight drop-shadow-md truncate">
                                {title} • EP {currentEpisode}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs font-bold text-white/50 mt-1.5 uppercase tracking-wider">
                                {score && (
                                    <span className="flex items-center gap-1.5 text-yellow-500">
                                        <Star className="w-4 h-4 fill-yellow-500" />
                                        {score} Rating
                                    </span>
                                )}
                                {anime.seasonYear && (
                                    <>
                                        <span className="w-1 h-1 rounded-full bg-white/20" />
                                        <span>{anime.seasonYear}</span>
                                    </>
                                )}
                                {anime.duration && (
                                    <>
                                        <span className="w-1 h-1 rounded-full bg-white/20" />
                                        <span>{anime.duration}m</span>
                                    </>
                                )}
                                <span className="w-1 h-1 rounded-full bg-white/20" />
                                <span className="liquid-glass-pill rounded-full text-pink-300 px-2.5 py-0.5 text-[10px] tracking-widest font-black">
                                    ANIME • {anime.format || 'TV'}
                                </span>
                            </div>
                        </div>

                        {/* Actions Row: Prev/Next + Auto-Play + Watch Together + Details + Share */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                            <button
                                onClick={() => handleEpisodeChange(Math.max(1, currentEpisode - 1))}
                                disabled={currentEpisode <= 1}
                                className="liquid-glass-pill rounded-full flex items-center gap-1 px-3.5 py-2 sm:py-2.5 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                                title="Previous Episode"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span className="hidden sm:inline">Prev</span>
                            </button>

                            <button
                                onClick={() => handleEpisodeChange(Math.min(totalEpisodes, currentEpisode + 1))}
                                disabled={currentEpisode >= totalEpisodes}
                                className="liquid-glass-pill rounded-full flex items-center gap-1 px-3.5 py-2 sm:py-2.5 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                                title="Next Episode"
                            >
                                <span className="hidden sm:inline">Next</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>

                            <button
                                onClick={() => {
                                    const nextVal = !autoPlayNext;
                                    setAutoPlayNext(nextVal);
                                    saveAutoPlayNext(nextVal);
                                }}
                                className={`liquid-glass-pill rounded-full flex items-center gap-2 px-3.5 py-2 sm:py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                    autoPlayNext
                                        ? 'text-white border-accent/40'
                                        : 'text-white/50 hover:text-white/80'
                                }`}
                                title="Toggle Auto-Play Next Episode on finish"
                            >
                                <span className={`w-2 h-2 rounded-full ${autoPlayNext ? 'bg-accent animate-pulse' : 'bg-white/30'}`} />
                                <span className="sm:hidden">Auto</span>
                                <span className="hidden sm:inline">Auto-Play</span>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${autoPlayNext ? 'bg-accent text-white' : 'bg-white/10 text-white/50'}`}>
                                    {autoPlayNext ? 'ON' : 'OFF'}
                                </span>
                            </button>

                            <Link
                                href={watchTogetherHref}
                                className="w-full sm:w-auto liquid-btn-accent rounded-full flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-black uppercase tracking-[0.16em] cursor-pointer"
                            >
                                <Users className="w-4 h-4" />
                                <span>Watch Together</span>
                            </Link>

                            <Link
                                href={`/details/anime/${animeId}`}
                                className="w-full sm:w-auto liquid-glass-pill rounded-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:text-white cursor-pointer"
                                title="View full synopsis, studio, episodes, and recommendations"
                            >
                                <Info className="w-3.5 h-3.5 text-accent" />
                                <span>Details</span>
                            </Link>

                            <ShareButton
                                title={`${title} (EP ${currentEpisode})`}
                                variant="compact"
                                className="w-full sm:w-auto"
                            />
                        </div>
                    </div>

                    {/* Server Strip / Selector */}
                    <div className="pt-4 sm:pt-5">
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="w-2 h-2 rounded-full bg-accent animate-pulse shrink-0" />
                                <span className="text-xs font-black uppercase tracking-[0.15em] text-white/80 whitespace-nowrap">
                                    <span className="hidden sm:inline">Streaming </span>Servers
                                </span>
                                <span className="rounded-full bg-accent/15 border border-accent/40 text-[11px] font-bold text-red-300 px-2.5 py-0.5 truncate max-w-[115px] sm:max-w-none">
                                    {ANIME_SOURCES.find((s) => s.id === selectedSource)?.name || selectedSource}
                                </span>
                            </div>

                            <button
                                onClick={() => setIsServerListExpanded((prev) => !prev)}
                                className="liquid-glass-pill rounded-full flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/75 hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
                            >
                                <span>{isServerListExpanded ? 'Compact' : 'All Servers'}</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${isServerListExpanded ? 'rotate-180' : ''}`} />
                            </button>
                        </div>

                        {!isServerListExpanded ? (
                            <div className="relative">
                                <div className="flex items-center gap-2 overflow-x-auto py-1.5 pl-1 pr-8 -mx-1 no-scrollbar scroll-smooth">
                                {ANIME_SOURCES.map((source) => {
                                    const isSelected = selectedSource === source.id;
                                    return (
                                        <button
                                            key={source.id}
                                            onClick={() => {
                                                setSelectedSource(source.id);
                                                savePreferredServer(source.id);
                                            }}
                                            className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                                                isSelected
                                                    ? 'liquid-btn-accent text-white'
                                                    : 'liquid-glass-pill text-white/75 hover:text-white'
                                            }`}
                                        >
                                            <span className="text-sm shrink-0">{source.icon}</span>
                                            <span>{source.name}</span>
                                            {source.hasAutoNext && (
                                                <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-black/30 text-white' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                                    AUTO-NEXT
                                                </span>
                                            )}
                                            {source.isAnime && (
                                                <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-black/30 text-white' : 'bg-pink-500/20 text-pink-300'}`}>
                                                    ANIME
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                                </div>
                                <div className="pointer-events-none absolute inset-y-0 -right-1 w-8 bg-gradient-to-l from-[#101016]/95 to-transparent sm:hidden" />
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 pt-1 animate-fade-in">
                                {ANIME_SOURCES.map((source) => {
                                    const isSelected = selectedSource === source.id;
                                    return (
                                        <button
                                            key={source.id}
                                            onClick={() => {
                                                setSelectedSource(source.id);
                                                savePreferredServer(source.id);
                                            }}
                                            className={`flex items-center justify-between p-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all text-left cursor-pointer ${
                                                isSelected
                                                    ? 'liquid-btn-accent text-white'
                                                    : 'liquid-glass-card text-white/75 hover:text-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="text-base shrink-0">{source.icon}</span>
                                                <span className="truncate">{source.name}</span>
                                            </div>
                                            {source.hasAutoNext && (
                                                <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 ${isSelected ? 'bg-black/30 text-white' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                                    AUTO
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Genres & Synopsis info row */}
                        <div className="mt-5 pt-4 border-t border-white/10 grid md:grid-cols-3 gap-4">
                            {anime.genres && anime.genres.length > 0 && (
                                <div>
                                    <h4 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/40 mb-2">Genres</h4>
                                    <div className="flex flex-wrap gap-1.5">
                                        {anime.genres.map((genre) => (
                                            <span
                                                key={genre}
                                                className="liquid-glass-pill rounded-full px-3 py-1 text-[10px] font-bold tracking-wider uppercase text-white/80"
                                            >
                                                {genre}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className={anime.genres && anime.genres.length > 0 ? 'md:col-span-2' : 'md:col-span-3'}>
                                <h4 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/40 mb-1.5">Synopsis</h4>
                                <div
                                    className="text-white/60 text-xs sm:text-sm leading-relaxed line-clamp-3 hover:line-clamp-none transition-all cursor-pointer"
                                    dangerouslySetInnerHTML={{
                                        __html: sanitizeHtml(anime.description || 'No synopsis available.'),
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Content Area: Episode Selector Panel */}
            <div className="px-3 sm:px-6 lg:px-10 max-w-[1700px] mx-auto py-8 sm:py-10 mt-6 border-t border-white/10 relative z-10 bg-[#0b0b0b]/40 backdrop-blur-md rounded-t-3xl">
                <div className="p-4 sm:p-8 rounded-3xl liquid-glass-panel shadow-2xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
                        <div>
                            <h2 className="text-lg sm:text-2xl font-black uppercase text-white tracking-tight flex items-center gap-2">
                                <span className="w-1.5 h-5 sm:h-6 bg-accent rounded-full" />
                                Episodes
                            </h2>
                            <div className="flex flex-wrap items-center gap-3 mt-1.5">
                                <p className="text-xs font-medium text-white/50">
                                    {totalEpisodes} Episodes available • Watching Episode {currentEpisode}
                                </p>
                                <button
                                    onClick={() => {
                                        const nextVal = !autoPlayNext;
                                        setAutoPlayNext(nextVal);
                                        saveAutoPlayNext(nextVal);
                                    }}
                                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                        autoPlayNext
                                            ? 'liquid-btn-accent text-white'
                                            : 'liquid-glass-pill text-white/50 hover:text-white/80'
                                    }`}
                                >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Auto-Play Next:</span>
                                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${autoPlayNext ? 'bg-black/30 text-white' : 'bg-white/10 text-white/40'}`}>
                                        {autoPlayNext ? 'ON' : 'OFF'}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div
                        data-lenis-prevent
                        className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2.5 max-h-[350px] overflow-y-auto py-1 pr-1 no-scrollbar"
                    >
                        {Array.from({ length: totalEpisodes }, (_, i) => i + 1).map((ep) => (
                            <button
                                key={ep}
                                onClick={() => handleEpisodeChange(ep)}
                                className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    currentEpisode === ep
                                        ? 'liquid-btn-accent rounded-xl text-white'
                                        : 'liquid-glass-pill rounded-xl text-white/80 hover:text-white'
                                }`}
                            >
                                {ep}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
}

export default function AnimeWatchPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-[#0b0b0b] flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-accent" />
                </div>
            }
        >
            <AnimeWatchContent />
        </Suspense>
    );
}
