import { NextRequest, NextResponse } from 'next/server';

const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const ALLOWED_ROOTS = new Set([
    'movie',
    'tv',
    'trending',
    'discover',
    'search',
    'person',
    'find',
    'genre',
    'configuration',
]);
const SAFE_SEGMENT_RE = /^[a-zA-Z0-9_-]+$/;

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    if (!TMDB_API_KEY) {
        return NextResponse.json(
            { error: 'TMDB API key is not configured' },
            { status: 503, headers: { 'Cache-Control': 'no-store' } }
        );
    }

    const { path } = await context.params;
    if (!Array.isArray(path) || path.length === 0 || path.length > 5) {
        return NextResponse.json({ error: 'Invalid TMDB path' }, { status: 400 });
    }

    if (!ALLOWED_ROOTS.has(path[0]) || !path.every((seg) => SAFE_SEGMENT_RE.test(seg))) {
        return NextResponse.json({ error: 'Unsupported TMDB endpoint' }, { status: 400 });
    }

    const tmdbParams = new URLSearchParams();
    request.nextUrl.searchParams.forEach((value, key) => {
        if (key !== 'api_key') {
            tmdbParams.set(key, value);
        }
    });
    tmdbParams.set('api_key', TMDB_API_KEY);

    const endpoint = path.join('/');
    const url = `${TMDB_BASE_URL}/${endpoint}?${tmdbParams.toString()}`;
    const isSearch = path[0] === 'search';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
        const res = await fetch(url, {
            signal: controller.signal,
            next: { revalidate: isSearch ? 300 : 3600 },
        });

        if (!res.ok) {
            return NextResponse.json(
                { error: 'TMDB upstream error' },
                { status: res.status, headers: { 'Cache-Control': 'no-store' } }
            );
        }

        const data = await res.json();
        return NextResponse.json(data, {
            status: 200,
            headers: {
                'Cache-Control': isSearch
                    ? 'public, s-maxage=300, stale-while-revalidate=3600'
                    : 'public, s-maxage=3600, stale-while-revalidate=86400',
            },
        });
    } catch (error: unknown) {
        const isTimeout = error instanceof Error && error.name === 'AbortError';
        return NextResponse.json(
            { error: isTimeout ? 'TMDB request timed out' : 'Failed to fetch from TMDB' },
            { status: isTimeout ? 504 : 502, headers: { 'Cache-Control': 'no-store' } }
        );
    } finally {
        clearTimeout(timeoutId);
    }
}
