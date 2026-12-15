import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@/context/theme-context';
import { AuthProvider } from '@/context/auth-context';
import SignInScreen from '@/app/sign-in';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
    isSupabaseConfigured: true,
    supabase: {
        auth: {
            getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
            onAuthStateChange: jest.fn(() => ({
                data: { subscription: { unsubscribe: jest.fn() } },
            })),
            signInWithPassword: jest.fn(),
            signUp: jest.fn(),
            signOut: jest.fn().mockResolvedValue({ error: null }),
        },
    },
}));

async function renderSignIn() {
    await render(
        <ThemeProvider>
            <AuthProvider>
                <SignInScreen />
            </AuthProvider>
        </ThemeProvider>
    );
    await screen.findByPlaceholderText('reader@example.com');
}

describe('Authentication integration with SignInScreen & AuthProvider', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('validates invalid email before calling Supabase', async () => {
        await renderSignIn();

        await fireEvent.changeText(screen.getByPlaceholderText('reader@example.com'), 'invalid');
        await fireEvent.changeText(
            screen.getByPlaceholderText('At least 6 characters'),
            '123456'
        );
        await fireEvent.press(screen.getByText('Sign In'));

        await waitFor(() => {
            expect(screen.getByText('Please enter a valid email address.')).toBeTruthy();
        });
        expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();
    });

    it('calls signInWithPassword and displays error on invalid credentials', async () => {
        (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValueOnce({
            error: { message: 'Invalid login credentials' },
        });

        await renderSignIn();

        await fireEvent.changeText(
            screen.getByPlaceholderText('reader@example.com'),
            'reader@example.com'
        );
        await fireEvent.changeText(
            screen.getByPlaceholderText('At least 6 characters'),
            'wrongpass'
        );
        await fireEvent.press(screen.getByText('Sign In'));

        await waitFor(() => {
            expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
                email: 'reader@example.com',
                password: 'wrongpass',
            });
            expect(screen.getByText('Invalid login credentials')).toBeTruthy();
        });
    });

    it('switches to signUp mode and handles email confirmation response', async () => {
        (supabase.auth.signUp as jest.Mock).mockResolvedValueOnce({
            data: { session: null },
            error: null,
        });

        await renderSignIn();

        await fireEvent.press(screen.getByText('Sign Up'));
        await fireEvent.changeText(
            screen.getByPlaceholderText('reader@example.com'),
            'newuser@example.com'
        );
        await fireEvent.changeText(
            screen.getByPlaceholderText('At least 6 characters'),
            'password123'
        );
        await fireEvent.press(screen.getByText('Sign Up'));

        await waitFor(() => {
            expect(supabase.auth.signUp).toHaveBeenCalledWith({
                email: 'newuser@example.com',
                password: 'password123',
            });
            expect(
                screen.getByText('Check your email to confirm your account, then sign in.')
            ).toBeTruthy();
        });
    });
});
