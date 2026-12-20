'use client';

import { LogIn, LogOut, Menu, Search, User, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { supabase } from '@/lib/supabase';
import { searchMulti, getImageUrl, Movie } from '@/lib/tmdb';
import { useRouter } from 'next/navigation';
import InstallAppButton from '@/components/InstallAppButton';

const NAVBAR_GENRES = [
    { id: 'action', name: 'Action' },
    { id: 'comedy', name: 'Comedy' },
    { id: 'drama', name: 'Drama' },
    { id: 'horror', name: 'Horror' },
    { id: 'romance', name: 'Romance' },
    { id: 'sci-fi', name: 'Sci-Fi' },
    { id: 'thriller', name: 'Thriller' },
    { id: 'animation', name: 'Animation' },
    { id: 'family', name: 'Family' },
    { id: 'mystery', name: 'Mystery' },
];

const NAVBAR_PROVIDERS = [
    { id: 'netflix', name: 'Netflix' },
    { id: 'amazon-prime', name: 'Amazon Prime' },
    { id: 'disney-plus', name: 'Disney+' },
    { id: 'apple-tv', name: 'Apple TV+' },
    { id: 'jio-cinema', name: 'Jio Cinema' },
];

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isMobileGenresOpen, setIsMobileGenresOpen] = useState(false);
    const [isMobileOttOpen, setIsMobileOttOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Movie[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const { user, isInitialized } = useAuthStore();
    const router = useRouter();

    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    // Debounced search logic for Navbar
    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        let active = true;

        const fetchResults = async () => {
            setIsSearching(true);
            try {
                const results = await searchMulti(searchQuery);
                if (active) {
                    setSearchResults(results.slice(0, 5) || []);
                }
            } catch (err) {
                console.error('Navbar search error:', err);
                if (active) {
                    setSearchResults([]);
                }
            } finally {
                if (active) {
                    setIsSearching(false);
                }
            }
        };

        const timer = setTimeout(() => {
            fetchResults();
        }, 300);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [searchQuery]);

    useEffect(() => {
        const handleScroll = () => {
            const scrolled = window.scrollY > 50;
            setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (!isSearchOpen && !isMobileMenuOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsSearchOpen(false);
                setSearchQuery('');
                setIsMobileMenuOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSearchOpen, isMobileMenuOpen]);

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300
                  ${isScrolled ? 'liquid-navbar' : 'bg-gradient-to-b from-[#070709]/95 via-[#070709]/60 to-transparent'}`}
        >
            <nav className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12">
                <div className="flex items-center justify-between h-16 md:h-20">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 group shrink-0">
                        <div className="relative w-9 h-9 group-hover:scale-105 transition-transform duration-300">
                            <Image
                                src="/logo.webp"
                                alt="TogetherWatch Logo"
                                fill
                                className="object-contain"
                                priority
                            />
                        </div>
                        <span className="font-bold text-lg sm:text-xl hidden sm:block whitespace-nowrap">
                            Together<span className="text-accent">Watch</span>
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden lg:flex items-center gap-0.5 xl:gap-1 text-[13px] xl:text-sm font-medium">
                        <Link
                            href="/"
                            className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors whitespace-nowrap"
                        >
                            Home
                        </Link>
                        <Link
                            href="/browse"
                            className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors whitespace-nowrap"
                        >
                            Browse
                        </Link>

                        {/* Genre Dropdown */}
                        <div className="relative group/genre">
                            <button className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors flex items-center gap-1 whitespace-nowrap">
                                <span>Genre</span>
                                <svg className="w-3.5 h-3.5 transition-transform duration-300 group-hover/genre:rotate-180" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                            </button>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-48 opacity-0 invisible group-hover/genre:opacity-100 group-hover/genre:visible transition-all duration-200 z-50">
                                <div className="liquid-glass-popover rounded-2xl p-2 shadow-2xl grid grid-cols-1 gap-0.5">
                                    {NAVBAR_GENRES.map((g) => (
                                        <Link
                                            key={g.id}
                                            href={`/browse?genre=${g.id}`}
                                            className="block px-3.5 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                        >
                                            {g.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* OTT Dropdown */}
                        <div className="relative group/ott">
                            <button className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors flex items-center gap-1 whitespace-nowrap">
                                <span>OTT</span>
                                <svg className="w-3.5 h-3.5 transition-transform duration-300 group-hover/ott:rotate-180" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                            </button>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-48 opacity-0 invisible group-hover/ott:opacity-100 group-hover/ott:visible transition-all duration-200 z-50">
                                <div className="liquid-glass-popover rounded-2xl p-2 shadow-2xl grid grid-cols-1 gap-0.5">
                                    {NAVBAR_PROVIDERS.map((p) => (
                                        <Link
                                            key={p.id}
                                            href={`/browse?provider=${p.id}`}
                                            className="block px-3.5 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                        >
                                            {p.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <Link
                            href="/browse?type=movie"
                            className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors whitespace-nowrap"
                        >
                            Movies
                        </Link>
                        <Link
                            href="/browse?type=tv"
                            className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors whitespace-nowrap"
                        >
                            TV Shows
                        </Link>
                        <Link
                            href="/watchlist"
                            className="px-2 xl:px-3 py-1.5 text-text-secondary hover:text-white transition-colors whitespace-nowrap"
                        >
                            Watchlist
                        </Link>
                        <Link
                            href="/watch-together"
                            className="liquid-glass-pill rounded-full px-3.5 py-1.5 text-accent hover:text-white transition-all font-bold whitespace-nowrap text-xs xl:text-sm border-accent/30 flex items-center gap-1.5"
                        >
                            Watch Together
                        </Link>
                    </div>

                    {/* Right Side */}
                    <div className="flex items-center gap-2">
                        {/* Install App Button (PWA) */}
                        <InstallAppButton variant="navbar" />

                        {/* Search */}
                        <div className="relative">
                            {isSearchOpen ? (
                                <div className="flex items-center animate-fade-in">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && searchQuery.trim()) {
                                                router.push(`/browse?q=${encodeURIComponent(searchQuery)}`);
                                                setIsSearchOpen(false);
                                                setSearchQuery('');
                                            }
                                        }}
                                        placeholder="Search titles..."
                                        className="w-36 sm:w-44 lg:w-40 xl:w-48 px-4 py-1.5 liquid-glass-input rounded-full
                             text-sm text-white placeholder:text-white/45 outline-none"
                                        autoFocus
                                    />
                                    <button
                                        onClick={() => { setIsSearchOpen(false); setSearchQuery(''); }}
                                        className="ml-2 w-9 h-9 liquid-glass-pill rounded-full flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer"
                                        aria-label="Close search"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setIsSearchOpen(true)}
                                    className="w-9 h-9 liquid-glass-pill rounded-full flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer"
                                    aria-label="Search"
                                >
                                    <Search className="w-4 h-4" />
                                </button>
                            )}

                            {/* Search Results Dropdown */}
                            {isSearchOpen && searchQuery.trim() && (
                                <div className="absolute right-0 mt-2 w-80 md:w-96 liquid-glass-popover rounded-2xl shadow-2xl overflow-hidden z-50 animate-slide-up">
                                    {isSearching ? (
                                        <div className="flex items-center justify-center py-6 text-sm text-text-secondary">
                                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                            Searching...
                                        </div>
                                    ) : searchResults.length === 0 ? (
                                        <div className="py-6 text-center text-sm text-text-secondary">
                                            No results found
                                        </div>
                                    ) : (
                                        <div className="p-2 divide-y divide-white/5">
                                            {searchResults.map((item) => {
                                                const title = item.title || item.name || 'Untitled';
                                                const type = item.media_type === 'tv' ? 'TV Show' : 'Movie';
                                                const releaseYear = (item.release_date || item.first_air_date)?.split('-')[0];
                                                const imgPath = item.poster_path || item.backdrop_path;

                                                return (
                                                    <Link
                                                        key={`${item.media_type}:${item.id}`}
                                                        href={`/details/${item.media_type || 'movie'}/${item.id}`}
                                                        onClick={() => {
                                                            setIsSearchOpen(false);
                                                            setSearchQuery('');
                                                        }}
                                                        className="flex items-center gap-3 p-2 hover:bg-white/10 rounded-xl transition-all group text-left"
                                                    >
                                                        <div className="relative w-10 h-14 bg-[#14141a] rounded-lg overflow-hidden flex-shrink-0 border border-white/10">
                                                            <Image
                                                                src={getImageUrl(imgPath, 'w92')}
                                                                alt={title}
                                                                fill
                                                                decoding="async"
                                                                className="object-cover"
                                                                sizes="40px"
                                                            />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="text-sm font-semibold text-white truncate group-hover:text-accent transition-colors">
                                                                {title}
                                                            </h4>
                                                            <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-2">
                                                                <span className="px-1.5 py-0.5 rounded liquid-glass-pill uppercase text-[9px] font-bold text-white tracking-wide">
                                                                    {type}
                                                                </span>
                                                                {releaseYear && <span>{releaseYear}</span>}
                                                                {item.vote_average > 0 && (
                                                                    <span className="text-yellow-400 font-medium">
                                                                        ★ {item.vote_average.toFixed(1)}
                                                                    </span>
                                                                )}
                                                            </p>
                                                        </div>
                                                    </Link>
                                                );
                                            })}
                                            <div className="pt-2 px-2 pb-1 border-t border-white/5">
                                                <Link
                                                    href={`/browse?q=${encodeURIComponent(searchQuery)}`}
                                                    onClick={() => {
                                                        setIsSearchOpen(false);
                                                        setSearchQuery('');
                                                    }}
                                                    className="block w-full py-2 bg-white/10 hover:bg-white/15 rounded-xl text-center text-xs font-bold text-white transition-all"
                                                >
                                                    See all results
                                                </Link>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Auth Buttons - Desktop & Mobile User Icon */}
                        <div className="flex items-center gap-2">
                            {isInitialized ? (
                                user ? (
                                    <>
                                        {/* Desktop User Info & SignOut */}
                                        <div className="hidden sm:flex items-center gap-3">
                                            <span className="text-sm font-medium text-text-secondary truncate max-w-[120px]">
                                                {user.email?.split('@')[0]}
                                            </span>
                                            <Link
                                                href="/dashboard"
                                                className="flex items-center justify-center w-9 h-9 liquid-glass-pill rounded-full transition-colors"
                                                title="Account"
                                            >
                                                <User className="w-4 h-4 text-text-secondary hover:text-white" />
                                            </Link>
                                            <button
                                                onClick={handleLogout}
                                                className="flex items-center justify-center w-9 h-9 bg-red-500/10 hover:bg-red-500/20 rounded-full transition-colors"
                                                title="Sign Out"
                                            >
                                                <LogOut className="w-4 h-4 text-red-500" />
                                            </button>
                                        </div>

                                        {/* Mobile User Icon Button */}
                                        <Link
                                            href="/dashboard"
                                            className="sm:hidden flex items-center justify-center w-9 h-9 liquid-glass-pill rounded-full text-accent transition-colors"
                                            title="Account"
                                        >
                                            <User className="w-4 h-4" />
                                        </Link>
                                    </>
                                ) : (
                                    <>
                                        {/* Desktop Sign In Button */}
                                        <Link
                                            href="/login"
                                            className="hidden sm:flex items-center gap-1.5 px-4 py-2 liquid-btn-accent rounded-full transition-all text-white text-xs xl:text-[13px] font-bold whitespace-nowrap"
                                        >
                                            <LogIn className="w-3.5 h-3.5" />
                                            <span>Sign In</span>
                                        </Link>

                                        {/* Mobile Sign In Icon Button */}
                                        <Link
                                            href="/login"
                                            className="sm:hidden flex items-center justify-center w-9 h-9 liquid-btn-accent rounded-full text-white transition-colors"
                                            title="Sign In"
                                        >
                                            <LogIn className="w-4 h-4" />
                                        </Link>
                                    </>
                                )
                            ) : (
                                <div className="w-9 sm:w-24 h-9 bg-white/5 animate-pulse rounded-full"></div>
                            )}
                        </div>

                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="lg:hidden w-9 h-9 liquid-glass-pill rounded-full flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer"
                            aria-label="Toggle Menu"
                        >
                            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Mobile Menu */}
            {isMobileMenuOpen && (
                <div className="lg:hidden mx-3 mt-2 liquid-glass-popover rounded-3xl animate-slide-down overflow-hidden">
                    <div className="px-3 py-3 space-y-1">
                        <Link
                            href="/"
                            className="block px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-medium"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Home
                        </Link>
                        <Link
                            href="/browse"
                            className="block px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-medium"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Browse
                        </Link>

                        {/* Mobile Genre Accordion */}
                        <div>
                            <button
                                onClick={() => setIsMobileGenresOpen(!isMobileGenresOpen)}
                                className="w-full flex items-center justify-between px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-left text-sm font-medium"
                            >
                                <span>Genre</span>
                                {isMobileGenresOpen ? (
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
                                ) : (
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                                )}
                            </button>
                            {isMobileGenresOpen && (
                                <div className="pl-4 pr-2 py-1.5 grid grid-cols-2 gap-1 bg-white/[0.03] rounded-2xl my-1">
                                    {NAVBAR_GENRES.map((g) => (
                                        <Link
                                            key={g.id}
                                            href={`/browse?genre=${g.id}`}
                                            className="block px-3 py-2 text-xs text-white/75 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                setIsMobileGenresOpen(false);
                                            }}
                                        >
                                            {g.name}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Mobile OTT Accordion */}
                        <div>
                            <button
                                onClick={() => setIsMobileOttOpen(!isMobileOttOpen)}
                                className="w-full flex items-center justify-between px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-left text-sm font-medium"
                            >
                                <span>OTT Platforms</span>
                                {isMobileOttOpen ? (
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
                                ) : (
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                                )}
                            </button>
                            {isMobileOttOpen && (
                                <div className="pl-4 pr-2 py-1.5 grid grid-cols-1 gap-1 bg-white/[0.03] rounded-2xl my-1">
                                    {NAVBAR_PROVIDERS.map((p) => (
                                        <Link
                                            key={p.id}
                                            href={`/browse?provider=${p.id}`}
                                            className="block px-3 py-2 text-xs text-white/75 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                                            onClick={() => {
                                                setIsMobileMenuOpen(false);
                                                setIsMobileOttOpen(false);
                                            }}
                                        >
                                            {p.name}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <Link
                            href="/browse?type=movie"
                            className="block px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-medium"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Movies
                        </Link>
                        <Link
                            href="/browse?type=tv"
                            className="block px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-medium"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            TV Shows
                        </Link>
                        <Link
                            href="/watchlist"
                            className="block px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-medium"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Watchlist
                        </Link>
                        <Link
                            href="/watch-together"
                            className="block px-4 py-2.5 text-accent hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-bold"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Watch Together
                        </Link>
                        
                        {/* Mobile Install App Button */}
                        <div className="pt-2 pb-1">
                            <InstallAppButton variant="mobile" onInstalled={() => setIsMobileMenuOpen(false)} />
                        </div>

                        <hr className="border-white/10 my-2" />
                        
                        {isInitialized && user ? (
                            <>
                                <Link
                                    href="/dashboard"
                                    className="block px-4 py-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-2xl transition-colors text-sm font-medium"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                >
                                    Dashboard
                                </Link>
                                <button
                                    onClick={() => {
                                        handleLogout();
                                        setIsMobileMenuOpen(false);
                                    }}
                                    className="w-full text-left px-4 py-2.5 text-red-400 hover:bg-red-500/10 rounded-2xl transition-colors text-sm font-medium"
                                >
                                    Sign Out
                                </button>
                            </>
                        ) : (
                            <Link
                                href="/login"
                                className="block px-4 py-3 liquid-btn-accent text-white rounded-full text-center font-bold text-sm"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
