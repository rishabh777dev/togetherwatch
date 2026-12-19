import Footer from '@/components/Footer';
import HeroCarousel from '@/components/HeroCarousel';
import Navbar from '@/components/Navbar';
import HomeContentRows from '@/components/HomeContentRows';
import { getTrendingAnime } from '@/lib/anilist';
import {
    getLatestReleases, 
    getPopularMovies, 
    getPopularTV, 
    getTopRatedMovies, 
    getTrending, 
    getNetflixOriginals,
    getTrendingMovies,
    getTrendingTV,
    getTopRatedTV,
    getUpcomingMovies,
    getActionMovies,
    getAnimeShows,
    getKDramas,
    getBollywoodMovies,
    getTollywoodSouthMovies,
    getIndianSeries,
    getSciFiMovies,
    getHorrorMovies,
    getComedyMovies,
    getHBOOriginals,
    Movie
} from '@/lib/tmdb';
import Link from 'next/link';

export const revalidate = 3600;

function toCardMovie(m: Movie): Movie {
    return {
        id: m.id,
        title: m.title,
        name: m.name,
        poster_path: m.poster_path,
        backdrop_path: m.backdrop_path,
        overview: '',
        vote_average: m.vote_average,
        release_date: m.release_date,
        first_air_date: m.first_air_date,
        media_type: m.media_type,
    };
}

function toHeroMovie(m: Movie): Movie {
    return {
        id: m.id,
        title: m.title,
        name: m.name,
        poster_path: m.poster_path,
        backdrop_path: m.backdrop_path,
        overview: m.overview,
        vote_average: m.vote_average,
        release_date: m.release_date,
        first_air_date: m.first_air_date,
        media_type: m.media_type,
        genres: m.genres,
    };
}

function slimRow(items: Movie[], limit = 12): Movie[] {
    return items.slice(0, limit).map(toCardMovie);
}

export default async function HomePage() {
    // Two balanced parallel batches halve cold SSR latency while avoiding socket saturation
    const [
        trending,
        latestReleases,
        popularMovies,
        popularTV,
        topRatedMovies,
        topRatedTV,
        netflix,
        hbo,
        bollywoodMovies,
    ] = await Promise.all([
        getTrending().catch(() => []),
        getLatestReleases().catch(() => []),
        getPopularMovies().catch(() => []),
        getPopularTV().catch(() => []),
        getTopRatedMovies().catch(() => []),
        getTopRatedTV().catch(() => []),
        getNetflixOriginals().catch(() => []),
        getHBOOriginals().catch(() => []),
        getBollywoodMovies().catch(() => []),
    ]);

    const [
        trendingMovies,
        trendingTV,
        actionMovies,
        animeShows,
        tollywoodSouthMovies,
        indianSeries,
        kDramas,
        sciFiMovies,
        horrorMovies,
        comedyMovies,
        upcomingMovies,
        anilistAnime,
    ] = await Promise.all([
        getTrendingMovies().catch(() => []),
        getTrendingTV().catch(() => []),
        getActionMovies().catch(() => []),
        getAnimeShows().catch(() => []),
        getTollywoodSouthMovies().catch(() => []),
        getIndianSeries().catch(() => []),
        getKDramas().catch(() => []),
        getSciFiMovies().catch(() => []),
        getHorrorMovies().catch(() => []),
        getComedyMovies().catch(() => []),
        getUpcomingMovies().catch(() => []),
        getTrendingAnime(1, 12).catch(() => []),
    ]);

    // Fallback/enrich anime shows with AniList data if needed
    const finalAnimeShows: Movie[] = animeShows.length > 0 ? slimRow(animeShows) : (anilistAnime || []).slice(0, 12).map((a) => ({
        id: a.id,
        title: a.title.english || a.title.romaji,
        name: a.title.english || a.title.romaji,
        poster_path: a.coverImage.large,
        backdrop_path: a.coverImage.large,
        overview: '',
        vote_average: a.averageScore ? a.averageScore / 10 : 0,
        media_type: 'tv',
    }));

    return (
        <main className="min-h-screen bg-bg-primary overflow-hidden">
            <Navbar />

            {/* Cineby-style Hero (Using Top Trending Items) */}
            <HeroCarousel movies={trending.slice(0, 5).map(toHeroMovie)} />

            {/* Comprehensive Content Rows & Category Filter Pills */}
            <HomeContentRows 
                trending={slimRow(trending, 10)}
                latestReleases={slimRow(latestReleases)}
                popularMovies={slimRow(popularMovies)}
                popularTV={slimRow(popularTV)}
                topRatedMovies={slimRow(topRatedMovies)}
                topRatedTV={slimRow(topRatedTV)}
                netflix={slimRow(netflix)}
                hbo={slimRow(hbo)}
                trendingMovies={slimRow(trendingMovies)}
                trendingTV={slimRow(trendingTV)}
                actionMovies={slimRow(actionMovies)}
                animeShows={finalAnimeShows}
                kDramas={slimRow(kDramas)}
                bollywoodMovies={slimRow(bollywoodMovies)}
                tollywoodSouthMovies={slimRow(tollywoodSouthMovies)}
                indianSeries={slimRow(indianSeries)}
                sciFiMovies={slimRow(sciFiMovies)}
                horrorMovies={slimRow(horrorMovies)}
                comedyMovies={slimRow(comedyMovies)}
                upcomingMovies={slimRow(upcomingMovies)}
            />

            {/* Call to action section - Pure Liquid Glass Card */}
            <section className="py-20 mt-12 relative overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[420px] ambient-glow-red pointer-events-none -z-10" />
                <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[480px] h-[360px] ambient-glow-cyan pointer-events-none -z-10" />

                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-12 text-center">
                    <div className="liquid-glass-panel rounded-3xl p-8 sm:p-14 relative z-10">
                        <div className="inline-flex items-center gap-2 liquid-glass-pill rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-accent mb-6">
                            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                            Live Social Theater
                        </div>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black mb-4 tracking-tight text-white">
                            Watch <span className="text-accent">Together</span>
                        </h2>
                        <p className="text-text-secondary text-base sm:text-lg max-w-2xl mx-auto mb-8 font-medium">
                            Experience the ultimate watch party. Zero-latency stream sync, spatial liquid glass chat, and instant emoji reactions with your friends.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-4">
                            <Link href="/room/create" className="liquid-btn-accent rounded-full px-8 py-3.5 text-base font-bold cursor-pointer">
                                Create a Party Room
                            </Link>
                            <Link href="/room/join" className="liquid-glass-pill rounded-full px-6 py-3.5 text-base font-semibold text-white/90 hover:text-white cursor-pointer">
                                Join Room
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            <Footer />
        </main>
    );
}
