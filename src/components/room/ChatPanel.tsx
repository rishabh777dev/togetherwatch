'use client';

import { ChatMessage, getMessages, sendMessage, subscribeToMessages } from '@/lib/supabase';
import { getOrCreateUserId, getStoredUserName } from '@/lib/session';
import { Send, Smile } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ChatPanelProps {
    roomCode: string;
    isOpen?: boolean;
}

// Generate a unique user ID for this session
function getUserId(): string {
    return getOrCreateUserId();
}

// Get or generate a username for this session
function getUserName(): string {
    if (typeof window === 'undefined') return 'Guest';

    // First check localStorage (where the name prompt saves the name)
    let userName = getStoredUserName();
    if (!userName) {
        // Fallback to generating a random name
        const adjectives = ['Happy', 'Cool', 'Swift', 'Chill', 'Epic', 'Brave'];
        const nouns = ['Viewer', 'Watcher', 'Movie Fan', 'Cinephile', 'Lurker', 'Guest'];
        userName = `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
        localStorage.setItem('tw_user_name', userName);
    }
    return userName;
}

export default function ChatPanel({ roomCode, isOpen = true }: ChatPanelProps) {
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const userId = useRef<string>('');
    const userName = useRef<string>('');

    const quickEmojis = ['😂', '🔥', '😮', '❤️', '👏', '😭'];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Initialize user info and load messages
    useEffect(() => {
        userId.current = getUserId();
        userName.current = getUserName();

        const loadMessages = async () => {
            try {
                const existingMessages = await getMessages(roomCode);
                setMessages(existingMessages);
            } catch (err) {
                console.warn('[Chat] Supabase messages fetch failed. Running in P2P chat mode.', err);
            } finally {
                setIsLoading(false);
            }
        };

        loadMessages();

        // Subscribe to new messages with better error handling
        let subscription: any = null;
        try {
            subscription = subscribeToMessages(roomCode, (newMessage) => {
                setMessages(prev => {
                    // 1. If exact real ID is already present, just update it (avoids duplicate final renders)
                    if (prev.some(m => m.id === newMessage.id)) {
                        return prev.map(m => m.id === newMessage.id ? newMessage : m);
                    }
                    
                    // 2. We use optimistic `temp_` IDs. If the user spammed the same emoji twice, 
                    // we ONLY want to replace the oldest matching temp ID to avoid wiping multiples and duplicating keys!
                    const tempIndex = prev.findIndex(m => 
                        m.id.startsWith('temp_') && 
                        m.content === newMessage.content && 
                        m.user_id === newMessage.user_id
                    );

                    if (tempIndex !== -1) {
                        const nextMsgs = [...prev];
                        nextMsgs[tempIndex] = newMessage;
                        return nextMsgs;
                    }

                    // 3. Otherwise, it's a brand new message from someone else (or a non-optimistic message)
                    return [...prev, newMessage];
                });
            });
        } catch (err) {
            console.warn('[Chat] Supabase subscription failed:', err);
        }

        // Listen for incoming P2P chat messages
        const handleP2PChatMessage = (e: Event) => {
            const customEvent = e as CustomEvent;
            const newMessage = customEvent.detail;
            if (!newMessage || !newMessage.id) return;

            setMessages(prev => {
                // If message is already rendered (e.g. from self or duplicate packet), skip
                if (prev.some(m => m.id === newMessage.id)) {
                    return prev;
                }

                // If this is a matching message from self, replace our optimistic temp ID
                const tempIndex = prev.findIndex(m => 
                    m.id.startsWith('temp_') && 
                    m.content === newMessage.content && 
                    m.user_id === newMessage.user_id
                );

                if (tempIndex !== -1) {
                    const nextMsgs = [...prev];
                    nextMsgs[tempIndex] = newMessage;
                    return nextMsgs;
                }

                return [...prev, newMessage];
            });
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('tw-receive-chat-message', handleP2PChatMessage);
        }

        return () => {
            if (subscription) {
                try {
                    subscription.unsubscribe();
                } catch {
                    // Ignore unsubscribe errors
                }
            }
            if (typeof window !== 'undefined') {
                window.removeEventListener('tw-receive-chat-message', handleP2PChatMessage);
            }
        };
    }, [roomCode]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim() || isSending) return;

        const content = message;
        setMessage(''); // Clear immediately for better UX

        // Optimistic update - add message immediately
        const tempMessage: ChatMessage = {
            id: 'temp_' + Date.now(),
            room_code: roomCode,
            user_id: userId.current,
            user_name: userName.current,
            content,
            message_type: 'message',
            created_at: new Date().toISOString(),
        };
        setMessages(prev => [...prev, tempMessage]);

        setIsSending(true);

        // Emit to P2P loop so peers receive it instantly
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('tw-send-chat-message', {
                detail: {
                    userId: userId.current,
                    userName: userName.current,
                    content,
                    messageType: 'message'
                }
            }));
        }

        try {
            const { error } = await sendMessage({
                roomCode,
                userId: userId.current,
                userName: userName.current,
                content,
                messageType: 'message',
            });

            if (error) {
                if (error.includes('fetch') || error.includes('network')) {
                    console.log('[Chat] Supabase offline, message sent via P2P.');
                } else {
                    console.error('Failed to send message:', error);
                    // Remove optimistic message on hard error
                    setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
                    setMessage(content); // Restore message
                }
            }
        } catch (err) {
            console.warn('[Chat] Supabase send error ignored (P2P active):', err);
        }

        setIsSending(false);
    };

    const handleQuickReaction = async (emoji: string) => {
        // Optimistic update for reactions
        const tempReaction: ChatMessage = {
            id: 'temp_' + Date.now(),
            room_code: roomCode,
            user_id: userId.current,
            user_name: userName.current,
            content: emoji,
            message_type: 'reaction',
            created_at: new Date().toISOString(),
        };
        setMessages(prev => [...prev, tempReaction]);

        // Emit to P2P loop so peers receive it instantly
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('tw-send-chat-message', {
                detail: {
                    userId: userId.current,
                    userName: userName.current,
                    content: emoji,
                    messageType: 'reaction'
                }
            }));
        }

        try {
            const { error } = await sendMessage({
                roomCode,
                userId: userId.current,
                userName: userName.current,
                content: emoji,
                messageType: 'reaction',
            });

            if (error && !(error.includes('fetch') || error.includes('network'))) {
                // Remove optimistic reaction only on hard non-network errors
                setMessages(prev => prev.filter(m => m.id !== tempReaction.id));
            }
        } catch (err) {
            // Ignore offline network errors
        }
    };

    const formatTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (!isOpen) return null;

    return (
        <div className="h-full flex flex-col bg-transparent text-white">
            {/* Header */}
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-sm tracking-wide text-white">Live Room Chat</h3>
                    <p className="text-[11px] text-white/50">
                        {isLoading ? 'Connecting...' : `${messages.length} messages`}
                    </p>
                </div>
            </div>

            {/* Messages */}
            <div data-lenis-prevent className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
                {isLoading ? (
                    <div className="text-center text-white/40 py-8 text-xs font-medium">
                        Loading messages...
                    </div>
                ) : messages.length === 0 ? (
                    <div className="text-center text-white/40 py-8 text-xs font-medium">
                        No messages yet. Say hello to everyone! 👋
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isOwnMessage = msg.user_id === userId.current;

                        return (
                            <div
                                key={msg.id}
                                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                            >
                                {msg.message_type === 'system' ? (
                                    <div className="w-full text-center my-1">
                                        <span className="text-[10px] font-semibold text-white/60 liquid-glass-pill px-3 py-1 rounded-full uppercase tracking-wider">
                                            {msg.content}
                                        </span>
                                    </div>
                                ) : msg.message_type === 'reaction' ? (
                                    <div className={`flex items-center gap-2 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
                                        <div className="w-6 h-6 rounded-full liquid-glass-pill flex items-center justify-center text-[10px] font-bold text-white/80">
                                            {msg.user_name[0]?.toUpperCase()}
                                        </div>
                                        <span className="text-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">{msg.content}</span>
                                    </div>
                                ) : (
                                    <div className={`max-w-[85%] ${isOwnMessage ? 'items-end' : 'items-start'}`}>
                                        <div className={`flex items-end gap-2 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
                                            <div className="w-7 h-7 rounded-full liquid-lens-avatar bg-white/10 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                                                {msg.user_name[0]?.toUpperCase()}
                                            </div>
                                            <div>
                                                <div className={`flex items-center gap-2 mb-1 px-1 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
                                                    <span className="text-[11px] font-bold text-white/80">
                                                        {isOwnMessage ? 'You' : msg.user_name}
                                                    </span>
                                                    <span className="text-[10px] text-white/40">{formatTime(msg.created_at)}</span>
                                                </div>
                                                <div className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium leading-relaxed ${isOwnMessage
                                                    ? 'liquid-btn-accent text-white rounded-2xl rounded-br-sm'
                                                    : 'liquid-glass-card text-white rounded-2xl rounded-bl-sm border-white/15'
                                                    }`}>
                                                    {msg.content}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Quick Reactions */}
            <div className="px-3 py-2 border-t border-white/10 bg-white/[0.02]">
                <div className="flex items-center justify-between gap-1">
                    {quickEmojis.map((emoji) => (
                        <button
                            key={emoji}
                            onClick={() => handleQuickReaction(emoji)}
                            className="p-1.5 liquid-glass-pill rounded-full hover:scale-125 transition-transform text-lg cursor-pointer"
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-white/10 bg-white/[0.02]">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className="w-9 h-9 liquid-glass-pill rounded-full flex items-center justify-center text-white/50 hover:text-white transition-colors shrink-0"
                    >
                        <Smile className="w-4 h-4" />
                    </button>
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Send a message..."
                        disabled={isSending}
                        className="flex-1 px-4 py-2.5 liquid-glass-input rounded-full text-xs sm:text-sm text-white placeholder:text-white/30 outline-none disabled:opacity-50"
                    />
                    <button
                        type="submit"
                        disabled={!message.trim() || isSending}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 ${message.trim() && !isSending
                            ? 'liquid-btn-accent text-white cursor-pointer'
                            : 'liquid-glass-pill text-white/30 opacity-50 cursor-not-allowed'
                            }`}
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </form>
        </div>
    );
}
