import React, { useEffect, useState } from 'react';
import { Animated, ViewStyle, StyleProp } from 'react-native';

interface AnimatedViewProps {
    children: React.ReactNode;
    delay?: number;
    duration?: number;
    offset?: number;
    style?: StyleProp<ViewStyle>;
}

export function AnimatedView({
    children,
    delay = 0,
    duration = 400,
    offset = 16,
    style,
}: AnimatedViewProps) {
    const [opacity] = useState(() => new Animated.Value(0));
    const [translateY] = useState(() => new Animated.Value(offset));

    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration,
                delay,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration,
                delay,
                useNativeDriver: true,
            }),
        ]).start();
    }, [delay, duration, opacity, translateY]);

    return (
        <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
            {children}
        </Animated.View>
    );
}