'use client';

import Navbar from '@/components/Navbar';
import { getRoomByCode } from '@/lib/supabase';
import { ArrowRight, Loader2, Users, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function JoinRoomPage() {
    const router = useRouter();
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
            const { room, error: roomError } = await getRoomByCode(code);

            if (roomError || !room) {
                setError('Room not found. Check the code and try again.');
                setIsLoading(false);
                return;
            }

            router.push(`/room/${room.code}`);
        } catch (err) {
            console.error('Error looking up room:', err);
            setError('Something went wrong. Please try again.');
            setIsLoading(false);
        }
    };

    const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        // Auto-uppercase and remove special characters
        const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        setRoomCode(value);
        setError('');
    };

    return (
        <main className="min-h-screen bg-[#070709] text-white relative overflow-hidden">
            <Navbar />

            {/* Ambient liquid blobs */}
            <div className="absolute top-[20%] left-[10%] w-[500px] h-[500px] rounded-full bg-accent/20 filter blur-[130px] pointer-events-none" />
            <div className="absolute bottom-[20%] right-[10%] w-[500px] h-[500px] rounded-full bg-cyan-500/15 filter blur-[130px] pointer-events-none" />

            <div className="pt-24 pb-12 min-h-screen flex items-center justify-center relative z-10">
                <div className="w-full max-w-md px-4">
                    <div className="liquid-glass-panel rounded-[2rem] p-8 sm:p-10 text-center shadow-2xl">
                        {/* Header */}
                        <div className="w-16 h-16 mx-auto mb-5 rounded-full liquid-glass-pill flex items-center justify-center border-accent/30 text-accent shadow-[0_0_20px_rgba(229,9,20,0.3)]">
                            <Users className="w-8 h-8" />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black mb-2 text-white">Join Watch Party</h1>
                        <p className="text-white/60 text-xs sm:text-sm font-medium mb-6 leading-relaxed">
                            Enter the room code shared by your friend to join their synchronized watch party.
                        </p>

                        {/* Join Form */}
                        <form onSubmit={handleJoin} className="space-y-4">
                            <div>
                                <input
                                    type="text"
                                    value={roomCode}
                                    onChange={handleCodeChange}
                                    placeholder="ENTER CODE (E.G. ABC123)"
                                    maxLength={10}
                                    className={`liquid-glass-pill w-full text-center text-xl sm:text-2xl tracking-[0.25em] font-mono font-black uppercase px-4 py-4 rounded-2xl text-white placeholder:text-white/20 outline-none focus:border-accent transition-all ${
                                        error ? 'border-red-500/60' : ''
                                    }`}
                                    autoFocus
                                />
                            </div>

                            {/* Error Message */}
                            {error && (
                                <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 px-4 py-3 rounded-xl border border-red-500/20 font-semibold text-left">
                                    <XCircle className="w-4 h-4 flex-shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isLoading || !roomCode}
                                className="w-full py-4 liquid-btn-accent text-white font-black text-sm uppercase tracking-wider rounded-full shadow-xl flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span>Connecting...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Join Room</span>
                                        <ArrowRight className="w-5 h-5" />
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-7">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-white/10" />
                            </div>
                            <div className="relative flex justify-center text-xs">
                                <span className="px-3 liquid-glass-pill rounded-full text-white/40 uppercase tracking-widest text-[10px] font-bold">or</span>
                            </div>
                        </div>

                        {/* Create Room CTA */}
                        <div className="text-center">
                            <p className="text-white/50 text-xs font-semibold mb-3">
                                Want to host your own watch party?
                            </p>
                            <button
                                onClick={() => router.push('/room/create')}
                                className="liquid-glass-pill px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-white hover:text-accent transition-colors"
                            >
                                Create Watch Room
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
