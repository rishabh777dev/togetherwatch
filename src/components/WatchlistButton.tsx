'use client';

import { useWatchlistStore } from '@/lib/store';
import { Bookmark, BookmarkCheck, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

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

export default function WatchlistButton({ item, variant = 'icon', className = '' }: WatchlistButtonProps) {
    const { addToWatchlist, removeFromWatchlist, items } = useWatchlistStore();
    const [mounted, setMounted] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const itemId = String(item.imdbID || item.id);
    const isInWatchlist = items.some(i => i.id === itemId);

    const handleToggle = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 300);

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

    // Show loading until mounted (avoids hydration mismatch)
    if (!mounted) {
        return variant === 'icon' ? (
            <button className={`w-9 h-9 rounded-full liquid-glass-pill flex items-center justify-center ${className}`} disabled>
                <Loader2 className="w-4 h-4 animate-spin text-white/50" />
            </button>
        ) : (
            <button className={`liquid-glass-pill rounded-full px-5 py-3 text-sm sm:text-base font-bold flex items-center gap-2 text-white/70 ${className}`} disabled>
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
            className={`flex items-center gap-2 px-5 sm:px-6 py-3.5 rounded-full font-bold text-sm sm:text-base transition-all cursor-pointer ${isInWatchlist
                    ? 'liquid-btn-accent text-white'
                    : 'liquid-glass-pill text-white hover:text-white'
                } ${isAnimating ? 'scale-105' : ''} ${className}`}
        >
            {isInWatchlist ? (
                <>
                    <BookmarkCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>In Watchlist</span>
                </>
            ) : (
                <>
                    <Bookmark className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                    <span>Add to Watchlist</span>
                </>
            )}
        </button>
    );
}
