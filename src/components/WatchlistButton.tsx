'use client';

import { useWatchlistStore } from '@/lib/store';
import { Bookmark, BookmarkCheck, Loader2 } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';

interface WatchlistButtonProps {
    item: {
        id: string | number;
        imdbID?: string;
        title?: string;
        name?: string;
        poster_path: string | null;
        media_type?: 'movie' | 'tv' | 'anime';
        vote_average: number;
        release_date?: string;
        first_air_date?: string;
    };
    variant?: 'icon' | 'full';
    className?: string;
}

function WatchlistButton({ item, variant = 'icon', className = '' }: WatchlistButtonProps) {
    const itemId = String(item.imdbID || item.id);
    const isInitialized = useWatchlistStore((state) => state.isInitialized);
    const isInWatchlist = useWatchlistStore((state) => state.items.some((i) => i.id === itemId));
    const addToWatchlist = useWatchlistStore((state) => state.addToWatchlist);
    const removeFromWatchlist = useWatchlistStore((state) => state.removeFromWatchlist);
    const [isAnimating, setIsAnimating] = useState(false);
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current !== null) {
                window.clearTimeout(timerRef.current);
            }
        };
    }, []);

    const handleToggle = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        setIsAnimating(true);
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => setIsAnimating(false), 300);

        if (isInWatchlist) {
            removeFromWatchlist(itemId);
        } else {
            addToWatchlist({
                id: itemId,
                imdbID: item.imdbID,
                title: item.title || item.name || 'Untitled',
                poster_path: item.poster_path || '',
                media_type: item.media_type || 'movie',
                vote_average: item.vote_average || 0,
                release_date: item.release_date || item.first_air_date,
            });
        }
    };

    // Show neutral placeholder until store initializes from localStorage (avoids hydration mismatch)
    if (!isInitialized) {
        return variant === 'icon' ? (
            <button className={`w-9 h-9 rounded-full liquid-glass-pill flex items-center justify-center ${className}`} disabled aria-label="Watchlist loading">
                <Bookmark className="w-4 h-4 text-white/40" />
            </button>
        ) : (
            <button className={`liquid-glass-pill rounded-full px-4 sm:px-5 py-3 text-sm font-bold flex items-center gap-2 text-white/70 whitespace-nowrap ${className}`} disabled>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading...</span>
            </button>
        );
    }

    if (variant === 'icon') {
        return (
            <button
                onClick={handleToggle}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${isInWatchlist
                        ? 'liquid-btn-accent text-white'
                        : 'liquid-glass-pill text-white hover:text-white'
                    } ${isAnimating ? 'scale-110' : ''} ${className}`}
                title={isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            >
                {isInWatchlist ? (
                    <BookmarkCheck className="w-4 h-4" />
                ) : (
                    <Bookmark className="w-4 h-4" />
                )}
            </button>
        );
    }

    return (
        <button
            onClick={handleToggle}
            title={isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            aria-label={isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            className={`flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full font-bold text-sm transition-all cursor-pointer whitespace-nowrap ${isInWatchlist
                    ? 'liquid-btn-accent text-white'
                    : 'liquid-glass-pill text-white hover:text-white'
                } ${isAnimating ? 'scale-105' : ''} ${className}`}
        >
            {isInWatchlist ? (
                <>
                    <BookmarkCheck className="w-4 h-4" />
                    <span>In Watchlist</span>
                </>
            ) : (
                <>
                    <Bookmark className="w-4 h-4 text-accent" />
                    <span>Watchlist</span>
                </>
            )}
        </button>
    );
}

export default memo(WatchlistButton);
