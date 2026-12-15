import { Book } from '@/types/book';

export const SHIPPING_COST = 4.99;
export const TAX_RATE = 0.08;

export interface CartEntry {
    book: Book;
    quantity: number;
}

/**
 * Filters books by selected category (including 'All' and 'Favorites') and search query.
 */
export function filterBooks(
    books: Book[],
    selectedCategory: string,
    searchQuery: string,
    favoriteIds: Set<string>
): Book[] {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
        const matchesCategory =
            selectedCategory === 'All' ||
            (selectedCategory === 'Favorites'
                ? favoriteIds.has(book.id)
                : book.genre === selectedCategory);
        const matchesSearch =
            normalizedQuery.length === 0 ||
            book.title.toLowerCase().includes(normalizedQuery) ||
            book.author.toLowerCase().includes(normalizedQuery);
        return matchesCategory && matchesSearch;
    });
}

/**
 * Calculates cart subtotal, shipping, tax, total, and item count.
 */
export function calculateCartSummary(cart: CartEntry[]) {
    const subtotal = cart.reduce((sum, item) => sum + item.book.price * item.quantity, 0);
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const shipping = cart.length > 0 ? SHIPPING_COST : 0;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + shipping + tax;

    return {
        subtotal: Number(subtotal.toFixed(2)),
        shipping: Number(shipping.toFixed(2)),
        tax: Number(tax.toFixed(2)),
        total: Number(total.toFixed(2)),
        itemCount,
    };
}

/**
 * Validates sign-in / sign-up credentials before calling Supabase Auth.
 */
export function validateAuthCredentials(email: string, password: string): string | null {
    if (!email.trim() || !email.includes('@')) {
        return 'Please enter a valid email address.';
    }
    if (password.length < 6) {
        return 'Password must be at least 6 characters.';
    }
    return null;
}
