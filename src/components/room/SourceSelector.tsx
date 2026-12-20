'use client';

import { videoSources } from '@/lib/videoSources';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface SourceSelectorProps {
    currentSourceId?: string;
    currentSource?: string;
    onSourceChange: (sourceId: string) => void;
    disabled?: boolean;
    filterAnimeOnly?: boolean;
}

export default function SourceSelector({
    currentSourceId,
    currentSource,
    onSourceChange,
    disabled = false,
    filterAnimeOnly = false
}: SourceSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);

    const sourcesToShow = filterAnimeOnly
        ? videoSources.filter(source => source.isAnime || source.features.some(f => f.toLowerCase().includes('anime')))
        : videoSources;

    const activeSourceId = currentSourceId || currentSource || sourcesToShow[0]?.id;
    const activeSource = sourcesToShow.find(source => source.id === activeSourceId) || sourcesToShow[0];

    const handleSelect = (sourceId: string) => {
        onSourceChange(sourceId);
        setIsOpen(false);
    };

    if (!activeSource) return null;

    return (
        <div className="relative">
            <button
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className="liquid-glass-pill flex items-center gap-2 rounded-full px-4 py-2 text-white transition-all disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                title="Switch video source"
            >
                <span className="text-base">{activeSource.icon}</span>
                <span className="text-xs font-bold uppercase tracking-wider">{activeSource.name}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <>
                    <button
                        type="button"
                        aria-label="Close source menu"
                        className="fixed inset-0 z-40 cursor-default"
                        onClick={() => setIsOpen(false)}
                    />

                    <div className="absolute right-0 bottom-full mb-2 lg:bottom-auto lg:top-full lg:mb-0 lg:mt-2 z-50 w-80 overflow-hidden rounded-3xl liquid-glass-popover shadow-2xl">
                        <div data-lenis-prevent className="p-2 max-h-80 overflow-y-auto no-scrollbar">
                            <p className="mb-1.5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/40">
                                Switch Video Source
                            </p>

                            {sourcesToShow.map(source => (
                                <button
                                    key={source.id}
                                    onClick={() => handleSelect(source.id)}
                                    className={`w-full rounded-2xl px-3 py-2.5 text-left transition-all mb-1 cursor-pointer ${
                                        source.id === activeSourceId
                                            ? 'liquid-btn-accent rounded-2xl text-white'
                                            : 'hover:bg-white/10 text-white/85'
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <span className="text-xl shrink-0">{source.icon}</span>
                                        <div className="min-w-0 flex-1">
                                            <div className="mb-0.5 flex items-center gap-2">
                                                <span className="text-xs font-bold uppercase tracking-wide">{source.name}</span>
                                                {source.id === activeSourceId && (
                                                    <span className="rounded-full bg-black/30 px-2 py-0.5 text-[9px] font-black uppercase">
                                                        Active
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mb-1.5 text-[11px] opacity-75">
                                                {source.description}
                                            </p>
                                            <div className="flex flex-wrap gap-1">
                                                {source.features.map(feature => (
                                                    <span
                                                        key={feature}
                                                        className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-medium"
                                                    >
                                                        {feature}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        <div className="border-t border-white/10 bg-black/20 px-4 py-2.5">
                            <p className="text-[11px] text-white/45 font-medium">
                                Different sources may offer different languages and quality.
                            </p>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
