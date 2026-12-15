import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/theme-context';
import { useAuth } from '@/context/auth-context';
import { isSupabaseConfigured } from '@/lib/supabase';
import { ThemeToggle } from '@/components/theme-toggle';

export default function SignInScreen() {
    const { theme } = useTheme();
    const { signIn, signUp } = useAuth();

    const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);

    const handleSubmit = async () => {
        setErrorMessage(null);
        setInfoMessage(null);

        if (!email.trim() || !email.includes('@')) {
            setErrorMessage('Please enter a valid email address.');
            return;
        }
        if (password.length < 6) {
            setErrorMessage('Password must be at least 6 characters.');
            return;
        }

        setSubmitting(true);
        if (mode === 'signIn') {
            const { error } = await signIn(email, password);
            if (error) setErrorMessage(error);
        } else {
            const { error, needsEmailConfirmation } = await signUp(email, password);
            if (error) {
                setErrorMessage(error);
            } else if (needsEmailConfirmation) {
                setInfoMessage('Check your email to confirm your account, then sign in.');
                setMode('signIn');
            }
        }
        setSubmitting(false);
    };

    const toggleMode = () => {
        setMode((prev) => (prev === 'signIn' ? 'signUp' : 'signIn'));
        setErrorMessage(null);
        setInfoMessage(null);
    };

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.container}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.topRow}>
                        <View />
                        <ThemeToggle />
                    </View>

                    <View style={styles.hero}>
                        <View style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                            <Ionicons name="book" size={32} color={theme.background} />
                        </View>
                        <Text style={[styles.title, { color: theme.textPrimary }]}>
                            {mode === 'signIn' ? 'Welcome back' : 'Create an account'}
                        </Text>
                        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                            {mode === 'signIn'
                                ? 'Sign in to access your bookstore, favorites, and orders.'
                                : 'Sign up to save your favorite books and track your orders.'}
                        </Text>
                    </View>

                    {!isSupabaseConfigured && (
                        <View
                            style={[
                                styles.banner,
                                { backgroundColor: theme.surface, borderColor: theme.accent },
                            ]}
                        >
                            <Ionicons name="warning-outline" size={18} color={theme.accent} />
                            <Text style={[styles.bannerText, { color: theme.textBody }]}>
                                Supabase keys are not set yet. Copy .env.example to .env and add your
                                project URL and publishable key.
                            </Text>
                        </View>
                    )}

                    {errorMessage && (
                        <View
                            style={[
                                styles.banner,
                                { backgroundColor: theme.surface, borderColor: theme.accent },
                            ]}
                        >
                            <Ionicons name="alert-circle-outline" size={18} color={theme.accent} />
                            <Text style={[styles.bannerText, { color: theme.accent }]}>
                                {errorMessage}
                            </Text>
                        </View>
                    )}

                    {infoMessage && (
                        <View
                            style={[
                                styles.banner,
                                { backgroundColor: theme.surface, borderColor: theme.success },
                            ]}
                        >
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={18}
                                color={theme.success}
                            />
                            <Text style={[styles.bannerText, { color: theme.success }]}>
                                {infoMessage}
                            </Text>
                        </View>
                    )}

                    <View style={styles.form}>
                        <View style={styles.field}>
                            <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: theme.surface,
                                        borderColor: theme.border,
                                        color: theme.textPrimary,
                                    },
                                ]}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="reader@example.com"
                                placeholderTextColor={theme.placeholder}
                                autoCapitalize="none"
                                keyboardType="email-address"
                                autoComplete="email"
                            />
                        </View>

                        <View style={styles.field}>
                            <Text style={[styles.label, { color: theme.textSecondary }]}>
                                Password
                            </Text>
                            <View
                                style={[
                                    styles.passwordRow,
                                    {
                                        backgroundColor: theme.surface,
                                        borderColor: theme.border,
                                    },
                                ]}
                            >
                                <TextInput
                                    style={[styles.passwordInput, { color: theme.textPrimary }]}
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="At least 6 characters"
                                    placeholderTextColor={theme.placeholder}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    autoComplete="password"
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPassword((prev) => !prev)}
                                    style={styles.eyeButton}
                                >
                                    <Ionicons
                                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                        size={20}
                                        color={theme.textSecondary}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={[
                                styles.submitButton,
                                { backgroundColor: theme.primary, opacity: submitting ? 0.7 : 1 },
                            ]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator color={theme.background} />
                            ) : (
                                <Text style={[styles.submitText, { color: theme.background }]}>
                                    {mode === 'signIn' ? 'Sign In' : 'Sign Up'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity onPress={toggleMode} style={styles.switchRow}>
                        <Text style={[styles.switchText, { color: theme.textSecondary }]}>
                            {mode === 'signIn'
                                ? "Don't have an account? "
                                : 'Already have an account? '}
                        </Text>
                        <Text style={[styles.switchAction, { color: theme.primary }]}>
                            {mode === 'signIn' ? 'Sign Up' : 'Sign In'}
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    flex: { flex: 1 },
    container: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingBottom: 32,
        justifyContent: 'center',
    },
    topRow: {
        position: 'absolute',
        top: 16,
        left: 24,
        right: 24,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    hero: { alignItems: 'center', marginBottom: 28 },
    logoCircle: {
        width: 68,
        height: 68,
        borderRadius: 34,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: { fontSize: 26, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
    subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 300 },
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        marginBottom: 16,
    },
    bannerText: { fontSize: 13, flex: 1, lineHeight: 18 },
    form: { gap: 16 },
    field: { gap: 6 },
    label: { fontSize: 13, fontWeight: '600' },
    input: {
        height: 50,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 14,
        fontSize: 15,
    },
    passwordRow: {
        height: 50,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 14,
        paddingRight: 8,
    },
    passwordInput: { flex: 1, fontSize: 15 },
    eyeButton: { padding: 8 },
    submitButton: {
        height: 52,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    submitText: { fontSize: 16, fontWeight: '700' },
    switchRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 24,
    },
    switchText: { fontSize: 14 },
    switchAction: { fontSize: 14, fontWeight: '700' },
});
