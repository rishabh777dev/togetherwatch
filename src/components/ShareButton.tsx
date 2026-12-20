'use client';

import { Check, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ShareButtonProps {
    title: string;
    text?: string;
    sharePath?: string;
    variant?: 'hero' | 'compact';
    className?: string;
}

async function copyTextToClipboard(value: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(value);
            return true;
        } catch {
            // Fall through to execCommand fallback
        }
    }

    if (typeof document === 'undefined') return false;

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
        copied = document.execCommand('copy');
    } catch {
        copied = false;
    } finally {
        document.body.removeChild(textarea);
    }

    return copied;
}

export default function ShareButton({
    title,
    text,
    sharePath,
    variant = 'compact',
    className = '',
}: ShareButtonProps) {
    const [copied, setCopied] = useState(false);
    const resetTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (resetTimerRef.current !== null) {
                window.clearTimeout(resetTimerRef.current);
            }
        };
    }, []);

    const showCopiedState = () => {
        setCopied(true);
        if (resetTimerRef.current !== null) {
            window.clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = window.setTimeout(() => {
            setCopied(false);
            resetTimerRef.current = null;
        }, 2200);
    };

    const handleShare = async () => {
        if (typeof window === 'undefined') return;

        const shareUrl = sharePath
            ? new URL(sharePath, window.location.origin).toString()
            : window.location.href;
        const shareTitle = `${title} — TogetherWatch`;
        const shareText = text || `Watch ${title} on TogetherWatch`;
        const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

        if (isCoarsePointer && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                await navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            } catch (err: unknown) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return;
                }
            }
        }

        const didCopy = await copyTextToClipboard(shareUrl);
        if (didCopy) {
            showCopiedState();
        }
    };

    const baseClasses =
        variant === 'hero'
            ? 'liquid-glass-pill flex items-center justify-center gap-2 text-white px-4 sm:px-5 py-3 rounded-full font-bold text-sm cursor-pointer whitespace-nowrap'
            : 'liquid-glass-pill rounded-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:text-white cursor-pointer whitespace-nowrap';

    const iconSize = variant === 'hero' ? 'w-4 h-4' : 'w-3.5 h-3.5';

    return (
        <button
            type="button"
            onClick={handleShare}
            aria-label={copied ? 'Link copied' : `Share ${title}`}
            title="Share link with friends"
            className={`${baseClasses} ${copied ? 'border-emerald-400/50 text-emerald-300' : ''} ${className}`.trim()}
        >
            {copied ? (
                <>
                    <Check className={`${iconSize} text-emerald-400`} />
                    <span>Copied!</span>
                </>
            ) : (
                <>
                    <Share2 className={`${iconSize} text-cyan-300`} />
                    <span>Share</span>
                </>
            )}
        </button>
    );
}
