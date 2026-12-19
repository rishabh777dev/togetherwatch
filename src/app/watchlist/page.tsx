'use client';

import Navbar from '@/components/Navbar';
import WatchlistButton from '@/components/WatchlistButton';
import { useWatchlistStore } from '@/lib/store';
import { getImageUrl } from '@/lib/tmdb';
import { Bookmark, Film, Play, Star, Trash2, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function WatchlistPage() {
    const router = useRouter();
    const { items, clearWatchlist } = useWatchlistStore();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleWatchTogether = (e: React.MouseEvent, id: string, type: string) => {
        e.preventDefault();
        router.push(`/room/create?type=${type}&id=${id}`);
    };

    if (!mounted) {
        return (
            <main className="min-h-screen bg-bg-primary">
                <Navbar />
                <div className="pt-20 flex items-center justify-center h-[60vh]">
                    <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-bg-primary">
            <Navbar />

            <div className="pt-20 pb-12">
                {/* Header */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <div className="inline-flex items-center gap-2 liquid-glass-pill rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-accent mb-3">
                                <Bookmark className="w-3.5 h-3.5 text-accent" />
                                Personal Library
                            </div>
                            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                                My Watchlist
                            </h1>
                            <p className="text-text-secondary mt-1 text-sm font-medium">
                                {items.length} {items.length === 1 ? 'title' : 'titles'} saved to watch
                            </p>
                        </div>

                        {items.length > 0 && (
                            <button
                                onClick={() => {
                                    if (confirm('Clear your entire watchlist?')) {
                                        clearWatchlist();
                                    }
                                }}
                                className="liquid-glass-pill rounded-full text-red-400 hover:text-red-300 flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                            >
                                <Trash2 className="w-4 h-4" />
                                Clear All
                            </button>
                        )}
                    </div>

                    {/* Empty State */}
                    {items.length === 0 ? (
                        <div className="text-center py-20 liquid-glass-panel rounded-3xl p-8 max-w-xl mx-auto shadow-2xl">
                            <div className="liquid-lens-avatar w-20 h-20 mx-auto mb-5 flex items-center justify-center">
                                <Film className="w-8 h-8 text-accent" />
                            </div>
                            <h2 className="text-2xl font-black text-white mb-2">Your watchlist is empty</h2>
                            <p className="text-text-secondary mb-6 text-sm max-w-md mx-auto font-medium">
                                Start bookmarking movies and TV shows to create your personal fluid glass cinema queue.
                            </p>
                            <Link href="/browse" className="liquid-btn-accent rounded-full inline-flex items-center gap-2 px-6 py-3 text-sm font-bold cursor-pointer">
                                Browse Titles
                            </Link>
                        </div>
                    ) : (
                        /* Watchlist Grid */
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                            {items.map((item) => (
                                <div key={item.id} className="group select-none">
                                    <Link href={`/details/${item.media_type}/${item.id}`} prefetch={false}>
                                        <div className="liquid-poster-frame aspect-[2/3] relative rounded-2xl overflow-hidden bg-[#101014] shadow-lg transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-[0_16px_36px_rgba(0,0,0,0.85)]">
                                            <Image
                                                src={getImageUrl(item.poster_path, 'w342')}
                                                alt={item.title}
                                                fill
                                                decoding="async"
                                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
                                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                                            />

                                            {/* Overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent 
                                                          opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                                                <div className="flex items-center gap-1.5 mb-2.5">
                                                    <span className="liquid-glass-pill rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white">
                                                        {item.media_type === 'tv' ? 'TV' : item.media_type === 'anime' ? 'Anime' : 'Movie'}
                                                    </span>
                                                    {item.vote_average > 0 && (
                                                        <span className="liquid-glass-pill rounded-full flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold text-yellow-400">
                                                            <Star className="w-2.5 h-2.5 fill-yellow-400" />
                                                            {item.vote_average.toFixed(1)}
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
                                                        onClick={(e) => handleWatchTogether(e, item.id, item.media_type)}
                                                        title="Watch Party"
                                                        className="liquid-glass-pill rounded-full text-white text-xs 
                                                                 w-8 h-8 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <Users className="w-3.5 h-3.5 text-accent" />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Remove Button */}
                                            <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                                <WatchlistButton
                                                    item={{
                                                        id: item.id,
                                                        imdbID: item.imdbID,
                                                        title: item.title,
                                                        poster_path: item.poster_path,
                                                        media_type: item.media_type,
                                                        vote_average: item.vote_average,
                                                        release_date: item.release_date,
                                                    }}
                                                    variant="icon"
                                                />
                                            </div>
                                        </div>
                                    </Link>
                                    <h3 className="mt-2 text-xs sm:text-sm font-bold truncate text-white group-hover:text-accent transition-colors">{item.title}</h3>
                                    <p className="text-[11px] font-medium text-text-muted mt-0.5">
                                        {item.release_date?.split('-')[0] || 'N/A'}
                                        <span className="mx-1">•</span>
                                        Added {new Date(item.addedAt).toLocaleDateString()}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
