import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ThemeProvider, useTheme } from '@/context/theme-context';
import { AuthProvider, useAuth } from '@/context/auth-context';

function RootNavigator() {
    const { session, isLoading } = useAuth();
    const { theme } = useTheme();

    if (isLoading) {
        return (
            <View
                style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: theme.background,
                }}
            >
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={Boolean(session)}>
                <Stack.Screen name="index" />
                <Stack.Screen name="orders" />
            </Stack.Protected>
            <Stack.Protected guard={!session}>
                <Stack.Screen name="sign-in" />
            </Stack.Protected>
        </Stack>
    );
}

export default function RootLayout() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <RootNavigator />
                <StatusBar style="auto" />
            </AuthProvider>
        </ThemeProvider>
    );
}
