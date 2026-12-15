import React, { memo } from 'react';
import { View, Text, Image, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Book } from '@/types/book';
import { StarRating } from '@/components/star-rating';
import { useTheme } from '@/context/theme-context';
import { AnimatedView } from '@/components/animated-view';
import { PressableScale } from '@/components/pressable-scale';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

interface BookCardProps {
    book: Book;
    onPress: (book: Book) => void;
    isFavorite: boolean;
    onToggleFavorite: (id: string) => void;
    index?: number;
}

export const BookCard = memo(function BookCard({
    book,
    onPress,
    isFavorite,
    onToggleFavorite,
    index = 0,
}: BookCardProps) {
    const { theme } = useTheme();

    return (
        <AnimatedView
            style={styles.cardContainer}
            delay={Math.min(index * 60, 500)}
            offset={24}
        >
            <PressableScale
                style={styles.bookCard}
                onPress={() => onPress(book)}
                scaleTo={0.97}
            >
                <View style={[styles.coverWrapper, { backgroundColor: theme.border }]}>
                    <Image source={{ uri: book.cover }} style={styles.coverImage} resizeMode="cover" />
                    <View style={[styles.genreBadge, { backgroundColor: theme.overlay }]}>
                        <Text style={styles.genreText}>{book.genre}</Text>
                    </View>
                </View>
                <Text style={[styles.bookTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {book.title}
                </Text>
                <Text style={[styles.bookAuthor, { color: theme.textSecondary }]} numberOfLines={1}>
                    {book.author}
                </Text>
                <View style={styles.priceRow}>
                    <Text style={[styles.price, { color: theme.textPrimary }]}>
                        ${book.price.toFixed(2)}
                    </Text>
                    <StarRating rating={book.rating} />
                </View>
            </PressableScale>

            <PressableScale
                style={[styles.favoriteButton, { backgroundColor: theme.surface }]}
                onPress={() => onToggleFavorite(book.id)}
                scaleTo={0.85}
            >
                <Ionicons
                    name={isFavorite ? 'heart' : 'heart-outline'}
                    size={16}
                    color={isFavorite ? theme.accent : theme.textSecondary}
                />
            </PressableScale>
        </AnimatedView>
    );
});

export { CARD_WIDTH };

const styles = StyleSheet.create({
    cardContainer: { width: CARD_WIDTH },
    bookCard: { width: CARD_WIDTH },
    coverWrapper: {
        borderRadius: 14,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    coverImage: { width: '100%', height: CARD_WIDTH * 1.4, borderRadius: 14 },
    genreBadge: {
        position: 'absolute',
        top: 8,
        left: 8,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    genreText: { color: '#fff', fontSize: 10, fontWeight: '600' },
    favoriteButton: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    bookTitle: { fontSize: 14, fontWeight: '700', marginTop: 10 },
    bookAuthor: { fontSize: 12, marginTop: 2 },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 6,
    },
    price: { fontSize: 15, fontWeight: '700' },
});