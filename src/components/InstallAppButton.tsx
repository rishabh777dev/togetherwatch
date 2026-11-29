'use client';

import { usePWAStore } from '@/store/usePWAStore';
import { Download, Monitor, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useState, useEffect } from 'react';

interface InstallAppButtonProps {
    variant?: 'navbar' | 'mobile' | 'card' | 'floating';
    onInstalled?: () => void;
}

export default function InstallAppButton({ variant = 'navbar', onInstalled }: InstallAppButtonProps) {
    const { isInstallable, isInstalled, isIOS, promptInstall, setShowIOSPrompt } = usePWAStore();
    const [dismissed, setDismissed] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        try {
            const isDismissed = sessionStorage.getItem('togetherwatch_install_dismissed');
            if (isDismissed) setDismissed(true);
        } catch (e) {}
    }, []);

    if (!mounted || isInstalled) return null;

    // Show if browser fired beforeinstallprompt OR if device is iOS (can be manually added to homescreen)
    const canPrompt = isInstallable || isIOS;

    const handleClick = async () => {
        if (isIOS) {
            setShowIOSPrompt(true);
            return;
        }
        const success = await promptInstall();
        if (success && onInstalled) {
            onInstalled();
        }
    };

    const handleDismiss = (e: React.MouseEvent) => {
        e.stopPropagation();
        setDismissed(true);
        try {
            sessionStorage.setItem('togetherwatch_install_dismissed', 'true');
        } catch (e) {}
    };

    if (variant === 'navbar') {
        if (!canPrompt) return null;
        return (
            <button
                onClick={handleClick}
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-pill text-white text-[11px] font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer"
                title="Install TogetherWatch App"
            >
                <Download className="w-3 h-3 text-accent" />
                <span>Install App</span>
            </button>
        );
    }

    if (variant === 'mobile') {
        if (!canPrompt) return null;
        return (
            <button
                onClick={handleClick}
                className="w-full flex items-center justify-between px-4 py-3 liquid-glass-card rounded-2xl text-white font-medium transition-all"
            >
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full liquid-btn-accent flex items-center justify-center">
                        <Download className="w-4 h-4 text-white" />
                    </div>
                    <div className="text-left">
                        <p className="text-sm font-bold text-white">Install App</p>
                        <p className="text-[11px] text-white/60">Add TogetherWatch to Home Screen</p>
                    </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold liquid-btn-accent text-white uppercase tracking-wider">
                    Free
                </span>
            </button>
        );
    }

    if (variant === 'card') {
        return (
            <div className="p-5 sm:p-6 liquid-glass-panel rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full liquid-lens-avatar flex items-center justify-center text-accent flex-shrink-0">
                        <Monitor className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-base font-bold text-white flex items-center gap-2">
                            TogetherWatch Native App
                            <span className="text-[10px] uppercase font-black px-2.5 py-0.5 liquid-glass-pill text-accent rounded-full">
                                PWA
                            </span>
                        </h4>
                        <p className="text-xs text-white/60 mt-0.5">
                            Install on your Windows, Mac, Android, or iOS device for borderless standalone playback and instant launch.
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleClick}
                    className="px-5 py-2.5 liquid-btn-accent text-white text-xs sm:text-sm font-bold rounded-full transition-all flex items-center gap-2 flex-shrink-0 cursor-pointer"
                >
                    <Download className="w-4 h-4" />
                    Install Now
                </button>
            </div>
        );
    }

    // Floating pill banner (shows bottom-right or bottom-center)
    if (variant === 'floating') {
        if (!canPrompt || dismissed) return null;
        return (
            <aside 
                aria-label="App installation prompt"
                className="fixed bottom-5 right-5 z-40 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto p-3.5 liquid-glass-panel rounded-3xl flex items-center gap-3.5 animate-slide-up"
            >
                <div className="w-10 h-10 rounded-full liquid-btn-accent flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0 pr-1">
                    <p className="text-xs font-bold text-white truncate">Install TogetherWatch</p>
                    <p className="text-[11px] text-white/60 line-clamp-1">Faster access &amp; fullscreen watching</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                        onClick={handleClick}
                        className="px-3.5 py-1.5 liquid-btn-accent text-white text-xs font-bold rounded-full transition-all cursor-pointer"
                    >
                        Install
                    </button>
                    <button
                        onClick={handleDismiss}
                        className="w-8 h-8 liquid-glass-pill rounded-full flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
                        title="Dismiss"
                        aria-label="Dismiss app install prompt"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            </aside>
        );
    }

    return null;
}
