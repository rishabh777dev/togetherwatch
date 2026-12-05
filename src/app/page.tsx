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

export default async function HomePage() {
    // Fetch in small sequential batches to prevent connection resets / timeouts
    const [trending, latestReleases, popularMovies, popularTV] = await Promise.all([
        getTrending().catch(() => []),
        getLatestReleases().catch(() => []),
        getPopularMovies().catch(() => []),
        getPopularTV().catch(() => []),
    ]);

    const [topRatedMovies, topRatedTV, netflix, hbo, bollywoodMovies] = await Promise.all([
        getTopRatedMovies().catch(() => []),
        getTopRatedTV().catch(() => []),
        getNetflixOriginals().catch(() => []),
        getHBOOriginals().catch(() => []),
        getBollywoodMovies().catch(() => []),
    ]);

    const [trendingMovies, trendingTV, actionMovies, animeShows, tollywoodSouthMovies, indianSeries] = await Promise.all([
        getTrendingMovies().catch(() => []),
        getTrendingTV().catch(() => []),
        getActionMovies().catch(() => []),
        getAnimeShows().catch(() => []),
        getTollywoodSouthMovies().catch(() => []),
        getIndianSeries().catch(() => []),
    ]);

    const [kDramas, sciFiMovies, horrorMovies, comedyMovies, upcomingMovies, anilistAnime] = await Promise.all([
        getKDramas().catch(() => []),
        getSciFiMovies().catch(() => []),
        getHorrorMovies().catch(() => []),
        getComedyMovies().catch(() => []),
        getUpcomingMovies().catch(() => []),
        getTrendingAnime(1, 15).catch(() => []),
    ]);

    // Fallback/enrich anime shows with AniList data if needed
    const finalAnimeShows: Movie[] = animeShows.length > 0 ? animeShows : (anilistAnime || []).map((a) => ({
        id: a.id,
        title: a.title.english || a.title.romaji,
        name: a.title.english || a.title.romaji,
        poster_path: a.coverImage.large,
        backdrop_path: a.coverImage.large,
        overview: `${a.format || 'Anime'} • ${a.episodes ? `${a.episodes} Episodes` : 'Series'} • Rating: ${a.averageScore ? (a.averageScore / 10).toFixed(1) : 'N/A'}`,
        vote_average: a.averageScore ? a.averageScore / 10 : 0,
        media_type: 'tv',
    }));

    return (
        <main className="min-h-screen bg-bg-primary overflow-hidden">
            <Navbar />

            {/* Cineby-style Hero (Using Top Trending Items) */}
            <HeroCarousel movies={trending.slice(0, 5)} />

            {/* Comprehensive Content Rows & Category Filter Pills */}
            <HomeContentRows 
                trending={trending}
                latestReleases={latestReleases}
                popularMovies={popularMovies}
                popularTV={popularTV}
                topRatedMovies={topRatedMovies}
                topRatedTV={topRatedTV}
                netflix={netflix}
                hbo={hbo}
                trendingMovies={trendingMovies}
                trendingTV={trendingTV}
                actionMovies={actionMovies}
                animeShows={finalAnimeShows}
                kDramas={kDramas}
                bollywoodMovies={bollywoodMovies}
                tollywoodSouthMovies={tollywoodSouthMovies}
                indianSeries={indianSeries}
                sciFiMovies={sciFiMovies}
                horrorMovies={horrorMovies}
                comedyMovies={comedyMovies}
                upcomingMovies={upcomingMovies}
            />

            {/* Call to action section - Pure Liquid Glass Card */}
            <section className="py-20 mt-12 relative overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-accent/20 rounded-full blur-[140px] pointer-events-none -z-10" />
                <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[350px] h-[250px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />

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
