import { PressableScale } from '@/components/pressable-scale';
import { ThemeToggle } from '@/components/theme-toggle';
import { useTheme } from '@/context/theme-context';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface HeaderProps {
    greeting: string;
    title: string;
    cartCount: number;
    onCartPress?: () => void;
    onOrdersPress?: () => void;
    onSignOutPress?: () => void;
}

export function Header({
    greeting,
    title,
    cartCount,
    onCartPress,
    onOrdersPress,
    onSignOutPress,
}: HeaderProps) {
    const { theme } = useTheme();
    const [opacity] = useState(() => new Animated.Value(0));
    const [translateY] = useState(() => new Animated.Value(-10));

    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
            }),
        ]).start();
    }, [opacity, translateY]);

    return (
        <Animated.View
            style={[styles.header, { opacity, transform: [{ translateY }] }]}
        >
            <View style={{ flex: 1 }}>
                <Text style={[styles.greeting, { color: theme.textSecondary }]}>{greeting}</Text>
                <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{title}</Text>
            </View>

            <View style={styles.actions}>
                <ThemeToggle />

                {onOrdersPress && (
                    <PressableScale
                        style={[
                            styles.cartButton,
                            { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}
                        onPress={onOrdersPress}
                        scaleTo={0.9}
                    >
                        <Ionicons name="receipt-outline" size={20} color={theme.textPrimary} />
                    </PressableScale>
                )}

                {onSignOutPress && (
                    <PressableScale
                        style={[
                            styles.cartButton,
                            { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}
                        onPress={onSignOutPress}
                        scaleTo={0.9}
                    >
                        <Ionicons name="log-out-outline" size={20} color={theme.textPrimary} />
                    </PressableScale>
                )}

                <PressableScale
                    style={[
                        styles.cartButton,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                    onPress={onCartPress}
                    scaleTo={0.9}
                >
                    <Ionicons name="cart-outline" size={22} color={theme.textPrimary} />
                    {cartCount > 0 && (
                        <View style={[styles.cartBadge, { backgroundColor: theme.accent }]}>
                            <Text style={styles.cartBadgeText}>{cartCount}</Text>
                        </View>
                    )}
                </PressableScale>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 8,
        gap: 10,
    },
    greeting: { fontSize: 13, marginBottom: 2 },
    headerTitle: { fontSize: 22, fontWeight: '700' },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    cartButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    cartBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        borderRadius: 8,
        minWidth: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 3,
    },
    cartBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});