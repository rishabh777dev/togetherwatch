'use client';

import { getImageUrl, Movie } from '@/lib/tmdb';
import { Info, Play, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface HeroSlideProps {
    movie: Movie;
    isActive: boolean;
    shouldLoadImage: boolean;
    index: number;
}

function HeroSlide({ movie, isActive, shouldLoadImage, index }: HeroSlideProps) {
    const title = movie.title || movie.name || '';
    const releaseYear = movie.release_date
        ? new Date(movie.release_date).getFullYear()
        : movie.first_air_date
            ? new Date(movie.first_air_date).getFullYear()
            : '';

    return (
        <div className={`absolute inset-0 transition-opacity duration-700 ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
            {/* Background Image */}
            <div className="absolute inset-0 bg-[#0b0b0b]">
                {shouldLoadImage && (
                    <Image
                        src={getImageUrl(movie.backdrop_path, 'w1280')}
                        alt={title}
                        fill
                        className="object-cover object-top sm:object-center"
                        priority={index === 0}
                        sizes="100vw"
                    />
                )}
                {/* Gradient Overlays tuned for mobile & desktop readability */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0b] via-[#0b0b0b]/60 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-bg-primary via-bg-primary/80 to-transparent" />
            </div>

            {/* Content Container - Pushed lower on mobile so hero image is clearly visible */}
            <div className="relative h-full flex items-end pb-24 sm:pb-28 pt-24">
                <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 w-full">
                    <div className="max-w-2xl">
                        
                        {/* Title - Bold cinematic impact font style */}
                        <Link 
                            href={`/details/${movie.media_type || 'movie'}/${movie.id}`}
                            className="block group"
                        >
                            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black mb-3 tracking-tighter uppercase animate-slide-up leading-[0.95] drop-shadow-[0_4px_30px_rgba(0,0,0,0.9)] text-white group-hover:text-accent transition-colors">
                                {title}
                            </h1>
                        </Link>

                        {/* Metadata Row */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-4 animate-fade-in text-xs sm:text-sm font-semibold">
                            {movie.vote_average > 0 && (
                                <span className="liquid-glass-pill rounded-full flex items-center gap-1.5 text-yellow-400 px-3 py-1 text-xs font-bold">
                                    <Star className="w-3.5 h-3.5 fill-yellow-400" />
                                    {movie.vote_average.toFixed(1)}
                                </span>
                            )}
                            {releaseYear && (
                                <span className="liquid-glass-pill rounded-full text-white/90 px-3 py-1 text-xs">
                                    {releaseYear}
                                </span>
                            )}
                            {movie.genres && movie.genres.length > 0 && (
                                <span className="liquid-glass-pill rounded-full text-white/80 px-3 py-1 text-xs hidden sm:inline-flex">
                                    {movie.genres.slice(0, 2).map(g => g.name).join(' • ')}
                                </span>
                            )}
                            <span className="liquid-glass-pill rounded-full text-cyan-300 px-3 py-1 text-[10px] font-black uppercase tracking-wider">
                                {movie.media_type === 'tv' ? 'Series' : 'Movie'}
                            </span>
                        </div>

                        {/* Description - 2 lines on mobile, 3 lines on desktop */}
                        <p className="text-text-secondary text-sm sm:text-base lg:text-lg leading-relaxed mb-6 line-clamp-2 sm:line-clamp-3 animate-slide-up max-w-xl font-medium" style={{ animationDelay: '100ms' }}>
                            {movie.overview}
                        </p>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-3 sm:gap-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
                            <Link
                                href={`/watch/${movie.media_type || 'movie'}/${movie.id}`}
                                className="liquid-btn-primary rounded-full px-6 sm:px-8 py-2.5 sm:py-3 text-black font-bold flex items-center gap-2 text-sm sm:text-base cursor-pointer"
                            >
                                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-black text-black" />
                                <span>Play</span>
                            </Link>
                            <Link
                                href={`/details/${movie.media_type || 'movie'}/${movie.id}`}
                                className="liquid-glass-pill rounded-full flex items-center gap-2 text-white px-5 sm:px-7 py-2.5 sm:py-3 text-sm sm:text-base font-semibold hover:text-white cursor-pointer"
                            >
                                <Info className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                                <span>See More</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

interface HeroCarouselProps {
    movies: Movie[];
}

export default function HeroCarousel({ movies }: HeroCarouselProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [visitedIndices, setVisitedIndices] = useState<number[]>(() => [0]);
    const [touchStartX, setTouchStartX] = useState<number | null>(null);
    const [touchEndX, setTouchEndX] = useState<number | null>(null);

    const minSwipeDistance = 40;

    useEffect(() => {
        setVisitedIndices((prev) => (prev.includes(activeIndex) ? prev : [...prev, activeIndex]));
    }, [activeIndex]);

    const nextSlide = () => {
        setActiveIndex((current) => (current + 1) % movies.length);
    };

    const prevSlide = () => {
        setActiveIndex((current) => (current - 1 + movies.length) % movies.length);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchEndX(null);
        setTouchStartX(e.targetTouches[0].clientX);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        setTouchEndX(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = () => {
        if (touchStartX === null || touchEndX === null) return;
        const distance = touchStartX - touchEndX;

        if (distance > minSwipeDistance) {
            nextSlide();
        } else if (distance < -minSwipeDistance) {
            prevSlide();
        }
    };

    useEffect(() => {
        if (!movies.length) return;
        const interval = setInterval(() => {
            setActiveIndex((current) => (current + 1) % movies.length);
        }, 8000); // 8 seconds per slide
        return () => clearInterval(interval);
    }, [movies.length]);

    if (!movies.length) return null;

    return (
        <section
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="relative h-screen sm:h-[85vh] min-h-[650px] w-full overflow-hidden select-none cursor-grab active:cursor-grabbing"
        >
            {movies.map((movie, index) => (
                <HeroSlide
                    key={`${movie.media_type || 'movie'}:${movie.id}`}
                    movie={movie}
                    isActive={index === activeIndex}
                    shouldLoadImage={index === activeIndex || visitedIndices.includes(index)}
                    index={index}
                />
            ))}

            {/* Pagination Indicators & Swipe Controls */}
            <div className="absolute bottom-8 sm:bottom-20 right-4 sm:right-12 z-20 flex items-center gap-2.5">
                {/* Arrow navigation buttons */}
                <button
                    onClick={prevSlide}
                    className="liquid-glass-pill p-2.5 rounded-full text-white/80 hover:text-white transition-all cursor-pointer"
                    aria-label="Previous slide"
                >
                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                </button>

                {movies.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setActiveIndex(index)}
                        className={`transition-all duration-300 rounded-full ${
                            index === activeIndex ? 'w-6 sm:w-8 h-2 sm:h-2.5 bg-accent shadow-[0_0_12px_rgba(229,9,20,0.6)]' : 'w-2 sm:w-2.5 h-2 sm:h-2.5 bg-white/40 hover:bg-white/80'
                        }`}
                        aria-label={`Go to slide ${index + 1}`}
                    />
                ))}

                <button
                    onClick={nextSlide}
                    className="liquid-glass-pill p-2.5 rounded-full text-white/80 hover:text-white transition-all cursor-pointer"
                    aria-label="Next slide"
                >
                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                </button>
            </div>
        </section>
    );
}
