import React from 'react';
import { Text, ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '@/context/theme-context';
import { PressableScale } from '@/components/pressable-scale';

interface CategoryChipsProps {
    categories: string[];
    selected: string;
    onSelect: (category: string) => void;
}

export function CategoryChips({ categories, selected, onSelect }: CategoryChipsProps) {
    const { theme } = useTheme();

    return (
        <View style={styles.wrapper}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesContainer}
            >
                {categories.map((cat) => {
                    const isActive = selected === cat;
                    return (
                        <PressableScale
                            key={cat}
                            scaleTo={0.92}
                            onPress={() => onSelect(cat)}
                            style={[
                                styles.categoryChip,
                                {
                                    backgroundColor: isActive ? theme.primary : theme.surface,
                                    borderColor: isActive ? theme.primary : theme.border,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.categoryText,
                                    { color: isActive ? theme.background : theme.textSecondary },
                                ]}
                            >
                                {cat}
                            </Text>
                        </PressableScale>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: { height: 44, marginBottom: 8 },
    categoriesContainer: {
        paddingHorizontal: 20,
        alignItems: 'center',
        gap: 8,
    },
    categoryChip: {
        height: 36,
        paddingHorizontal: 16,
        borderRadius: 18,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    categoryText: {
        fontSize: 13,
        fontWeight: '600',
        lineHeight: 16,
    },
});