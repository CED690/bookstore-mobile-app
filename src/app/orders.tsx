import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/context/theme-context';
import { useAuth } from '@/context/auth-context';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface OrderItemRow {
    id: string;
    quantity: number;
    unit_price: number;
    books: { title: string; author: string } | { title: string; author: string }[] | null;
}

interface OrderRow {
    id: string;
    total: number;
    status: string;
    created_at: string;
    shipping_city: string;
    order_items: OrderItemRow[];
}

export default function OrdersScreen() {
    const { theme } = useTheme();
    const { user } = useAuth();
    const [orders, setOrders] = useState<OrderRow[]>([]);
    const [loading, setLoading] = useState(isSupabaseConfigured);

    useEffect(() => {
        if (!isSupabaseConfigured || !user) return;

        let mounted = true;
        supabase
            .from('orders')
            .select(
                'id, total, status, created_at, shipping_city, order_items(id, quantity, unit_price, books(title, author))'
            )
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .then(({ data, error }) => {
                if (!mounted) return;
                if (!error && data) {
                    setOrders(data as unknown as OrderRow[]);
                }
                setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, [user]);

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { borderBottomColor: theme.border }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Order History</Text>
                <View style={styles.backButton} />
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.primary} />
                </View>
            ) : (
                <FlatList
                    data={orders}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <Ionicons name="receipt-outline" size={48} color={theme.placeholder} />
                            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                                No orders yet
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const dateStr = new Date(item.created_at).toLocaleDateString();
                        return (
                            <View style={[styles.card, { backgroundColor: theme.surface }]}>
                                <View style={styles.cardTop}>
                                    <View>
                                        <Text style={[styles.orderId, { color: theme.textPrimary }]}>
                                            {item.id}
                                        </Text>
                                        <Text style={[styles.orderDate, { color: theme.textSecondary }]}>
                                            {dateStr} · {item.shipping_city}
                                        </Text>
                                    </View>
                                    <View style={[styles.statusBadge, { backgroundColor: theme.success }]}>
                                        <Text style={styles.statusText}>{item.status}</Text>
                                    </View>
                                </View>

                                <View style={[styles.divider, { backgroundColor: theme.border }]} />

                                {item.order_items.map((oi) => {
                                    const bookInfo = Array.isArray(oi.books) ? oi.books[0] : oi.books;
                                    return (
                                        <View key={oi.id} style={styles.itemRow}>
                                            <Text
                                                style={[styles.itemTitle, { color: theme.textBody }]}
                                                numberOfLines={1}
                                            >
                                                {oi.quantity} × {bookInfo?.title ?? 'Book'}
                                            </Text>
                                            <Text style={[styles.itemPrice, { color: theme.textPrimary }]}>
                                                ${(Number(oi.unit_price) * oi.quantity).toFixed(2)}
                                            </Text>
                                        </View>
                                    );
                                })}

                                <View style={[styles.divider, { backgroundColor: theme.border }]} />

                                <View style={styles.totalRow}>
                                    <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                                        Total
                                    </Text>
                                    <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                                        ${Number(item.total).toFixed(2)}
                                    </Text>
                                </View>
                            </View>
                        );
                    }}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontSize: 15 },
    list: { padding: 20, gap: 14 },
    card: {
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    orderId: { fontSize: 16, fontWeight: '700' },
    orderDate: { fontSize: 12, marginTop: 2 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    statusText: { color: '#fff', fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
    divider: { height: 1, marginVertical: 12 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 12 },
    itemTitle: { fontSize: 14, flex: 1 },
    itemPrice: { fontSize: 14, fontWeight: '600' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { fontSize: 13, fontWeight: '600' },
    totalValue: { fontSize: 17, fontWeight: '700' },
});
