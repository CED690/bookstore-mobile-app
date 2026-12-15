import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { LightColors, DarkColors, BookStoreTheme } from '@/constants/book-store-theme';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextValue {
    theme: BookStoreTheme;
    mode: ThemeMode;
    isDark: boolean;
    setMode: (mode: ThemeMode) => void;
    toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const systemScheme = useColorScheme();
    const [mode, setMode] = useState<ThemeMode>('system');

    const effectiveMode =
        mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

    const isDark = effectiveMode === 'dark';
    const theme = isDark ? DarkColors : LightColors;

    const toggle = useCallback(() => {
        setMode((prev) => {
            const currentlyDark =
                prev === 'system' ? systemScheme === 'dark' : prev === 'dark';
            return currentlyDark ? 'light' : 'dark';
        });
    }, [systemScheme]);

    const value = useMemo(
        () => ({ theme, mode, isDark, setMode, toggle }),
        [theme, mode, isDark, toggle]
    );

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
    return ctx;
}