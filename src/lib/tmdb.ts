// TMDB API Configuration
const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export interface Movie {
    id: number;
    imdbID?: string;
    title?: string;
    name?: string;
    poster_path: string | null;
    backdrop_path: string | null;
    overview: string;
    vote_average: number;
    vote_count?: number;
    popularity?: number;
    release_date?: string;
    first_air_date?: string;
    media_type?: 'movie' | 'tv';
    genres?: { id: number; name: string }[];
    runtime?: number;
    tagline?: string;
    status?: string;
    budget?: number;
    revenue?: number;
    original_language?: string;
    production_companies?: { id: number; name: string; logo_path: string | null }[];
    number_of_seasons?: number;
    number_of_episodes?: number;
    created_by?: { id: number; name: string; profile_path: string | null }[];
    seasons?: { id: number; season_number: number; name: string; episode_count: number; poster_path?: string | null; air_date?: string }[];
    credits?: {
        cast: { id: number; name: string; character: string; profile_path: string | null }[];
        crew?: { id: number; name: string; job: string; department: string; profile_path: string | null }[];
    };
    videos?: {
        results: {
            id: string;
            key: string;
            name: string;
            site: string;
            type: string;
            official: boolean;
        }[];
    };
    reviews?: {
        results: {
            id: string;
            author: string;
            author_details?: {
                name: string;
                username: string;
                avatar_path: string | null;
                rating: number | null;
            };
            content: string;
            created_at: string;
            url: string;
        }[];
    };
    recommendations?: {
        results: Movie[];
    };
    external_ids?: {
        imdb_id?: string;
        tvdb_id?: number;
    };
}

export interface Episode {
    id: number;
    episode_number: number;
    name: string;
    overview: string;
    still_path: string | null;
    air_date: string;
    runtime: number;
}

const clientResponseCache = new Map<string, { expiresAt: number; data: unknown }>();
const clientInflightRequests = new Map<string, Promise<unknown>>();
const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;
const CLIENT_CACHE_MAX_ENTRIES = 60;

// Fetch helper with timeout, deduplication, and fast retry logic for network resilience
async function fetchTMDB(endpoint: string, params: Record<string, string> = {}, retries = 1) {
    const isServer = typeof window === 'undefined';

    if (isServer && !TMDB_API_KEY) {
        if (process.env.NODE_ENV !== 'production') {
            console.warn('TMDB API key is not configured');
        }
        return null;
    }

    const queryParams = new URLSearchParams(params);
    let url: string;
    if (isServer) {
        queryParams.set('api_key', TMDB_API_KEY!);
        url = `${TMDB_BASE_URL}${endpoint}?${queryParams.toString()}`;
    } else {
        const qs = queryParams.toString();
        url = qs ? `/api/tmdb${endpoint}?${qs}` : `/api/tmdb${endpoint}`;

        const cached = clientResponseCache.get(url);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.data;
        }

        const inflight = clientInflightRequests.get(url);
        if (inflight) {
            return inflight;
        }
    }

    const executeFetch = async () => {
        for (let attempt = 0; attempt <= retries; attempt++) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 7000);
            try {
                const res = await fetch(
                    url,
                    isServer
                        ? { signal: controller.signal, next: { revalidate: 3600 } }
                        : { signal: controller.signal }
                );
                if (!res.ok) {
                    return null;
                }
                const data = await res.json();
                if (!isServer && data && !endpoint.startsWith('/search')) {
                    if (clientResponseCache.size >= CLIENT_CACHE_MAX_ENTRIES) {
                        const firstKey = clientResponseCache.keys().next().value;
                        if (firstKey) clientResponseCache.delete(firstKey);
                    }
                    clientResponseCache.set(url, {
                        expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
                        data,
                    });
                }
                return data;
            } catch (e: unknown) {
                const isAbort = e instanceof Error && e.name === 'AbortError';
                if (isAbort || attempt === retries) {
                    return null;
                }
                await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
            } finally {
                clearTimeout(timeoutId);
            }
        }
        return null;
    };

    if (isServer) {
        return executeFetch();
    }

    const promise = executeFetch().finally(() => {
        clientInflightRequests.delete(url);
    });
    clientInflightRequests.set(url, promise);
    return promise;
}

async function resolveTMDBIdFromImdb(imdbId: string, mediaType: 'movie' | 'tv'): Promise<number | null> {
    const data = await fetchTMDB(`/find/${imdbId}`, { external_source: 'imdb_id' });
    if (!data) return null;

    const results = mediaType === 'movie' ? data.movie_results : data.tv_results;
    const firstMatch = Array.isArray(results) ? results[0] : null;
    return typeof firstMatch?.id === 'number' ? firstMatch.id : null;
}

// Image URL helper
export const getImageUrl = (path: string | null, size: string = 'original') => {
    if (!path) {
        return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 400 600'%3E%3Crect width='400' height='600' fill='%23141414'/%3E%3Crect x='150' y='230' width='100' height='80' rx='8' fill='%236B6B6B'/%3E%3Ctext x='200' y='360' font-family='Arial' font-size='16' fill='%236B6B6B' text-anchor='middle'%3ENo Image%3C/text%3E%3C/svg%3E`;
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }
    // Size examples: 'w342', 'w500', 'w780', 'original'
    return `https://image.tmdb.org/t/p/${size}${path}`;
};

// Data fetching functions
export async function getTrending(page: number = 1): Promise<Movie[]> {
    const data = await fetchTMDB('/trending/all/day', { page: String(page) });
    return data?.results || [];
}

