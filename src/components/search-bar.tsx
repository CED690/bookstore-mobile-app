import React, { useRef, useState } from 'react';
import { TextInput, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/theme-context';

interface SearchBarProps {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
}

export function SearchBar({ value, onChangeText, placeholder = 'Search...' }: SearchBarProps) {
    const { theme } = useTheme();
    const [focused, setFocused] = useState(false);
    const scale = useRef(new Animated.Value(1)).current;

    const onFocus = () => {
        setFocused(true);
        Animated.spring(scale, {
            toValue: 1.02,
            useNativeDriver: true,
            speed: 40,
        }).start();
    };

    const onBlur = () => {
        setFocused(false);
        Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 40,
        }).start();
    };

    return (
        <Animated.View
            style={[
                styles.searchContainer,
                {
                    backgroundColor: theme.surface,
                    borderColor: focused ? theme.primary : theme.border,
                    transform: [{ scale }],
                },
            ]}
        >
            <Ionicons
                name="search-outline"
                size={20}
                color={theme.placeholder}
                style={styles.searchIcon}
            />
            <TextInput
                style={[styles.searchInput, { color: theme.textPrimary }]}
                placeholder={placeholder}
                placeholderTextColor={theme.placeholder}
                value={value}
                onChangeText={onChangeText}
                onFocus={onFocus}
                onBlur={onBlur}
            />
            {value.length > 0 && (
                <TouchableOpacity onPress={() => onChangeText('')}>
                    <Ionicons name="close-circle" size={18} color={theme.placeholder} />
                </TouchableOpacity>
            )}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        marginTop: 12,
        borderRadius: 14,
        paddingHorizontal: 14,
        height: 48,
        borderWidth: 1,
    },
    searchIcon: { marginRight: 10 },
    searchInput: { flex: 1, fontSize: 15 },
});