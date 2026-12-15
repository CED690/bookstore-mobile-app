import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    StatusBar,
    Modal,
    Image,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '@/components/header';
import { SearchBar } from '@/components/search-bar';
import { CategoryChips } from '@/components/category-chips';
import { BookCard } from '@/components/book-card';
import { BookDetail } from '@/components/book-detail';
import { CartItem, Checkout } from '@/components/checkout';
import { Toast } from '@/components/toast';

import { BOOKS, CATEGORIES } from '@/data/books';
import { Book } from '@/types/book';
import { useTheme } from '@/context/theme-context';
import { useAuth } from '@/context/auth-context';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { filterBooks } from '@/utils/bookstore';

const STORE_CATEGORIES = ['All', 'Favorites', ...CATEGORIES.filter((c) => c !== 'All')];

export default function BookStoreScreen() {
    const { theme, isDark } = useTheme();
    const { user, signOut } = useAuth();

    const [books, setBooks] = useState<Book[]>(BOOKS);
    const [loadingBooks, setLoadingBooks] = useState(isSupabaseConfigured);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBook, setSelectedBook] = useState<Book | null>(null);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [cartVisible, setCartVisible] = useState(false);
    const [checkoutVisible, setCheckoutVisible] = useState(false);
    const [orderId, setOrderId] = useState<string | null>(null);
    const [orderTotal, setOrderTotal] = useState<number>(0);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [favorites, setFavorites] = useState<Set<string>>(new Set());

    // Toast state
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    // Delete confirmation state (bookId)
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

    useEffect(() => {
        if (!isSupabaseConfigured) return;

        let mounted = true;
        supabase
            .from('books')
            .select('id, title, author, price, rating, cover, genre, description')
            .order('id')
            .then(({ data, error }) => {
                if (!mounted) return;
                if (!error && data && data.length > 0) {
                    setBooks(
                        data.map((row) => ({
                            ...row,
                            price: Number(row.price),
                            rating: Number(row.rating),
                        }))
                    );
                }
                setLoadingBooks(false);
            });

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (!isSupabaseConfigured || !user) {
            return;
        }

        let mounted = true;
        supabase
            .from('favorites')
            .select('book_id')
            .eq('user_id', user.id)
            .then(({ data, error }) => {
                if (!mounted || error || !data) return;
                setFavorites(new Set(data.map((row) => row.book_id)));
            });

        supabase
            .from('cart_items')
            .select('quantity, books(id, title, author, price, rating, cover, genre, description)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true })
            .then(({ data, error }) => {
                if (!mounted || error || !data) return;
                const loaded: CartItem[] = [];
                for (const row of data as unknown as {
                    quantity: number;
                    books: Book | Book[] | null;
                }[]) {
                    const bookRow = Array.isArray(row.books) ? row.books[0] : row.books;
                    if (bookRow) {
                        loaded.push({
                            book: {
                                ...bookRow,
                                price: Number(bookRow.price),
                                rating: Number(bookRow.rating),
                            },
                            quantity: row.quantity,
                        });
                    }
                }
                setCart(loaded);
            });

        return () => {
            mounted = false;
        };
    }, [user]);

    const filteredBooks = useMemo(
        () => filterBooks(books, selectedCategory, searchQuery, favorites),
        [books, selectedCategory, searchQuery, favorites]
    );

    const toggleFavorite = useCallback(
        async (id: string) => {
            const wasFavorite = favorites.has(id);

            setFavorites((prev) => {
                const next = new Set(prev);
                if (wasFavorite) {
                    next.delete(id);
                } else {
                    next.add(id);
                }
                return next;
            });

            if (!isSupabaseConfigured || !user) return;

            const { error } = wasFavorite
                ? await supabase
                      .from('favorites')
                      .delete()
                      .eq('user_id', user.id)
                      .eq('book_id', id)
                : await supabase.from('favorites').insert({ user_id: user.id, book_id: id });

            if (error) {
                setFavorites((prev) => {
                    const reverted = new Set(prev);
                    if (wasFavorite) {
                        reverted.add(id);
                    } else {
                        reverted.delete(id);
                    }
                    return reverted;
                });
                setToastMessage('Could not update favorite');
                setToastVisible(true);
            }
        },
        [favorites, user]
    );

    const handleSignOut = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
        ]);
    };

    const handleAddToCart = async (book: Book, quantity: number = 1) => {
        const existing = cart.find((item) => item.book.id === book.id);
        const nextQty = (existing?.quantity ?? 0) + quantity;

        setCart((prev) =>
            existing
                ? prev.map((item) =>
                      item.book.id === book.id ? { ...item, quantity: nextQty } : item
                  )
                : [...prev, { book, quantity }]
        );
        setSelectedBook(null);

        setToastMessage(
            quantity > 1
                ? `Added ${quantity} × "${book.title}"`
                : `"${book.title}" added to cart`
        );
        setToastVisible(true);

        if (isSupabaseConfigured && user) {
            await supabase.from('cart_items').upsert(
                { user_id: user.id, book_id: book.id, quantity: nextQty },
                { onConflict: 'user_id,book_id' }
            );
        }
    };

    const updateCartQuantity = async (bookId: string, delta: number) => {
        const current = cart.find((item) => item.book.id === bookId);
        if (!current) return;

        const nextQty = current.quantity + delta;
        if (nextQty <= 0) {
            setDeleteTarget(bookId);
            return;
        }

        setCart((prev) =>
            prev.map((item) =>
                item.book.id === bookId ? { ...item, quantity: nextQty } : item
            )
        );

        if (isSupabaseConfigured && user) {
            await supabase
                .from('cart_items')
                .update({ quantity: nextQty })
                .eq('user_id', user.id)
                .eq('book_id', bookId);
        }
    };

    const askRemoveFromCart = (bookId: string) => {
        setDeleteTarget(bookId);
    };

    const confirmRemoveFromCart = async () => {
        if (deleteTarget === null) return;
        const removed = cart.find((item) => item.book.id === deleteTarget);
        const targetId = deleteTarget;

        setCart((prev) => prev.filter((item) => item.book.id !== targetId));
        setDeleteTarget(null);

        if (removed) {
            setToastMessage(`"${removed.book.title}" removed from cart`);
            setToastVisible(true);
        }

        if (isSupabaseConfigured && user) {
            await supabase
                .from('cart_items')
                .delete()
                .eq('user_id', user.id)
                .eq('book_id', targetId);
        }
    };

    const cancelRemove = () => {
        setDeleteTarget(null);
    };

    const cartTotal = useMemo(
        () => cart.reduce((sum, item) => sum + item.book.price * item.quantity, 0),
        [cart]
    );
    const cartCount = useMemo(
        () => cart.reduce((sum, item) => sum + item.quantity, 0),
        [cart]
    );

    const bookKeyExtractor = useCallback((item: Book) => item.id, []);

    const renderBookItem = useCallback(
        ({ item, index }: { item: Book; index: number }) => (
            <BookCard
                book={item}
                onPress={setSelectedBook}
                isFavorite={favorites.has(item.id)}
                onToggleFavorite={toggleFavorite}
                index={index}
            />
        ),
        [favorites, toggleFavorite]
    );

    const startCheckout = () => {
        if (cart.length === 0) {
            Alert.alert('Cart is empty', 'Add some books before checking out.');
            return;
        }
        setCartVisible(false);
        setTimeout(() => setCheckoutVisible(true), 250);
    };

    const handleCheckoutComplete = async (newOrderId: string, total: number) => {
        setOrderId(newOrderId);
        setOrderTotal(total);
        setCheckoutVisible(false);
        setCart([]);
        if (isSupabaseConfigured && user) {
            await supabase.from('cart_items').delete().eq('user_id', user.id);
        }
        setTimeout(() => setConfirmVisible(true), 250);
    };

    const handleFinishConfirmation = () => {
        setConfirmVisible(false);
        setOrderId(null);
        setOrderTotal(0);
    };

    return (
        <SafeAreaView
            style={[styles.safeArea, { backgroundColor: theme.background }]}
            edges={['top']}
        >
            <StatusBar
                barStyle={isDark ? 'light-content' : 'dark-content'}
            />

            <Header
                greeting={user?.email ? `Hello, ${user.email.split('@')[0]} 👋` : 'Hello, Reader 👋'}
                title="Find your next read"
                cartCount={cartCount}
                onCartPress={() => setCartVisible(true)}
                onOrdersPress={() => router.push('/orders')}
                onSignOutPress={handleSignOut}
            />

            <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search books or authors..."
            />

            <CategoryChips
                categories={STORE_CATEGORIES}
                selected={selectedCategory}
                onSelect={setSelectedCategory}
            />

            <FlatList
                data={filteredBooks}
                keyExtractor={bookKeyExtractor}
                numColumns={2}
                columnWrapperStyle={styles.columnWrapper}
                contentContainerStyle={styles.bookList}
                showsVerticalScrollIndicator={false}
                initialNumToRender={6}
                maxToRenderPerBatch={6}
                windowSize={5}
                removeClippedSubviews
                renderItem={renderBookItem}
                ListEmptyComponent={
                    loadingBooks ? (
                        <View style={styles.emptyState}>
                            <ActivityIndicator size="large" color={theme.primary} />
                        </View>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="book-outline" size={48} color={theme.placeholder} />
                            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                                No books found
                            </Text>
                        </View>
                    )
                }
            />

            {selectedBook && (
                <BookDetail
                    book={selectedBook}
                    onClose={() => setSelectedBook(null)}
                    onAddToCart={handleAddToCart}
                    isFavorite={favorites.has(selectedBook.id)}
                    onToggleFavorite={toggleFavorite}
                />
            )}

            {/* ── Cart Modal ── */}
            <Modal
                visible={cartVisible}
                animationType="slide"
                onRequestClose={() => setCartVisible(false)}
            >
                <SafeAreaView
                    style={[styles.cartSafeArea, { backgroundColor: theme.background }]}
                    edges={['top']}
                >
                    <View style={[styles.cartHeader, { borderBottomColor: theme.border }]}>
                        <Text style={[styles.cartHeaderTitle, { color: theme.textPrimary }]}>
                            Your Cart
                        </Text>
                        <TouchableOpacity onPress={() => setCartVisible(false)}>
                            <Ionicons name="close" size={24} color={theme.textPrimary} />
                        </TouchableOpacity>
                    </View>

                    {cart.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="cart-outline" size={48} color={theme.placeholder} />
                            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                                Your cart is empty
                            </Text>
                        </View>
                    ) : (
                        <>
                            <FlatList
                                data={cart}
                                keyExtractor={(item) => item.book.id}
                                contentContainerStyle={styles.cartList}
                                renderItem={({ item }) => (
                                    <View style={[styles.cartItem, { backgroundColor: theme.surface }]}>
                                        <Image
                                            source={{ uri: item.book.cover }}
                                            style={[styles.cartItemCover, { backgroundColor: theme.border }]}
                                        />
                                        <View style={styles.cartItemInfo}>
                                            <Text
                                                style={[styles.cartItemTitle, { color: theme.textPrimary }]}
                                                numberOfLines={1}
                                            >
                                                {item.book.title}
                                            </Text>
                                            <Text
                                                style={[styles.cartItemAuthor, { color: theme.textSecondary }]}
                                                numberOfLines={1}
                                            >
                                                {item.book.author}
                                            </Text>
                                            <Text style={[styles.cartItemPrice, { color: theme.textPrimary }]}>
                                                ${(item.book.price * item.quantity).toFixed(2)}
                                            </Text>
                                        </View>
                                        <View style={styles.cartQtyControls}>
                                            <TouchableOpacity
                                                onPress={() => updateCartQuantity(item.book.id, -1)}
                                                style={[styles.cartQtyBtn, { borderColor: theme.border }]}
                                            >
                                                <Ionicons name="remove" size={14} color={theme.textPrimary} />
                                            </TouchableOpacity>
                                            <Text style={[styles.cartQtyValue, { color: theme.textPrimary }]}>
                                                {item.quantity}
                                            </Text>
                                            <TouchableOpacity
                                                onPress={() => updateCartQuantity(item.book.id, 1)}
                                                style={[styles.cartQtyBtn, { borderColor: theme.border }]}
                                            >
                                                <Ionicons name="add" size={14} color={theme.textPrimary} />
                                            </TouchableOpacity>
                                        </View>
                                        <TouchableOpacity
                                            onPress={() => askRemoveFromCart(item.book.id)}
                                            style={styles.cartItemRemove}
                                        >
                                            <Ionicons name="trash-outline" size={20} color={theme.accent} />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            />

                            <View
                                style={[
                                    styles.cartFooter,
                                    { backgroundColor: theme.surface, borderTopColor: theme.border },
                                ]}
                            >
                                <View>
                                    <Text style={[styles.cartTotalLabel, { color: theme.textSecondary }]}>
                                        Total
                                    </Text>
                                    <Text style={[styles.cartTotalValue, { color: theme.textPrimary }]}>
                                        ${cartTotal.toFixed(2)}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={[styles.checkoutButton, { backgroundColor: theme.primary }]}
                                    onPress={startCheckout}
                                >
                                    <Text style={[styles.checkoutText, { color: theme.background }]}>
                                        Checkout
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </SafeAreaView>
            </Modal>

            {/* ── Checkout Flow ── */}
            <Checkout
                visible={checkoutVisible}
                cart={cart}
                onClose={() => setCheckoutVisible(false)}
                onComplete={handleCheckoutComplete}
            />

            {/* ── Order Confirmation Modal ── */}
            <Modal
                visible={confirmVisible}
                animationType="fade"
                transparent
                onRequestClose={handleFinishConfirmation}
            >
                <View style={[styles.confirmOverlay, { backgroundColor: theme.overlay }]}>
                    <View style={[styles.confirmCard, { backgroundColor: theme.surface }]}>
                        <View
                            style={[styles.confirmIconWrapper, { backgroundColor: theme.success }]}
                        >
                            <Ionicons name="checkmark" size={40} color="#fff" />
                        </View>

                        <Text style={[styles.confirmTitle, { color: theme.textPrimary }]}>
                            Order Confirmed!
                        </Text>
                        <Text style={[styles.confirmSubtitle, { color: theme.textSecondary }]}>
                            Thanks for your purchase. Your books are on the way.
                        </Text>

                        <View style={[styles.confirmOrderBox, { backgroundColor: theme.background }]}>
                            <Text
                                style={[styles.confirmOrderLabel, { color: theme.textSecondary }]}
                            >
                                Order ID
                            </Text>
                            <Text style={[styles.confirmOrderValue, { color: theme.textPrimary }]}>
                                {orderId}
                            </Text>
                        </View>

                        <View style={[styles.confirmTotalBox, { backgroundColor: theme.background }]}>
                            <Text
                                style={[styles.confirmTotalLabel, { color: theme.textSecondary }]}
                            >
                                Amount charged
                            </Text>
                            <Text style={[styles.confirmTotalValue, { color: theme.textPrimary }]}>
                                ${orderTotal.toFixed(2)}
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={[styles.confirmButton, { backgroundColor: theme.primary }]}
                            onPress={handleFinishConfirmation}
                        >
                            <Text style={[styles.confirmButtonText, { color: theme.background }]}>
                                Continue Shopping
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ── Delete Confirmation Modal ── */}
            <Modal
                visible={deleteTarget !== null}
                transparent
                animationType="fade"
                onRequestClose={cancelRemove}
            >
                <View style={[styles.confirmOverlay, { backgroundColor: theme.overlay }]}>
                    <View style={[styles.deleteCard, { backgroundColor: theme.surface }]}>
                        <View style={[styles.deleteIconWrapper, { backgroundColor: theme.accent }]}>
                            <Ionicons name="trash-outline" size={26} color="#fff" />
                        </View>

                        <Text style={[styles.deleteTitle, { color: theme.textPrimary }]}>
                            Remove from cart?
                        </Text>
                        <Text style={[styles.deleteSubtitle, { color: theme.textSecondary }]}>
                            {deleteTarget !== null
                                ? `"${cart.find((item) => item.book.id === deleteTarget)?.book.title ?? 'This book'}" will be removed from your cart.`
                                : ''}
                        </Text>

                        <View style={styles.deleteActions}>
                            <TouchableOpacity
                                style={[
                                    styles.deleteCancelButton,
                                    { borderColor: theme.border, backgroundColor: theme.background },
                                ]}
                                onPress={cancelRemove}
                            >
                                <Text style={[styles.deleteCancelText, { color: theme.textPrimary }]}>
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.deleteConfirmButton, { backgroundColor: theme.accent }]}
                                onPress={confirmRemoveFromCart}
                            >
                                <Text style={styles.deleteConfirmText}>Remove</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ── Toast ── */}
            <Toast
                visible={toastVisible}
                message={toastMessage}
                onHide={() => setToastVisible(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    bookList: { paddingHorizontal: 20, paddingBottom: 30 },
    columnWrapper: { justifyContent: 'space-between', marginBottom: 20 },
    emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontSize: 15 },

    // ── Cart Modal ──
    cartSafeArea: { flex: 1 },
    cartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    cartHeaderTitle: { fontSize: 20, fontWeight: '700' },
    cartList: { padding: 20, paddingBottom: 100 },
    cartItem: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
        gap: 12,
    },
    cartItemCover: { width: 50, height: 70, borderRadius: 8 },
    cartItemInfo: { flex: 1 },
    cartItemTitle: { fontSize: 14, fontWeight: '600' },
    cartItemAuthor: { fontSize: 12, marginTop: 2 },
    cartItemPrice: { fontSize: 14, fontWeight: '700', marginTop: 4 },
    cartQtyControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    cartQtyBtn: {
        width: 26,
        height: 26,
        borderRadius: 8,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cartQtyValue: { minWidth: 18, textAlign: 'center', fontSize: 13, fontWeight: '700' },
    cartItemRemove: { padding: 8 },
    cartFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
    },
    cartTotalLabel: { fontSize: 12 },
    cartTotalValue: { fontSize: 22, fontWeight: '700' },
    checkoutButton: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14 },
    checkoutText: { fontSize: 15, fontWeight: '600' },

    // ── Order Confirmation Modal ──
    confirmOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    confirmCard: {
        width: '100%',
        maxWidth: 380,
        borderRadius: 24,
        padding: 28,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 10,
    },
    confirmIconWrapper: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    confirmTitle: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    confirmSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },
    confirmOrderBox: {
        width: '100%',
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 18,
        alignItems: 'center',
        marginBottom: 12,
    },
    confirmOrderLabel: {
        fontSize: 12,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    confirmOrderValue: { fontSize: 18, fontWeight: '700', letterSpacing: 1 },
    confirmTotalBox: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 14,
        marginBottom: 24,
    },
    confirmTotalLabel: { fontSize: 13 },
    confirmTotalValue: { fontSize: 16, fontWeight: '700' },
    confirmButton: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
    },
    confirmButtonText: { fontSize: 15, fontWeight: '600' },

    // ── Delete Confirmation Modal ──
    deleteCard: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 22,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 10,
    },
    deleteIconWrapper: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    deleteTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    deleteSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 22,
    },
    deleteActions: {
        flexDirection: 'row',
        gap: 10,
        width: '100%',
    },
    deleteCancelButton: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    deleteCancelText: { fontSize: 15, fontWeight: '600' },
    deleteConfirmButton: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteConfirmText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});