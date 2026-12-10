export function RouteLoadingSkeleton({ variant = 'browse' }: { variant?: 'home' | 'browse' | 'details' | 'watch' }) {
    if (variant === 'watch') {
        return (
            <main className="min-h-screen bg-[#0b0b0b] pt-20 px-4 sm:px-6 lg:px-8 max-w-[1700px] mx-auto">
                <div className="w-full aspect-video rounded-2xl sm:rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse" />
                <div className="mt-6 h-24 rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse" />
            </main>
        );
    }

    if (variant === 'details') {
        return (
            <main className="min-h-screen bg-[#070709] pt-24 pb-16 px-4 sm:px-8 max-w-6xl mx-auto">
                <div className="h-[55vh] rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse mb-8" />
                <div className="h-8 w-64 rounded-full bg-white/[0.06] animate-pulse mb-4" />
                <div className="h-4 w-full max-w-xl rounded-full bg-white/[0.04] animate-pulse" />
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-bg-primary pt-24 pb-16 px-4 sm:px-6 lg:px-12 max-w-[1800px] mx-auto">
            {variant === 'home' && (
                <div className="h-[60vh] rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse mb-10" />
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {Array.from({ length: 12 }).map((_, i) => (
                    <div
                        key={i}
                        className="aspect-[2/3] rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse"
                    />
                ))}
            </div>
        </main>
    );
}
