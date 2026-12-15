import React, { useState } from 'react';
import {
    Animated,
    Pressable,
    PressableProps,
    StyleProp,
    ViewStyle,
} from 'react-native';

interface PressableScaleProps extends PressableProps {
    children: React.ReactNode;
    scaleTo?: number;
    style?: StyleProp<ViewStyle>;
}

export function PressableScale({
    children,
    scaleTo = 0.96,
    style,
    ...rest
}: PressableScaleProps) {
    const [scale] = useState(() => new Animated.Value(1));

    const onPressIn = () => {
        Animated.spring(scale, {
            toValue: scaleTo,
            useNativeDriver: true,
            speed: 40,
            bounciness: 4,
        }).start();
    };

    const onPressOut = () => {
        Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 40,
            bounciness: 6,
        }).start();
    };

    return (
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut} {...rest}>
            <Animated.View style={[style, { transform: [{ scale }] }]}>
                {children}
            </Animated.View>
        </Pressable>
    );
}