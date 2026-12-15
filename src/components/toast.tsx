import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/theme-context';

interface ToastProps {
    message: string;
    visible: boolean;
    onHide?: () => void;
    duration?: number;
    icon?: keyof typeof Ionicons.glyphMap;
}

export function Toast({
    message,
    visible,
    onHide,
    duration = 1800,
    icon = 'checkmark-circle',
}: ToastProps) {
    const { theme } = useTheme();
    const [opacity] = useState(() => new Animated.Value(0));
    const [translateY] = useState(() => new Animated.Value(-30));

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 220,
                    useNativeDriver: true,
                }),
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    speed: 14,
                    bounciness: 6,
                }),
            ]).start();

            const timer = setTimeout(() => {
                Animated.parallel([
                    Animated.timing(opacity, {
                        toValue: 0,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                    Animated.timing(translateY, {
                        toValue: -30,
                        duration: 200,
                        useNativeDriver: true,
                    }),
                ]).start(() => {
                    if (onHide) {
                        onHide();
                    }
                });
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [duration, onHide, opacity, translateY, visible]);

    if (!visible) return null;

    return (
        <Animated.View
            pointerEvents="none"
            style={[styles.wrapper, { opacity, transform: [{ translateY }] }]}
        >
            <View
                style={[
                    styles.toast,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
            >
                <View style={[styles.iconCircle, { backgroundColor: theme.success }]}>
                    <Ionicons name={icon} size={16} color="#fff" />
                </View>
                <Text style={[styles.message, { color: theme.textPrimary }]} numberOfLines={2}>
                    {message}
                </Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        top: 60,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 999,
    },
    toast: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 14,
        borderWidth: 1,
        maxWidth: '88%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 14,
        elevation: 6,
    },
    iconCircle: {
        width: 26,
        height: 26,
        borderRadius: 13,
        justifyContent: 'center',
        alignItems: 'center',
    },
    message: {
        fontSize: 14,
        fontWeight: '600',
        flexShrink: 1,
    },
});