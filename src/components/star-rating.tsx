import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/theme-context';

interface StarRatingProps {
    rating: number;
    size?: number;
}

export function StarRating({ rating, size = 12 }: StarRatingProps) {
    const { theme } = useTheme();
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;

    return (
        <View style={styles.starRow}>
            {[...Array(5)].map((_, i) => (
                <Ionicons
                    key={i}
                    name={
                        i < fullStars
                            ? 'star'
                            : i === fullStars && hasHalf
                                ? 'star-half'
                                : 'star-outline'
                    }
                    size={size}
                    color={theme.star}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    starRow: { flexDirection: 'row', gap: 1 },
});