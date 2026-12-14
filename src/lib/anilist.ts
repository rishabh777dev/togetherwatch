// AniList GraphQL API Client
// Free anime metadata API with 500K+ anime entries

const ANILIST_API = 'https://graphql.anilist.co';

async function fetchAniList(query: string, variables: Record<string, unknown>) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    try {
        const response = await fetch(ANILIST_API, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({ query, variables }),
            signal: controller.signal,
        });

        if (!response.ok) return null;
        return await response.json();
    } finally {
        clearTimeout(timeoutId);
    }
}

export interface Anime {
    id: number;
    idMal?: number | null;
    title: {
        romaji: string;
        english: string | null;
        native: string;
    };
    coverImage: {
        extraLarge?: string;
        large: string;
        medium: string;
        color: string | null;
    };
    bannerImage: string | null;
    description: string;
    genres: string[];
    averageScore: number | null;
    episodes: number | null;
    duration?: number | null;
    status: string;
    seasonYear: number | null;
    format: string;
    studios?: {
        nodes: { id: number; name: string }[];
    };
    trailer?: {
        id: string;
        site: string;
    } | null;
    recommendations?: {
        nodes: {
            mediaRecommendation: AnimeSearchResult | null;
        }[];
    };
}

export interface AnimeSearchResult {
    id: number;
    title: {
        romaji: string;
        english: string | null;
    };
    coverImage: {
        large: string;
        medium: string;
    };
    averageScore: number | null;
    episodes: number | null;
    format: string;
}

// Search anime by title
export async function searchAnime(query: string, page: number = 1, perPage: number = 20): Promise<AnimeSearchResult[]> {
    try {
        const graphqlQuery = `
            query ($search: String, $page: Int, $perPage: Int) {
                Page(page: $page, perPage: $perPage) {
                    media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
                        id
                        title {
                            romaji
                            english
                        }
                        coverImage {
                            large
                            medium
                        }
                        averageScore
                        episodes
                        format
                    }
                }
            }
        `;

        const data = await fetchAniList(graphqlQuery, { search: query, page, perPage });
        return data?.data?.Page?.media || [];
    } catch (e) {
        console.error('searchAnime error:', e);
        return [];
    }
}

// Get popular/trending anime
export async function getTrendingAnime(page: number = 1, perPage: number = 20): Promise<AnimeSearchResult[]> {
    try {
        const graphqlQuery = `
            query ($page: Int, $perPage: Int) {
                Page(page: $page, perPage: $perPage) {
                    media(type: ANIME, sort: TRENDING_DESC) {
                        id
                        title {
                            romaji
                            english
                        }
                        coverImage {
                            large
                            medium
                        }
                        averageScore
                        episodes
                        format
                    }
                }
            }
        `;

        const data = await fetchAniList(graphqlQuery, { page, perPage });
        return data?.data?.Page?.media || [];
    } catch (e) {
        console.error('getTrendingAnime error:', e);
        return [];
    }
}

// Get detailed anime information
export async function getAnimeDetails(id: number): Promise<Anime | null> {
    try {
        const graphqlQuery = `
            query ($id: Int) {
                Media(id: $id, type: ANIME) {
                    id
                    idMal
                    title {
                        romaji
                        english
                        native
                    }
                    coverImage {
                        extraLarge
                        large
                        medium
                        color
                    }
                    bannerImage
                    description
                    genres
                    averageScore
                    episodes
                    duration
                    status
                    seasonYear
                    format
                    studios(isMain: true) {
                        nodes {
                            id
                            name
                        }
                    }
                    trailer {
                        id
                        site
                    }
                    recommendations(perPage: 12, sort: RATING_DESC) {
                        nodes {
                            mediaRecommendation {
                                id
                                title {
                                    romaji
                                    english
                                }
                                coverImage {
                                    large
                                    medium
                                }
                                averageScore
                                episodes
                                format
                            }
                        }
                    }
                }
            }
        `;

        const data = await fetchAniList(graphqlQuery, { id });
        return data?.data?.Media || null;
    } catch (e) {
        console.error('getAnimeDetails error:', e);
        return null;
    }
}

// Get popular anime by season
export async function getSeasonalAnime(
    season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL',
    year: number,
    page: number = 1
): Promise<AnimeSearchResult[]> {
    try {
        const graphqlQuery = `
            query ($season: MediaSeason, $year: Int, $page: Int, $perPage: Int) {
                Page(page: $page, perPage: $perPage) {
                    media(season: $season, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC) {
                        id
                        title {
                            romaji
                            english
                        }
                        coverImage {
                            large
                            medium
                        }
                        averageScore
                        episodes
                        format
                    }
                }
            }
        `;

        const data = await fetchAniList(graphqlQuery, { season, year, page, perPage: 20 });
        return data?.data?.Page?.media || [];
    } catch (e) {
        console.error('getSeasonalAnime error:', e);
        return [];
    }
}
