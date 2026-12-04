'use client';

import 'lenis/dist/lenis.css';

import { type ReactNode, useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { ReactLenis, useLenis } from 'lenis/react';
import type { LenisOptions } from 'lenis';

function isTheaterRoomRoute(pathname: string | null): boolean {
    if (!pathname) return false;
    return (
        pathname.startsWith('/room/') &&
        !pathname.startsWith('/room/create') &&
        !pathname.startsWith('/room/join')
    );
}

function LenisRouteSync() {
    const pathname = usePathname();
    const lenis = useLenis();

    useEffect(() => {
        if (!lenis) return;

        if (isTheaterRoomRoute(pathname)) {
            lenis.stop();
            return;
        }

        lenis.start();
        lenis.scrollTo(0, { immediate: true, force: true });
        lenis.resize();
    }, [pathname, lenis]);

    return null;
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
    const options = useMemo<LenisOptions>(
        () => ({
            lerp: 0.1,
            smoothWheel: true,
            syncTouch: false,
            wheelMultiplier: 1,
            autoRaf: true,
            autoToggle: true,
            allowNestedScroll: true,
            stopInertiaOnNavigate: true,
            respectReducedMotion: true,
            anchors: true,
        }),
        []
    );

    return (
        <ReactLenis root options={options}>
            <LenisRouteSync />
            {children}
        </ReactLenis>
    );
}
