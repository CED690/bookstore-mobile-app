import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Dimensions,
    Animated,
    TextInput,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Book } from '@/types/book';
import { StarRating } from '@/components/star-rating';
import { useTheme } from '@/context/theme-context';
import { useAuth } from '@/context/auth-context';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface BookReview {
    id: string;
    name: string;
    rating: number;
    text: string;
    isOwn?: boolean;
}

const { width } = Dimensions.get('window');

interface BookDetailProps {
    book: Book;
    onClose: () => void;
    onAddToCart: (book: Book, quantity: number) => void;
    isFavorite?: boolean;
    onToggleFavorite?: (id: string) => void;
}

const getReviewsFor = (bookId: string) => {
    const pool = [
        { name: 'Ava M.', rating: 5, text: 'Could not put it down. Every chapter pulled me deeper in.' },
        { name: 'Daniel R.', rating: 4, text: 'Beautifully written. A few slow parts, but worth it overall.' },
        { name: 'Priya K.', rating: 5, text: 'One of my favorites this year. Already recommended it to friends.' },
        { name: 'Marcus L.', rating: 4, text: 'Great pacing and characters. The ending surprised me.' },
        { name: 'Sofia T.', rating: 5, text: 'A modern classic. I will be re-reading this one.' },
    ];
    const seed = bookId.charCodeAt(0) + (bookId.charCodeAt(1) || 0);
    const start = seed % pool.length;
    return [pool[start], pool[(start + 1) % pool.length], pool[(start + 2) % pool.length]];
};

const getMetaFor = (bookId: string) => {
    const seed = bookId.charCodeAt(0) + (bookId.charCodeAt(1) || 0);
    const pages = 180 + (seed % 420);
    const year = 2005 + (seed % 20);
    const languages = ['English', 'English', 'English', 'Spanish'];
    const publishers = ['Penguin', 'HarperCollins', 'Random House', 'Faber & Faber', 'Bloomsbury'];
    return {
        pages,
        year,
        language: languages[seed % languages.length],
        publisher: publishers[seed % publishers.length],
    };
};

