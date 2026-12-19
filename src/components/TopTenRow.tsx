'use client';

import { getImageUrl, Movie } from '@/lib/tmdb';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { memo, useRef } from 'react';

interface TopTenRowProps {
    movies: Movie[];
}

function TopTenRow({ movies }: TopTenRowProps) {
    const rowRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: 'left' | 'right') => {
        if (rowRef.current) {
            const scrollAmount = direction === 'left' ? -rowRef.current.clientWidth / 1.5 : rowRef.current.clientWidth / 1.5;
            rowRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
    };

    if (!movies.length) return null;

    return (
        <section className="py-8 w-full relative z-20 row-cv-tall">
            <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 mb-6">
                <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                        <h2 className="text-3xl lg:text-5xl font-extrabold tracking-widest text-[#222] font-outline-2 uppercase">
                            TOP 10
                        </h2>
                        <span className="text-xs uppercase tracking-[0.3em] font-medium text-text-secondary ml-1">
                            Content Today
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={() => scroll('left')} aria-label="Scroll left" className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/75 hover:text-white transition-all cursor-pointer">
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button onClick={() => scroll('right')} aria-label="Scroll right" className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/75 hover:text-white transition-all cursor-pointer">
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            <div ref={rowRef} className="row-container max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 gap-8 lg:gap-14 pt-4 pb-12">
                {movies.slice(0, 10).map((movie, index) => {
                    const title = movie.title || movie.name || '';
                    const type = movie.media_type || 'movie';
                    
                    return (
                        <Link 
                            key={`${type}:${movie.id}`}
                            href={`/details/${type}/${movie.id}`}
                            prefetch={false}
                            className="flex-shrink-0 relative w-[140px] md:w-[180px] lg:w-[220px] group cursor-pointer block"
                        >
                            {/* Giant Number Behind */}
                            <div className="absolute -left-6 -bottom-6 md:-left-10 md:-bottom-8 lg:-left-12 lg:-bottom-10 z-0 select-none pointer-events-none">
                                <span className="text-[120px] md:text-[160px] lg:text-[200px] font-black leading-none text-transparent stroke-text drop-shadow-[0_0_15px_rgba(229,9,20,0.15)]">
                                    {index + 1}
                                </span>
                            </div>

                            {/* Poster Card with Liquid Glass Framing */}
                            <div className="liquid-poster-frame relative z-10 aspect-[2/3] w-full rounded-2xl overflow-hidden shadow-2xl shadow-black/50 bg-[#101014] transition-all duration-300 group-hover:-translate-y-2 group-hover:scale-[1.03] group-hover:shadow-[0_16px_36px_rgba(0,0,0,0.85)]">
                                <Image
                                    src={getImageUrl(movie.poster_path, 'w342')}
                                    alt={title}
                                    fill
                                    decoding="async"
                                    className="object-cover"
                                    sizes="(max-width: 768px) 140px, (max-width: 1200px) 180px, 220px"
                                />
                                <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-300"></div>
                            </div>
                        </Link>
                    );
                })}
            </div>
            
            <style jsx>{`
                .stroke-text {
                    -webkit-text-stroke: 4px rgba(229, 9, 20, 0.4);
                    paint-order: stroke fill;
                }
                @media (min-width: 768px) {
                    .stroke-text {
                        -webkit-text-stroke: 6px rgba(229, 9, 20, 0.5);
                    }
                }
                @media (min-width: 1024px) {
                    .stroke-text {
                        -webkit-text-stroke: 8px rgba(229, 9, 20, 0.6);
                    }
                }
                .font-outline-2 {
                    -webkit-text-stroke: 1px rgba(229, 9, 20, 0.6);
                    color: transparent;
                }
            `}</style>
        </section>
    );
}

export default memo(TopTenRow);
