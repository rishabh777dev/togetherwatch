'use client';

import WatchlistButton from '@/components/WatchlistButton';
import { getImageUrl, Movie } from '@/lib/tmdb';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { memo, useRef, useState } from 'react';

interface MovieRowProps {
    title: string;
    movies: Movie[];
    mediaType?: 'movie' | 'tv';
}

function MovieRow({ title, movies, mediaType = 'movie' }: MovieRowProps) {
    const rowRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: 'left' | 'right') => {
        if (rowRef.current) {
            const scrollAmount = direction === 'left' ? -rowRef.current.clientWidth / 1.5 : rowRef.current.clientWidth / 1.5;
            rowRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
    };

    if (!movies.length) return null;

    return (
        <section className="py-6 lg:py-8 w-full row-cv">
            <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 mb-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-[3px] h-6 bg-accent rounded-full"></div>
                        <h2 className="text-xl md:text-2xl font-bold tracking-tight">{title}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => scroll('left')} 
                            aria-label="Scroll left"
                            className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/75 hover:text-white transition-all cursor-pointer"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button 
                            onClick={() => scroll('right')} 
                            aria-label="Scroll right"
                            className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/75 hover:text-white transition-all cursor-pointer"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            <div ref={rowRef} className="row-container max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 gap-3 sm:gap-4">
                {movies.slice(0, 12).map((movie) => (
                    <MovieCard key={`${movie.media_type || mediaType}:${movie.id}`} movie={movie} mediaType={mediaType} />
                ))}
            </div>
        </section>
    );
}

const MovieCard = memo(function MovieCard({ movie, mediaType }: { movie: Movie; mediaType: 'movie' | 'tv' }) {
    const [hasHovered, setHasHovered] = useState(false);
    const title = movie.title || movie.name || '';
    const type = movie.media_type || mediaType;
    const movieId = movie.id;

    // Prioritize poster_path for portrait movie/series poster
    const imagePath = movie.poster_path || movie.backdrop_path;

    const releaseYear = movie.release_date
        ? movie.release_date.slice(0, 4)
        : movie.first_air_date
            ? movie.first_air_date.slice(0, 4)
            : null;

    return (
        <Link 
            href={`/details/${type}/${movieId}`}
            prefetch={false}
            onMouseEnter={hasHovered ? undefined : () => setHasHovered(true)}
            className="flex-shrink-0 w-[140px] sm:w-[165px] md:w-[185px] lg:w-[205px] group cursor-pointer select-none"
        >
            {/* Poster Card (2:3 Portrait Aspect Ratio) with Liquid Glass Framing */}
            <div className="liquid-poster-frame relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-[#101014] shadow-lg shadow-black/40 transition-all duration-300 group-hover:scale-[1.04] group-hover:shadow-[0_16px_36px_rgba(0,0,0,0.85)]">
                <Image
                    src={getImageUrl(imagePath, 'w342')}
                    alt={title}
                    fill
                    decoding="async"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 140px, (max-width: 768px) 165px, (max-width: 1024px) 185px, 205px"
                />

                {/* Subtle vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-60 group-hover:opacity-40 transition-opacity duration-300 pointer-events-none" />

                {/* Rating Badge (Top Left) */}
                {movie.vote_average > 0 && (
                    <span className="absolute top-2.5 left-2.5 liquid-glass-pill rounded-full inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-white shadow-md z-10">
                        <span aria-hidden="true" className="text-yellow-400 leading-none">★</span>
                        {movie.vote_average.toFixed(1)}
                    </span>
                )}

                {/* Type Pill (Top Right) */}
                <span className="absolute top-2.5 right-2.5 z-10 liquid-glass-pill rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white/90">
                    {type === 'movie' ? 'Movie' : 'Series'}
                </span>

                {/* Lazy-mounted hover Play & Watchlist overlays (keeps initial DOM & SVG count tiny) */}
                {hasHovered && (
                    <>
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none z-10">
                            <div className="w-12 h-12 rounded-full liquid-btn-accent text-white flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform duration-300">
                                <Play className="w-5 h-5 fill-white ml-0.5" />
                            </div>
                        </div>
                        <div 
                            className="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                            }}
                        >
                            <WatchlistButton item={{...movie, media_type: type}} variant="icon" />
                        </div>
                    </>
                )}
            </div>

            {/* Title & Metadata Below Poster */}
            <div className="mt-2.5 px-0.5">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-accent transition-colors leading-snug">
                    {title}
                </h3>
                <p className="text-[10px] sm:text-[11px] font-semibold text-white/40 mt-0.5 truncate">
                    {releaseYear ? `${releaseYear} • ` : ''}
                    {type === 'movie' ? 'Movie' : 'TV Series'}
                </p>
            </div>
        </Link>
    );
});

export default memo(MovieRow);
