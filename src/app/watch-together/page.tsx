'use client';

import Navbar from '@/components/Navbar';
import { getRoomByCode } from '@/lib/supabase';
import { ArrowRight, Loader2, Plus, Users, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function WatchTogetherPage() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
    const [roomCode, setRoomCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const code = roomCode.trim().toUpperCase();

        if (!code) {
            setError('Please enter a room code');
            return;
        }

        if (code.length < 4) {
            setError('Room code must be at least 4 characters');
            return;
        }

        setIsLoading(true);

        try {
            // Look up room in Supabase
            const { room, error: roomError } = await getRoomByCode(code);

            if (roomError || !room) {
                console.log('[WatchTogether] Database lookup skipped/failed. Proceeding in P2P mode to room:', code);
                router.push(`/room/${code}`);
                return;
            }

            // Room found! Navigate to it
            router.push(`/room/${room.code}`);
        } catch (err) {
            console.warn('[WatchTogether] Supabase lookup error, fallback redirect to room directly:', err);
            router.push(`/room/${code}`);
        }
    };

    const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        setRoomCode(value);
        setError('');
    };

    return (
        <main className="min-h-screen bg-[#070709] relative overflow-hidden">
            <Navbar />

            {/* Ambient liquid refraction glows */}
            <div className="absolute top-1/4 left-1/4 w-[480px] h-[360px] bg-accent/15 rounded-full blur-[140px] pointer-events-none -z-10" />
            <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[300px] bg-cyan-500/10 rounded-full blur-[130px] pointer-events-none -z-10" />

            <div className="pt-24 pb-12 min-h-screen flex items-center justify-center relative z-10">
                <div className="w-full max-w-lg px-4">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 mx-auto mb-4 liquid-lens-avatar liquid-btn-accent flex items-center justify-center">
                            <Users className="w-9 h-9 text-white" />
                        </div>
                        <h1 className="text-3xl font-black mb-2 text-white tracking-tight">Watch Together</h1>
                        <p className="text-text-secondary text-sm font-medium">
                            Create a room to host or join an existing watch party
                        </p>
                    </div>

                    {/* Tab Selector */}
                    <div className="flex liquid-glass-track rounded-full p-1 mb-6 gap-1">
                        <button
                            onClick={() => setActiveTab('create')}
                            className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === 'create'
                                ? 'liquid-btn-accent text-white'
                                : 'text-white/60 hover:text-white'
                                }`}
                        >
                            <Plus className="w-4 h-4" />
                            Create Room
                        </button>
                        <button
                            onClick={() => setActiveTab('join')}
                            className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === 'join'
                                ? 'liquid-btn-accent text-white'
                                : 'text-white/60 hover:text-white'
                                }`}
                        >
                            <Users className="w-4 h-4" />
                            Join Room
                        </button>
                    </div>

                    {/* Content */}
                    <div className="liquid-glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl">
                        {activeTab === 'create' ? (
                            /* Create Room Tab */
                            <div className="text-center">
                                <div className="w-16 h-16 mx-auto mb-4 liquid-lens-avatar flex items-center justify-center">
                                    <Plus className="w-7 h-7 text-accent" />
                                </div>
                                <h2 className="text-xl font-black mb-2 text-white">Host a Watch Party</h2>
                                <p className="text-white/60 text-sm mb-6 font-medium">
                                    Pick a movie or show, invite friends, and enjoy together in perfect sync.
                                </p>
                                <Link
                                    href="/room/create"
                                    className="liquid-btn-accent rounded-full w-full py-3.5 text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <span>Create New Room</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>

                                <div className="mt-6 pt-6 border-t border-white/10">
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">How it works:</h3>
                                    <div className="flex items-start gap-3 text-left">
                                        <div className="w-6 h-6 rounded-full liquid-glass-pill flex items-center justify-center flex-shrink-0 text-xs font-black text-accent">1</div>
                                        <p className="text-sm text-white/70">Choose a movie or show</p>
                                    </div>
                                    <div className="flex items-start gap-3 text-left mt-2.5">
                                        <div className="w-6 h-6 rounded-full liquid-glass-pill flex items-center justify-center flex-shrink-0 text-xs font-black text-accent">2</div>
                                        <p className="text-sm text-white/70">Share the room code with friends</p>
                                    </div>
                                    <div className="flex items-start gap-3 text-left mt-2.5">
                                        <div className="w-6 h-6 rounded-full liquid-glass-pill flex items-center justify-center flex-shrink-0 text-xs font-black text-accent">3</div>
                                        <p className="text-sm text-white/70">Watch in sync and chat together!</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Join Room Tab */
                            <form onSubmit={handleJoin} className="space-y-4">
                                <div className="text-center mb-4">
                                    <h2 className="text-xl font-black mb-2 text-white">Join a Watch Party</h2>
                                    <p className="text-white/60 text-sm font-medium">
                                        Enter the room code shared by the host
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-white/60 mb-2">Room Code</label>
                                    <input
                                        type="text"
                                        value={roomCode}
                                        onChange={handleCodeChange}
                                        placeholder="e.g., ABC123"
                                        maxLength={10}
                                        className={`liquid-glass-input w-full text-center text-2xl tracking-[0.2em] font-mono font-black uppercase px-4 py-3.5 rounded-2xl text-white placeholder:text-white/25 outline-none ${error ? 'border-red-500/60' : ''
                                            }`}
                                        autoFocus={activeTab === 'join'}
                                    />
                                </div>

                                {error && (
                                    <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 px-4 py-3 rounded-2xl font-semibold">
                                        <XCircle className="w-4 h-4 flex-shrink-0" />
                                        <span>{error}</span>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading || !roomCode}
                                    className="liquid-btn-accent rounded-full w-full py-3.5 text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Joining...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Join Room</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}