export function BookDetail({
    book,
    onClose,
    onAddToCart,
    isFavorite = false,
    onToggleFavorite,
}: BookDetailProps) {
    const { theme } = useTheme();
    const { user } = useAuth();
    const [quantity, setQuantity] = useState(1);
    const [activeTab, setActiveTab] = useState<'about' | 'reviews'>('about');
    const [reviews, setReviews] = useState<BookReview[]>(() => getReviewsFor(book.id).map((r, i) => ({ ...r, id: `seed-${i}` })));
    const [loadingReviews, setLoadingReviews] = useState(false);
    const [userRating, setUserRating] = useState(5);
    const [userComment, setUserComment] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);

    const slideY = useRef(new Animated.Value(60)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(slideY, {
                toValue: 0,
                duration: 320,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 1,
                duration: 280,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    useEffect(() => {
        if (!isSupabaseConfigured) return;

        let mounted = true;
        setLoadingReviews(true);
        supabase
            .from('reviews')
            .select('id, author_name, rating, comment, user_id')
            .eq('book_id', book.id)
            .order('created_at', { ascending: false })
            .then(({ data, error }) => {
                if (!mounted) return;
                if (!error && data) {
                    setReviews(
                        data.map((row) => ({
                            id: row.id,
                            name: row.author_name,
                            rating: row.rating,
                            text: row.comment,
                            isOwn: row.user_id === user?.id,
                        }))
                    );
                }
                setLoadingReviews(false);
            });

        return () => {
            mounted = false;
        };
    }, [book.id, user?.id]);

    const handleSubmitReview = async () => {
        if (!userComment.trim()) {
            Alert.alert('Review required', 'Please write a short comment.');
            return;
        }
        if (!isSupabaseConfigured || !user) return;

        setSubmittingReview(true);
        const authorName = user.email ? user.email.split('@')[0] : 'Reader';
        const { data, error } = await supabase
            .from('reviews')
            .upsert(
                {
                    book_id: book.id,
                    user_id: user.id,
                    author_name: authorName,
                    rating: userRating,
                    comment: userComment.trim(),
                },
                { onConflict: 'user_id,book_id' }
            )
            .select('id, author_name, rating, comment, user_id')
            .single();

        setSubmittingReview(false);
        if (error) {
            Alert.alert('Could not post review', error.message);
            return;
        }

        if (data) {
            const newReview: BookReview = {
                id: data.id,
                name: data.author_name,
                rating: data.rating,
                text: data.comment,
                isOwn: true,
            };
            setReviews((prev) => [newReview, ...prev.filter((r) => !r.isOwn)]);
            setUserComment('');
        }
    };

    const meta = getMetaFor(book.id);
    const displayRating =
        reviews.length > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            : book.rating;
    const reviewCount = isSupabaseConfigured ? reviews.length : 128 + (book.id.charCodeAt(0) % 400);

    const starCounts = [5, 4, 3, 2, 1].map((star) => {
        const diff = Math.abs(book.rating - star);
        const weight = Math.max(0, 1 - diff * 0.4);
        return { star, percent: Math.round(weight * 100) };
    });
    const totalWeight = starCounts.reduce((s, c) => s + c.percent, 0) || 1;

    const decrease = () => setQuantity((q) => Math.max(1, q - 1));
    const increase = () => setQuantity((q) => Math.min(10, q + 1));

    return (
        <Animated.View
            style={[
                styles.overlay,
                {
                    backgroundColor: theme.background,
                    opacity,
                    transform: [{ translateY: slideY }],
                },
            ]}
        >
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={[styles.hero, { backgroundColor: theme.surfaceAlt }]}>
                    <TouchableOpacity
                        style={[styles.closeButton, { backgroundColor: theme.surface }]}
                        onPress={onClose}
                    >
                        <Ionicons name="close" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.heartButton, { backgroundColor: theme.surface }]}
                        onPress={() => onToggleFavorite?.(book.id)}
                    >
                        <Ionicons
                            name={isFavorite ? 'heart' : 'heart-outline'}
                            size={20}
                            color={isFavorite ? theme.accent : theme.textPrimary}
                        />
                    </TouchableOpacity>

                    <Image source={{ uri: book.cover }} style={styles.cover} resizeMode="cover" />

                    <View style={[styles.genrePill, { backgroundColor: theme.primary }]}>
                        <Text style={[styles.genrePillText, { color: theme.background }]}>
                            {book.genre}
                        </Text>
                    </View>
                </View>

                <View style={styles.titleBlock}>
                    <Text style={[styles.title, { color: theme.textPrimary }]}>{book.title}</Text>
                    <Text style={[styles.author, { color: theme.textSecondary }]}>
                        by {book.author}
                    </Text>

                    <View style={styles.ratingRow}>
                        <StarRating rating={book.rating} size={16} />
                        <Text style={[styles.ratingValue, { color: theme.textPrimary }]}>
                            {book.rating.toFixed(1)}
                        </Text>
                        <Text style={[styles.ratingCount, { color: theme.textSecondary }]}>
                            ({reviewCount} reviews)
                        </Text>
                    </View>
                </View>

                <View style={styles.metaGrid}>
                    <MetaItem icon="book-outline" label="Pages" value={`${meta.pages}`} />
                    <MetaItem icon="calendar-outline" label="Published" value={`${meta.year}`} />
                    <MetaItem icon="language-outline" label="Language" value={meta.language} />
                    <MetaItem icon="business-outline" label="Publisher" value={meta.publisher} />
                </View>

                <View style={[styles.tabs, { borderBottomColor: theme.border }]}>
                    <TabButton
                        label="About"
                        active={activeTab === 'about'}
                        onPress={() => setActiveTab('about')}
                    />
                    <TabButton
                        label="Reviews"
                        active={activeTab === 'reviews'}
                        onPress={() => setActiveTab('reviews')}
                    />
                </View>

                {activeTab === 'about' ? (
                    <View style={styles.tabContent}>
                        <Text style={[styles.description, { color: theme.textBody }]}>
                            {book.description}
                        </Text>

                        <Text style={[styles.sectionHeading, { color: theme.textPrimary }]}>
                            What you'll love
                        </Text>
                        <Bullet text="Beautifully paced narrative with vivid characters" />
                        <Bullet text="Perfect for fans of contemporary fiction" />
                        <Bullet text="A story you'll want to recommend to friends" />
                    </View>
                ) : (
                    <View style={styles.tabContent}>
                        <View style={[styles.breakdownCard, { backgroundColor: theme.surface }]}>
                            <View style={[styles.breakdownLeft, { borderRightColor: theme.border }]}>
                                <Text style={[styles.bigRating, { color: theme.textPrimary }]}>
                                    {displayRating.toFixed(1)}
                                </Text>
                                <StarRating rating={displayRating} size={14} />
                                <Text style={[styles.breakdownCount, { color: theme.textSecondary }]}>
                                    {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                                </Text>
                            </View>

                            <View style={styles.breakdownRight}>
                                {starCounts.map((c) => (
                                    <View key={c.star} style={styles.breakdownRow}>
                                        <Text style={[styles.breakdownStar, { color: theme.textSecondary }]}>
                                            {c.star}
                                        </Text>
                                        <Ionicons name="star" size={10} color={theme.star} />
                                        <View style={[styles.breakdownBarBg, { backgroundColor: theme.border }]}>
                                            <View
                                                style={[
                                                    styles.breakdownBarFill,
                                                    {
                                                        backgroundColor: theme.star,
                                                        width: `${(c.percent / totalWeight) * 100}%`,
                                                    },
                                                ]}
                                            />
                                        </View>
                                        <Text style={[styles.breakdownPercent, { color: theme.textSecondary }]}>
                                            {c.percent}%
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>

                        {isSupabaseConfigured && user && (
                            <View style={[styles.reviewFormCard, { backgroundColor: theme.surface }]}>
                                <Text style={[styles.reviewFormTitle, { color: theme.textPrimary }]}>
                                    Write a Review
                                </Text>
                                <View style={styles.starPickerRow}>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <TouchableOpacity
                                            key={star}
                                            onPress={() => setUserRating(star)}
                                            style={styles.starPickerBtn}
                                        >
                                            <Ionicons
                                                name={star <= userRating ? 'star' : 'star-outline'}
                                                size={22}
                                                color={theme.star}
                                            />
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <TextInput
                                    style={[
                                        styles.reviewInput,
                                        {
                                            backgroundColor: theme.background,
                                            borderColor: theme.border,
                                            color: theme.textPrimary,
                                        },
                                    ]}
                                    value={userComment}
                                    onChangeText={setUserComment}
                                    placeholder="Share your thoughts on this book..."
                                    placeholderTextColor={theme.placeholder}
                                    multiline
                                />
                                <TouchableOpacity
                                    style={[
                                        styles.postReviewBtn,
                                        {
                                            backgroundColor: theme.primary,
                                            opacity: submittingReview ? 0.7 : 1,
                                        },
                                    ]}
                                    onPress={handleSubmitReview}
                                    disabled={submittingReview}
                                >
                                    {submittingReview ? (
                                        <ActivityIndicator size="small" color={theme.background} />
                                    ) : (
                                        <Text style={[styles.postReviewText, { color: theme.background }]}>
                                            Post Review
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}

                        {loadingReviews ? (
                            <ActivityIndicator color={theme.primary} style={{ marginTop: 16 }} />
                        ) : reviews.length === 0 ? (
                            <Text style={[styles.noReviewsText, { color: theme.textSecondary }]}>
                                No reviews yet. Be the first to share your thoughts!
                            </Text>
                        ) : (
                            reviews.map((r) => (
                                <View key={r.id} style={[styles.reviewCard, { backgroundColor: theme.surface }]}>
                                    <View style={styles.reviewHeader}>
                                        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
                                            <Text style={[styles.avatarText, { color: theme.background }]}>
                                                {r.name.charAt(0).toUpperCase()}
                                            </Text>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.reviewName, { color: theme.textPrimary }]}>
                                                {r.name} {r.isOwn ? '(You)' : ''}
                                            </Text>
                                            <StarRating rating={r.rating} size={11} />
                                        </View>
                                    </View>
                                    <Text style={[styles.reviewText, { color: theme.textBody }]}>{r.text}</Text>
                                </View>
                            ))
                        )}
                    </View>
                )}

                <View style={{ height: 120 }} />
            </ScrollView>

            <View
                style={[
                    styles.bottomBar,
                    { backgroundColor: theme.surface, borderTopColor: theme.border },
                ]}
            >
                <View
                    style={[
                        styles.quantityBox,
                        { backgroundColor: theme.background, borderColor: theme.border },
                    ]}
                >
                    <TouchableOpacity
                        style={[styles.qtyButton, quantity === 1 && styles.qtyButtonDisabled]}
                        onPress={decrease}
                        disabled={quantity === 1}
                    >
                        <Ionicons
                            name="remove"
                            size={16}
                            color={quantity === 1 ? theme.placeholder : theme.textPrimary}
                        />
                    </TouchableOpacity>
                    <Text style={[styles.qtyValue, { color: theme.textPrimary }]}>{quantity}</Text>
                    <TouchableOpacity
                        style={[styles.qtyButton, quantity === 10 && styles.qtyButtonDisabled]}
                        onPress={increase}
                        disabled={quantity === 10}
                    >
                        <Ionicons
                            name="add"
                            size={16}
                            color={quantity === 10 ? theme.placeholder : theme.textPrimary}
                        />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    style={[styles.addToCartButton, { backgroundColor: theme.primary }]}
                    onPress={() => onAddToCart(book, quantity)}
                    activeOpacity={0.85}
                >
                    <Ionicons name="cart-outline" size={18} color={theme.background} />
                    <Text style={[styles.addToCartText, { color: theme.background }]}>
                        Add · ${(book.price * quantity).toFixed(2)}
                    </Text>
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
}

function MetaItem({
    icon,
    label,
    value,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
}) {
    const { theme } = useTheme();
    return (
        <View style={[styles.metaItem, { backgroundColor: theme.surface }]}>
            <Ionicons name={icon} size={16} color={theme.textSecondary} />
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>{label}</Text>
            <Text style={[styles.metaValue, { color: theme.textPrimary }]} numberOfLines={1}>
                {value}
            </Text>
        </View>
    );
}

function TabButton({
    label,
    active,
    onPress,
}: {
    label: string;
    active: boolean;
    onPress: () => void;
}) {
    const { theme } = useTheme();
    return (
        <TouchableOpacity style={styles.tabButton} onPress={onPress}>
            <Text
                style={[
                    styles.tabLabel,
                    { color: active ? theme.textPrimary : theme.textSecondary },
                ]}
            >
                {label}
            </Text>
            {active && <View style={[styles.tabUnderline, { backgroundColor: theme.primary }]} />}
        </TouchableOpacity>
    );
}

function Bullet({ text }: { text: string }) {
    const { theme } = useTheme();
    return (
        <View style={styles.bulletRow}>
            <Ionicons name="checkmark-circle" size={16} color={theme.success} />
            <Text style={[styles.bulletText, { color: theme.textBody }]}>{text}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10,
    },
    scrollContent: { paddingBottom: 24 },
    hero: {
        alignItems: 'center',
        paddingTop: 16,
        paddingBottom: 24,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    closeButton: {
        position: 'absolute',
        top: 16,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    heartButton: {
        position: 'absolute',
        top: 16,
        right: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    cover: {
        width: width * 0.55,
        height: width * 0.55 * 1.45,
        borderRadius: 16,
        marginTop: 40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 8,
    },
    genrePill: {
        position: 'absolute',
        bottom: 12,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 14,
    },
    genrePillText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    titleBlock: { paddingHorizontal: 20, paddingTop: 24, alignItems: 'center' },
    title: { fontSize: 24, fontWeight: '700', textAlign: 'center', lineHeight: 30 },
    author: { fontSize: 15, marginTop: 6 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
    ratingValue: { fontSize: 15, fontWeight: '700' },
    ratingCount: { fontSize: 13 },
    metaGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 24,
        rowGap: 12,
    },
    metaItem: { width: '48%', borderRadius: 14, padding: 12, gap: 4 },
    metaLabel: {
        fontSize: 11,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 4,
    },
    metaValue: { fontSize: 14, fontWeight: '700' },
    tabs: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 28,
        borderBottomWidth: 1,
    },
    tabButton: { marginRight: 24, paddingBottom: 12, position: 'relative' },
    tabLabel: { fontSize: 15, fontWeight: '600' },
    tabUnderline: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: -1,
        height: 2,
        borderRadius: 2,
    },
    tabContent: { paddingHorizontal: 20, paddingTop: 20 },
    description: { fontSize: 15, lineHeight: 24 },
    sectionHeading: { fontSize: 16, fontWeight: '700', marginTop: 24, marginBottom: 10 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
    bulletText: { flex: 1, fontSize: 14, lineHeight: 20 },
    breakdownCard: {
        flexDirection: 'row',
        borderRadius: 16,
        padding: 16,
        gap: 16,
        marginBottom: 20,
    },
    breakdownLeft: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingRight: 16,
        borderRightWidth: 1,
    },
    bigRating: { fontSize: 32, fontWeight: '700' },
    breakdownCount: { fontSize: 11 },
    breakdownRight: { flex: 1, gap: 6 },
    breakdownRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    breakdownStar: { width: 10, fontSize: 11, textAlign: 'right' },
    breakdownBarBg: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
    breakdownBarFill: { height: '100%', borderRadius: 3 },
    breakdownPercent: { width: 30, fontSize: 10, textAlign: 'right' },
    reviewCard: { borderRadius: 14, padding: 14, marginBottom: 12 },
    reviewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 10,
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: { fontWeight: '700', fontSize: 15 },
    reviewName: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
    reviewText: { fontSize: 13, lineHeight: 19 },
    reviewFormCard: { borderRadius: 14, padding: 14, marginBottom: 14, gap: 10 },
    reviewFormTitle: { fontSize: 15, fontWeight: '700' },
    starPickerRow: { flexDirection: 'row', gap: 6 },
    starPickerBtn: { padding: 2 },
    reviewInput: {
        borderRadius: 10,
        borderWidth: 1,
        padding: 10,
        minHeight: 70,
        fontSize: 14,
        textAlignVertical: 'top',
    },
    postReviewBtn: {
        height: 42,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    postReviewText: { fontSize: 14, fontWeight: '700' },
    noReviewsText: { fontSize: 13, textAlign: 'center', marginTop: 12 },
    bottomBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: 28,
        borderTopWidth: 1,
    },
    quantityBox: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 14,
        borderWidth: 1,
        height: 52,
        paddingHorizontal: 4,
    },
    qtyButton: { width: 36, height: 44, justifyContent: 'center', alignItems: 'center' },
    qtyButtonDisabled: { opacity: 0.5 },
    qtyValue: { minWidth: 24, textAlign: 'center', fontSize: 16, fontWeight: '700' },
    addToCartButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        borderRadius: 14,
    },
    addToCartText: { fontSize: 15, fontWeight: '700' },
});