export async function getPopularMovies(page: number = 1): Promise<Movie[]> {
    const data = await fetchTMDB('/movie/popular', { page: String(page) });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getPopularTV(page: number = 1): Promise<Movie[]> {
    const data = await fetchTMDB('/tv/popular', { page: String(page) });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getTopRatedMovies(page: number = 1): Promise<Movie[]> {
    const data = await fetchTMDB('/movie/top_rated', { page: String(page) });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getLatestReleases(page: number = 1): Promise<Movie[]> {
    const data = await fetchTMDB('/movie/now_playing', { page: String(page) });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getTrendingMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/trending/movie/week');
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getTrendingTV(): Promise<Movie[]> {
    const data = await fetchTMDB('/trending/tv/week');
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getTopRatedTV(): Promise<Movie[]> {
    const data = await fetchTMDB('/tv/top_rated');
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getUpcomingMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/movie/upcoming');
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getActionMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/movie', { with_genres: '28', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getAnimeShows(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/tv', { with_genres: '16', with_original_language: 'ja', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getKDramas(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/tv', { with_original_language: 'ko', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

function getTodayISODate(): string {
    return new Date().toISOString().split('T')[0];
}

export async function getBollywoodMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/movie', {
        with_original_language: 'hi',
        sort_by: 'popularity.desc',
        'vote_count.gte': '100',
        'primary_release_date.lte': getTodayISODate(),
    });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getTollywoodSouthMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/movie', {
        with_original_language: 'te|ta|ml|kn',
        sort_by: 'popularity.desc',
        'vote_count.gte': '80',
        'primary_release_date.lte': getTodayISODate(),
    });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getIndianSeries(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/tv', {
        with_origin_country: 'IN',
        without_genres: '10767,10764,10763,10766',
        sort_by: 'popularity.desc',
        'vote_count.gte': '40',
    });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getSciFiMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/movie', { with_genres: '878', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getHorrorMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/movie', { with_genres: '27', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getComedyMovies(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/movie', { with_genres: '35', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
}

export async function getHBOOriginals(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/tv', { with_networks: '49', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getNetflixOriginals(): Promise<Movie[]> {
    const data = await fetchTMDB('/discover/tv', { with_networks: '213', sort_by: 'popularity.desc' });
    return (data?.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
}

export async function getMovieDetails(id: number | string): Promise<Movie | null> {
    const resolvedId = typeof id === 'string' && id.startsWith('tt')
        ? await resolveTMDBIdFromImdb(id, 'movie')
        : id;

    if (!resolvedId) return null;

    const data = await fetchTMDB(`/movie/${resolvedId}`, { append_to_response: 'credits,recommendations,videos,reviews,external_ids' });
    if (!data) return null;
    return { ...data, media_type: 'movie', imdbID: data.imdb_id || data.external_ids?.imdb_id };
}

export async function getTVDetails(id: number | string): Promise<Movie | null> {
    const resolvedId = typeof id === 'string' && id.startsWith('tt')
        ? await resolveTMDBIdFromImdb(id, 'tv')
        : id;

    if (!resolvedId) return null;

    const data = await fetchTMDB(`/tv/${resolvedId}`, { append_to_response: 'credits,recommendations,videos,reviews,external_ids' });
    if (!data) return null;
    return { ...data, media_type: 'tv', imdbID: data.external_ids?.imdb_id };
}

export async function getEpisodesForSeason(tvId: number | string, seasonNumber: number): Promise<Episode[]> {
    const data = await fetchTMDB(`/tv/${tvId}/season/${seasonNumber}`);
    if (!data || !data.episodes) return [];
    return data.episodes.map((ep: any) => ({
        id: ep.id,
        episode_number: ep.episode_number,
        name: ep.name,
        overview: ep.overview,
        still_path: ep.still_path,
        air_date: ep.air_date,
        runtime: ep.runtime || 0,
    }));
}

export async function searchMulti(query: string): Promise<Movie[]> {
    const data = await fetchTMDB('/search/multi', { query });
    if (!data || !data.results) return [];
    // Filter out people, only keep movies and tv
    return data.results.filter((item: any) => item.media_type === 'movie' || item.media_type === 'tv');
}

export async function discoverMedia(type: 'movie' | 'tv', params: Record<string, string> = {}): Promise<Movie[]> {
    const data = await fetchTMDB(`/discover/${type}`, params);
    return (data?.results || []).map((m: any) => ({ ...m, media_type: type }));
}

export interface PersonDetails {
    id: number;
    name: string;
    biography: string;
    birthday: string | null;
    deathday: string | null;
    place_of_birth: string | null;
    profile_path: string | null;
    known_for_department: string;
    popularity: number;
    also_known_as?: string[];
    imdb_id?: string;
}

export interface PersonCredit extends Movie {
    character?: string;
    job?: string;
    department?: string;
}

export interface PersonCreditsResponse {
    cast: PersonCredit[];
    crew: PersonCredit[];
}

export async function getPersonDetails(personId: number | string): Promise<PersonDetails | null> {
    return fetchTMDB(`/person/${personId}`);
}

export async function getPersonCredits(personId: number | string): Promise<PersonCreditsResponse | null> {
    const data = await fetchTMDB(`/person/${personId}/combined_credits`);
    if (!data) return null;
    return {
        cast: (data.cast || []).map((item: any) => ({
            ...item,
            media_type: item.media_type || (item.title ? 'movie' : 'tv')
        })),
        crew: (data.crew || []).map((item: any) => ({
            ...item,
            media_type: item.media_type || (item.title ? 'movie' : 'tv')
        }))
    };
}

