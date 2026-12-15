import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/context/theme-context';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { Book } from '@/types/book';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export interface CartItem {
    book: Book;
    quantity: number;
}

interface CheckoutProps {
    visible: boolean;
    cart: CartItem[];
    onClose: () => void;
    onComplete: (orderId: string, total: number) => void;
}

type Step = 'shipping' | 'payment' | 'review';

const generateOrderId = () => 'ORD-' + Math.random().toString(36).slice(2, 8).toUpperCase();

interface ShippingForm {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    zip: string;
}

interface PaymentForm {
    cardNumber: string;
    cardName: string;
    expiry: string;
    cvv: string;
}

const SHIPPING_COST = 4.99;
const TAX_RATE = 0.08;

export function Checkout({ visible, cart, onClose, onComplete }: CheckoutProps) {
    const { theme } = useTheme();
    const { user } = useAuth();
    const [step, setStep] = useState<Step>('shipping');
    const [submitting, setSubmitting] = useState(false);
    const [shipping, setShipping] = useState<ShippingForm>({
        fullName: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        zip: '',
    });
    const [payment, setPayment] = useState<PaymentForm>({
        cardNumber: '',
        cardName: '',
        expiry: '',
        cvv: '',
    });

    const subtotal = cart.reduce((sum, item) => sum + item.book.price * item.quantity, 0);
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const tax = subtotal * TAX_RATE;
    const total = subtotal + SHIPPING_COST + tax;

    useEffect(() => {
        if (!visible || !isSupabaseConfigured || !user) return;

        let mounted = true;
        supabase
            .from('profiles')
            .select('full_name, email, phone, address, city, zip')
            .eq('id', user.id)
            .maybeSingle()
            .then(({ data }) => {
                if (!mounted) return;
                if (data) {
                    setShipping({
                        fullName: data.full_name || '',
                        email: data.email || user.email || '',
                        phone: data.phone || '',
                        address: data.address || '',
                        city: data.city || '',
                        zip: data.zip || '',
                    });
                } else if (user.email) {
                    setShipping((prev) => ({
                        ...prev,
                        email: prev.email || user.email || '',
                    }));
                }
            });

        return () => {
            mounted = false;
        };
    }, [visible, user]);

    const resetAll = () => {
        setStep('shipping');
        setPayment({ cardNumber: '', cardName: '', expiry: '', cvv: '' });
    };

    const handleClose = () => {
        resetAll();
        onClose();
    };

    const validateShipping = () => {
        if (!shipping.fullName.trim()) return 'Please enter your full name';
        if (!shipping.email.includes('@')) return 'Please enter a valid email';
        if (shipping.phone.replace(/\D/g, '').length < 7) return 'Please enter a valid phone number';
        if (!shipping.address.trim()) return 'Please enter your address';
        if (!shipping.city.trim()) return 'Please enter your city';
        if (shipping.zip.replace(/\D/g, '').length < 4) return 'Please enter a valid ZIP';
        return null;
    };

    const validatePayment = () => {
        const digits = payment.cardNumber.replace(/\D/g, '');
        if (digits.length !== 16) return 'Card number must be 16 digits';
        if (!payment.cardName.trim()) return 'Please enter the name on card';
        if (!/^\d{2}\/\d{2}$/.test(payment.expiry)) return 'Expiry must be MM/YY';
        if (payment.cvv.replace(/\D/g, '').length !== 3) return 'CVV must be 3 digits';
        return null;
    };

    const goNext = () => {
        if (step === 'shipping') {
            const err = validateShipping();
            if (err) return Alert.alert('Check your details', err);
            setStep('payment');
        } else if (step === 'payment') {
            const err = validatePayment();
            if (err) return Alert.alert('Check your card', err);
            setStep('review');
        }
    };

    const goBack = () => {
        if (step === 'payment') setStep('shipping');
        else if (step === 'review') setStep('payment');
    };

    const placeOrder = async () => {
        const generatedOrderId = generateOrderId();

        if (isSupabaseConfigured && user) {
            setSubmitting(true);
            try {
                const { data: orderData, error: orderError } = await supabase
                    .from('orders')
                    .insert({
                        id: generatedOrderId,
                        user_id: user.id,
                        subtotal: Number(subtotal.toFixed(2)),
                        shipping_cost: SHIPPING_COST,
                        tax: Number(tax.toFixed(2)),
                        total: Number(total.toFixed(2)),
                        shipping_name: shipping.fullName.trim(),
                        shipping_email: shipping.email.trim(),
                        shipping_phone: shipping.phone.trim(),
                        shipping_address: shipping.address.trim(),
                        shipping_city: shipping.city.trim(),
                        shipping_zip: shipping.zip.trim(),
                    })
                    .select('id')
                    .single();

                if (orderError) throw orderError;

                const orderItems = cart.map(({ book, quantity }) => ({
                    order_id: orderData.id,
                    user_id: user.id,
                    book_id: book.id,
                    quantity,
                    unit_price: book.price,
                }));

                const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
                if (itemsError) throw itemsError;

                await supabase.from('profiles').upsert({
                    id: user.id,
                    full_name: shipping.fullName.trim(),
                    email: shipping.email.trim(),
                    phone: shipping.phone.trim(),
                    address: shipping.address.trim(),
                    city: shipping.city.trim(),
                    zip: shipping.zip.trim(),
                    updated_at: new Date().toISOString(),
                });

                onComplete(orderData.id, total);
                resetAll();
            } catch (err) {
                Alert.alert(
                    'Order failed',
                    err instanceof Error ? err.message : 'Could not save your order.'
                );
            } finally {
                setSubmitting(false);
            }
            return;
        }

        onComplete(generatedOrderId, total);
        resetAll();
    };

    const formatCardNumber = (v: string) => {
        const digits = v.replace(/\D/g, '').slice(0, 16);
        return digits.replace(/(.{4})/g, '$1 ').trim();
    };

    const formatExpiry = (v: string) => {
        const digits = v.replace(/\D/g, '').slice(0, 4);
        if (digits.length <= 2) return digits;
        return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
            <SafeAreaView
                style={[styles.safeArea, { backgroundColor: theme.background }]}
                edges={['top']}
            >
                {/* ── Header ── */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={step === 'shipping' ? handleClose : goBack}
                        style={styles.headerBtn}
                    >
                        <Ionicons
                            name={step === 'shipping' ? 'close' : 'arrow-back'}
                            size={22}
                            color={theme.textPrimary}
                        />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                        {step === 'shipping' ? 'Shipping' : step === 'payment' ? 'Payment' : 'Review'}
                    </Text>
                    <View style={styles.headerBtn} />
                </View>

                {/* ── Progress ── */}
                <View style={styles.progressRow}>
                    <ProgressDot
                        index={1}
                        label="Shipping"
                        active={step === 'shipping'}
                        done={step !== 'shipping'}
                    />
                    <View
                        style={[
                            styles.progressLine,
                            { backgroundColor: theme.border },
                            step !== 'shipping' && { backgroundColor: theme.success },
                        ]}
                    />
                    <ProgressDot
                        index={2}
                        label="Payment"
                        active={step === 'payment'}
                        done={step === 'review'}
                    />
                    <View
                        style={[
                            styles.progressLine,
                            { backgroundColor: theme.border },
                            step === 'review' && { backgroundColor: theme.success },
                        ]}
                    />
                    <ProgressDot
                        index={3}
                        label="Review"
                        active={step === 'review'}
                        done={false}
                    />
                </View>

                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {step === 'shipping' && (
                            <>
                                <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                                    Where should we send your books?
                                </Text>
                                <Field
                                    label="Full name"
                                    value={shipping.fullName}
                                    onChangeText={(v) => setShipping({ ...shipping, fullName: v })}
                                    placeholder="Jane Doe"
                                />
                                <Field
                                    label="Email"
                                    value={shipping.email}
                                    onChangeText={(v) => setShipping({ ...shipping, email: v })}
                                    placeholder="jane@example.com"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                                <Field
                                    label="Phone"
                                    value={shipping.phone}
                                    onChangeText={(v) => setShipping({ ...shipping, phone: v })}
                                    placeholder="+1 555 123 4567"
                                    keyboardType="phone-pad"
                                />
                                <Field
                                    label="Street address"
                                    value={shipping.address}
                                    onChangeText={(v) => setShipping({ ...shipping, address: v })}
                                    placeholder="123 Main St, Apt 4B"
                                />
                                <View style={styles.row}>
                                    <View style={{ flex: 2 }}>
                                        <Field
                                            label="City"
                                            value={shipping.city}
                                            onChangeText={(v) => setShipping({ ...shipping, city: v })}
                                            placeholder="New York"
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Field
                                            label="ZIP"
                                            value={shipping.zip}
                                            onChangeText={(v) => setShipping({ ...shipping, zip: v })}
                                            placeholder="10001"
                                            keyboardType="number-pad"
                                        />
                                    </View>
                                </View>
                            </>
                        )}

                        {step === 'payment' && (
                            <>
                                <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                                    Enter your card details
                                </Text>
                                <Field
                                    label="Card number"
                                    value={payment.cardNumber}
                                    onChangeText={(v) =>
                                        setPayment({ ...payment, cardNumber: formatCardNumber(v) })
                                    }
                                    placeholder="1234 5678 9012 3456"
                                    keyboardType="number-pad"
                                    maxLength={19}
                                />
                                <Field
                                    label="Name on card"
                                    value={payment.cardName}
                                    onChangeText={(v) => setPayment({ ...payment, cardName: v })}
                                    placeholder="JANE DOE"
                                    autoCapitalize="characters"
                                />
                                <View style={styles.row}>
                                    <View style={{ flex: 1 }}>
                                        <Field
                                            label="Expiry"
                                            value={payment.expiry}
                                            onChangeText={(v) =>
                                                setPayment({ ...payment, expiry: formatExpiry(v) })
                                            }
                                            placeholder="MM/YY"
                                            keyboardType="number-pad"
                                            maxLength={5}
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Field
                                            label="CVV"
                                            value={payment.cvv}
                                            onChangeText={(v) =>
                                                setPayment({ ...payment, cvv: v.replace(/\D/g, '').slice(0, 3) })
                                            }
                                            placeholder="123"
                                            keyboardType="number-pad"
                                            maxLength={3}
                                            secureTextEntry
                                        />
                                    </View>
                                </View>

                                <View style={styles.secureNote}>
                                    <Ionicons
                                        name="lock-closed-outline"
                                        size={14}
                                        color={theme.textSecondary}
                                    />
                                    <Text style={[styles.secureText, { color: theme.textSecondary }]}>
                                        Your payment info is encrypted and secure.
                                    </Text>
                                </View>
                            </>
                        )}

                        {step === 'review' && (
                            <>
                                <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                                    Review your order
                                </Text>

                                <View style={[styles.reviewSection, { backgroundColor: theme.surface }]}>
                                    <Text style={[styles.reviewLabel, { color: theme.textSecondary }]}>
                                        Shipping to
                                    </Text>
                                    <Text style={[styles.reviewText, { color: theme.textPrimary }]}>
                                        {shipping.fullName}
                                    </Text>
                                    <Text style={[styles.reviewSubtext, { color: theme.textSecondary }]}>
                                        {shipping.address}, {shipping.city} {shipping.zip}
                                    </Text>
                                    <Text style={[styles.reviewSubtext, { color: theme.textSecondary }]}>
                                        {shipping.email} · {shipping.phone}
                                    </Text>
                                </View>

                                <View style={[styles.reviewSection, { backgroundColor: theme.surface }]}>
                                    <Text style={[styles.reviewLabel, { color: theme.textSecondary }]}>
                                        Paying with
                                    </Text>
                                    <Text style={[styles.reviewText, { color: theme.textPrimary }]}>
                                        •••• •••• •••• {payment.cardNumber.replace(/\D/g, '').slice(-4)}
                                    </Text>
                                    <Text style={[styles.reviewSubtext, { color: theme.textSecondary }]}>
                                        Expires {payment.expiry}
                                    </Text>
                                </View>

                                <View style={[styles.reviewSection, { backgroundColor: theme.surface }]}>
                                    <Text style={[styles.reviewLabel, { color: theme.textSecondary }]}>
                                        Items ({totalCount})
                                    </Text>
                                    {cart.map(({ book, quantity }) => (
                                        <View key={book.id} style={styles.reviewItemRow}>
                                            <Text
                                                style={[styles.reviewItemTitle, { color: theme.textBody }]}
                                                numberOfLines={1}
                                            >
                                                {quantity} × {book.title}
                                            </Text>
                                            <Text style={[styles.reviewItemPrice, { color: theme.textPrimary }]}>
                                                ${(book.price * quantity).toFixed(2)}
                                            </Text>
                                        </View>
                                    ))}
                                </View>

                                <View style={[styles.totalsBox, { backgroundColor: theme.surface }]}>
                                    <TotalRow label="Subtotal" value={`$${subtotal.toFixed(2)}`} />
                                    <TotalRow label="Shipping" value={`$${SHIPPING_COST.toFixed(2)}`} />
                                    <TotalRow
                                        label={`Tax (${(TAX_RATE * 100).toFixed(0)}%)`}
                                        value={`$${tax.toFixed(2)}`}
                                    />
                                    <View style={[styles.totalDivider, { backgroundColor: theme.border }]} />
                                    <TotalRow label="Total" value={`$${total.toFixed(2)}`} bold />
                                </View>
                            </>
                        )}

                        <View style={{ height: 120 }} />
                    </ScrollView>

                    {/* ── Footer ── */}
                    <View
                        style={[
                            styles.footer,
                            { backgroundColor: theme.surface, borderTopColor: theme.border },
                        ]}
                    >
                        <View>
                            <Text style={[styles.footerLabel, { color: theme.textSecondary }]}>
                                {step === 'review' ? 'Total' : `Items · ${totalCount}`}
                            </Text>
                            <Text style={[styles.footerValue, { color: theme.textPrimary }]}>
                                ${step === 'review' ? total.toFixed(2) : subtotal.toFixed(2)}
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={[
                                styles.primaryBtn,
                                { backgroundColor: theme.primary, opacity: submitting ? 0.7 : 1 },
                            ]}
                            onPress={step === 'review' ? placeOrder : goNext}
                            activeOpacity={0.85}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator color={theme.background} />
                            ) : (
                                <>
                                    <Text style={[styles.primaryBtnText, { color: theme.background }]}>
                                        {step === 'review' ? 'Place Order' : 'Continue'}
                                    </Text>
                                    <Ionicons
                                        name={
                                            step === 'review'
                                                ? 'checkmark-circle-outline'
                                                : 'arrow-forward'
                                        }
                                        size={18}
                                        color={theme.background}
                                    />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </Modal>
    );
}

// ── Small components ──
function Field({
    label,
    ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
    const { theme } = useTheme();
    return (
        <View style={styles.fieldWrapper}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{label}</Text>
            <TextInput
                style={[
                    styles.fieldInput,
                    {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                    },
                ]}
                placeholderTextColor={theme.placeholder}
                {...props}
            />
        </View>
    );
}

function ProgressDot({
    index,
    label,
    active,
    done,
}: {
    index: number;
    label: string;
    active: boolean;
    done: boolean;
}) {
    const { theme } = useTheme();

    const bg = done ? theme.success : active ? theme.primary : theme.surface;
    const border = done ? theme.success : active ? theme.primary : theme.border;
    const textColor = done || active ? theme.background : theme.textSecondary;

    return (
        <View style={styles.progressDotWrapper}>
            <View style={[styles.progressDot, { backgroundColor: bg, borderColor: border }]}>
                {done ? (
                    <Ionicons name="checkmark" size={12} color={theme.background} />
                ) : (
                    <Text style={[styles.progressDotText, { color: textColor }]}>{index}</Text>
                )}
            </View>
            <Text
                style={[
                    styles.progressLabel,
                    { color: active || done ? theme.textPrimary : theme.textSecondary },
                ]}
            >
                {label}
            </Text>
        </View>
    );
}

function TotalRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
    const { theme } = useTheme();
    return (
        <View style={styles.totalRow}>
            <Text
                style={[
                    styles.totalLabel,
                    { color: bold ? theme.textPrimary : theme.textSecondary },
                    bold && styles.totalLabelBold,
                ]}
            >
                {label}
            </Text>
            <Text
                style={[styles.totalValue, { color: theme.textPrimary }, bold && styles.totalValueBold]}
            >
                {value}
            </Text>
        </View>
    );
}

// ── Styles (layout only, no colors) ──
const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    headerBtn: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700' },

    progressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 12,
    },
    progressDotWrapper: { alignItems: 'center', gap: 4 },
    progressDot: {
        width: 26,
        height: 26,
        borderRadius: 13,
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressDotText: { fontSize: 12, fontWeight: '700' },
    progressLabel: { fontSize: 10, fontWeight: '600' },
    progressLine: {
        flex: 1,
        height: 2,
        marginHorizontal: 4,
        marginBottom: 18,
    },

    scrollContent: { paddingHorizontal: 20, paddingTop: 8 },
    sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },

    fieldWrapper: { marginBottom: 14 },
    fieldLabel: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
    fieldInput: {
        height: 50,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 14,
        fontSize: 15,
    },
    row: { flexDirection: 'row', gap: 12 },

    secureNote: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 8,
        paddingHorizontal: 4,
    },
    secureText: { fontSize: 12 },

    reviewSection: { borderRadius: 14, padding: 16, marginBottom: 12 },
    reviewLabel: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
    },
    reviewText: { fontSize: 15, fontWeight: '600' },
    reviewSubtext: { fontSize: 13, marginTop: 2 },
    reviewItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 6,
        gap: 12,
    },
    reviewItemTitle: { flex: 1, fontSize: 13 },
    reviewItemPrice: { fontSize: 13, fontWeight: '600' },

    totalsBox: { borderRadius: 14, padding: 16, marginTop: 4 },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    totalLabel: { fontSize: 14 },
    totalLabelBold: { fontSize: 16, fontWeight: '700' },
    totalValue: { fontSize: 14, fontWeight: '600' },
    totalValueBold: { fontSize: 18, fontWeight: '700' },
    totalDivider: { height: 1, marginVertical: 8 },

    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: 28,
        borderTopWidth: 1,
    },
    footerLabel: { fontSize: 12 },
    footerValue: { fontSize: 20, fontWeight: '700', marginTop: 2 },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 24,
        height: 52,
        borderRadius: 14,
    },
    primaryBtnText: { fontSize: 15, fontWeight: '700' },
});