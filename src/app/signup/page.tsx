'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

export default function SignupPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const router = useRouter();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        
        const { data, error } = await supabase.auth.signUp({ email, password });
        
        if (error) {
            setError(error.message);
        } else {
            setSuccess(true);
            
            // If session is null, it means Email Confirmation is enabled in Supabase!
            if (data.user && !data.session) {
                setEmailSent(true);
            } else {
                // Email confirmation is disabled, logged in automatically
                setTimeout(() => {
                    router.push('/');
                    router.refresh();
                }, 2000);
            }
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-[#070709] flex items-center justify-center p-4 relative overflow-hidden">
            {/* Ambient liquid refraction glows */}
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[350px] bg-accent/20 rounded-full blur-[140px] pointer-events-none -z-10" />
            <div className="absolute bottom-1/4 left-1/3 w-[300px] h-[250px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />

            <div className="w-full max-w-md liquid-glass-panel rounded-3xl p-8 sm:p-10 shadow-2xl relative z-10">
                <div className="text-center mb-8">
                    <Link href="/" className="inline-flex items-center gap-3 group">
                        <div className="liquid-lens-avatar w-12 h-12 group-hover:scale-105 transition-transform duration-300 p-2 flex items-center justify-center">
                            <Image
                                src="/logo.webp"
                                alt="TogetherWatch Logo"
                                width={32}
                                height={32}
                                className="object-contain"
                                priority
                            />
                        </div>
                        <span className="font-black text-2xl text-white tracking-tight">
                            Together<span className="text-accent">Watch</span>
                        </span>
                    </Link>
                    <h2 className="text-xl font-bold text-white mt-4">Create an account</h2>
                    <p className="text-xs text-white/50 mt-1">Join the ultimate liquid glass streaming experience</p>
                </div>

                {success ? (
                    emailSent ? (
                        <div className="liquid-glass-panel border-cyan-500/30 text-cyan-300 p-6 rounded-2xl text-sm text-center">
                            <p className="font-black text-lg mb-2 text-white">Check your email!</p>
                            <p>We sent a confirmation link to <strong className="text-cyan-400">{email}</strong>.</p>
                            <p className="mt-2 opacity-80 text-xs">You must click the link before you can log in.</p>
                        </div>
                    ) : (
                        <div className="liquid-glass-panel border-emerald-500/30 text-emerald-400 p-6 rounded-2xl text-sm text-center">
                            <p className="font-black text-lg mb-2 text-white">Account created!</p>
                            <p>Logging you in automatically...</p>
                        </div>
                    )
                ) : (
                    <form onSubmit={handleSignup} className="space-y-4">
                        {error && (
                            <div className="liquid-glass-pill text-red-400 p-3 text-xs text-center font-bold">
                                {error}
                            </div>
                        )}
                        
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-white/60 mb-1.5">Email</label>
                            <input 
                                type="email" 
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full liquid-glass-pill px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-accent transition-all font-medium"
                                placeholder="you@email.com"
                            />
                        </div>
                        
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-white/60 mb-1.5">Password</label>
                            <input 
                                type="password" 
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full liquid-glass-pill px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-accent transition-all font-medium"
                                placeholder="At least 6 characters"
                            />
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading || password.length < 6}
                            className="w-full liquid-btn-accent text-white font-black text-sm uppercase tracking-wider rounded-full px-4 py-3.5 mt-4 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(229,9,20,0.5)] cursor-pointer"
                        >
                            {loading ? 'Creating account...' : 'Create Account'}
                        </button>
                    </form>
                )}

                <p className="text-center text-white/40 text-xs sm:text-sm mt-6 font-medium">
                    Already have an account?{' '}
                    <Link href="/login" className="text-accent font-bold hover:underline hover:text-accent-light transition-colors">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}
