import Image from 'next/image';
import { Github, Instagram, Twitter } from 'lucide-react';
import Link from 'next/link';

export default function Footer() {
    return (
        <footer className="relative mt-20 border-t border-white/10 bg-[#070709]/80 backdrop-blur-3xl overflow-hidden">
            {/* Ambient liquid glow in footer background */}
            <div className="absolute top-0 left-1/4 w-[400px] h-[150px] bg-accent/10 rounded-full blur-[120px] pointer-events-none -z-10" />
            <div className="absolute top-0 right-1/4 w-[300px] h-[150px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none -z-10" />

            <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 py-14 relative z-10">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-1">
                        <Link href="/" className="flex items-center gap-3 mb-4 group">
                            <div className="liquid-lens-avatar relative w-9 h-9 group-hover:scale-105 transition-transform duration-300 flex items-center justify-center p-1.5">
                                <Image
                                    src="/logo.webp"
                                    alt="TogetherWatch Logo"
                                    width={26}
                                    height={26}
                                    className="object-contain"
                                />
                            </div>
                            <span className="font-black text-xl text-white tracking-tight">
                                Together<span className="text-accent">Watch</span>
                            </span>
                        </Link>
                        <p className="text-white/50 text-xs sm:text-sm leading-relaxed mb-5 font-medium">
                            Experience movies and shows together with friends in ultra-low latency, fluid liquid glass.
                        </p>
                        <div className="flex items-center gap-2.5">
                            <a href="#" className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer" aria-label="Twitter">
                                <Twitter className="w-4 h-4" />
                            </a>
                            <a href="#" className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer" aria-label="Instagram">
                                <Instagram className="w-4 h-4" />
                            </a>
                            <a href="#" className="liquid-glass-pill rounded-full w-9 h-9 flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer" aria-label="GitHub">
                                <Github className="w-4 h-4" />
                            </a>
                        </div>
                    </div>

                    {/* Browse */}
                    <div>
                        <h4 className="font-black text-xs uppercase tracking-[0.2em] text-white/80 mb-4">Browse</h4>
                        <ul className="space-y-2.5 text-xs sm:text-sm font-medium">
                            <li><Link href="/browse?type=movie" className="text-white/50 hover:text-white transition-colors">Movies</Link></li>
                            <li><Link href="/browse?type=tv" className="text-white/50 hover:text-white transition-colors">TV Shows</Link></li>
                            <li><Link href="/browse?type=anime" className="text-white/50 hover:text-white transition-colors">Anime</Link></li>
                            <li><Link href="/" className="text-white/50 hover:text-white transition-colors">Trending Cinema</Link></li>
                        </ul>
                    </div>

                    {/* Features */}
                    <div>
                        <h4 className="font-black text-xs uppercase tracking-[0.2em] text-white/80 mb-4">Features</h4>
                        <ul className="space-y-2.5 text-xs sm:text-sm font-medium">
                            <li><Link href="/room/create" className="text-white/50 hover:text-white transition-colors">Create Watch Party</Link></li>
                            <li><Link href="/room/join" className="text-white/50 hover:text-white transition-colors">Join Secret Room</Link></li>
                            <li><Link href="/dashboard" className="text-white/50 hover:text-white transition-colors">Watch History</Link></li>
                            <li><Link href="/watchlist" className="text-white/50 hover:text-white transition-colors">Personal Watchlist</Link></li>
                        </ul>
                    </div>

                    {/* Legal */}
                    <div>
                        <h4 className="font-black text-xs uppercase tracking-[0.2em] text-white/80 mb-4">Platform</h4>
                        <ul className="space-y-2.5 text-xs sm:text-sm font-medium">
                            <li><span className="text-white/50">Pure Liquid Glass UI</span></li>
                            <li><span className="text-white/50">Zero-Buffering HLS Sync</span></li>
                            <li><span className="text-white/50">Cross-Platform PWA</span></li>
                            <li><span className="text-white/50">Community Driven</span></li>
                        </ul>
                    </div>
                </div>

                {/* Bottom */}
                <div className="border-t border-white/10 mt-12 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-medium text-white/40">
                    <p>
                        &copy; {new Date().getFullYear()} TogetherWatch. Designed with Pure Liquid Glass.
                    </p>
                    <p className="text-[11px] text-white/30 text-center md:text-right">
                        TogetherWatch does not host any video content. All streams are embedded from verified third-party providers.
                    </p>
                </div>
            </div>
        </footer>
    );
}
