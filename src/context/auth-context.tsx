import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface AuthContextValue {
    session: Session | null;
    user: User | null;
    isLoading: boolean;
    signIn: (email: string, password: string) => Promise<{ error: string | null }>;
    signUp: (email: string, password: string) => Promise<{
        error: string | null;
        needsEmailConfirmation: boolean;
    }>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [isLoading, setIsLoading] = useState(isSupabaseConfigured);

    useEffect(() => {
        if (!isSupabaseConfigured) {
            return;
        }

        let mounted = true;

        supabase.auth
            .getSession()
            .then(({ data }) => {
                if (mounted) {
                    setSession(data.session ?? null);
                    setIsLoading(false);
                }
            })
            .catch(() => {
                if (mounted) setIsLoading(false);
            });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
            setSession(nextSession ?? null);
            setIsLoading(false);
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    const signIn = async (email: string, password: string) => {
        if (!isSupabaseConfigured) {
            return { error: 'Supabase is not configured. Add your keys to .env first.' };
        }
        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
        });
        return { error: error ? error.message : null };
    };

    const signUp = async (email: string, password: string) => {
        if (!isSupabaseConfigured) {
            return {
                error: 'Supabase is not configured. Add your keys to .env first.',
                needsEmailConfirmation: false,
            };
        }
        const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
        });
        return {
            error: error ? error.message : null,
            needsEmailConfirmation: Boolean(!error && !data.session),
        };
    };

    const signOut = async () => {
        if (!isSupabaseConfigured) return;
        await supabase.auth.signOut();
    };

    return (
        <AuthContext.Provider
            value={{
                session,
                user: session?.user ?? null,
                isLoading,
                signIn,
                signUp,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
