import { BOOKS } from '@/data/books';
import {
    calculateCartSummary,
    filterBooks,
    SHIPPING_COST,
    validateAuthCredentials,
} from '@/utils/bookstore';

describe('Bookstore unit utilities', () => {
    describe('filterBooks', () => {
        it('returns all books when category is All and search query is empty', () => {
            const result = filterBooks(BOOKS, 'All', '', new Set());
            expect(result).toHaveLength(BOOKS.length);
        });

        it('filters books by genre category', () => {
            const result = filterBooks(BOOKS, 'Sci-Fi', '', new Set());
            expect(result.length).toBeGreaterThan(0);
            expect(result.every((b) => b.genre === 'Sci-Fi')).toBe(true);
        });

        it('filters books by Favorites set', () => {
            const favs = new Set(['1', '5']);
            const result = filterBooks(BOOKS, 'Favorites', '', favs);
            expect(result.map((b) => b.id)).toEqual(['1', '5']);
        });

        it('filters books by title or author case-insensitively', () => {
            const byTitle = filterBooks(BOOKS, 'All', 'dune', new Set());
            expect(byTitle).toHaveLength(1);
            expect(byTitle[0].title).toBe('Dune');

            const byAuthor = filterBooks(BOOKS, 'All', 'james clear', new Set());
            expect(byAuthor).toHaveLength(1);
            expect(byAuthor[0].title).toBe('Atomic Habits');
        });

        it('returns empty array when no books match search query', () => {
            const result = filterBooks(BOOKS, 'All', 'nonexistent-book-xyz', new Set());
            expect(result).toEqual([]);
        });
    });

    describe('calculateCartSummary', () => {
        it('returns zeros for an empty cart', () => {
            expect(calculateCartSummary([])).toEqual({
                subtotal: 0,
                shipping: 0,
                tax: 0,
                total: 0,
                itemCount: 0,
            });
        });

        it('calculates subtotal, shipping, 8% tax, total, and itemCount accurately', () => {
            const summary = calculateCartSummary([
                { book: BOOKS[0], quantity: 2 }, // 14.99 * 2 = 29.98
                { book: BOOKS[1], quantity: 1 }, // 16.50 * 1 = 16.50
            ]);
            // subtotal = 46.48, tax = 3.72, shipping = 4.99, total = 55.19
            expect(summary.subtotal).toBe(46.48);
            expect(summary.shipping).toBe(SHIPPING_COST);
            expect(summary.tax).toBe(3.72);
            expect(summary.total).toBe(55.19);
            expect(summary.itemCount).toBe(3);
        });
    });

    describe('validateAuthCredentials', () => {
        it('returns error for invalid email', () => {
            expect(validateAuthCredentials('invalid-email', 'secret123')).toBe(
                'Please enter a valid email address.'
            );
            expect(validateAuthCredentials('   ', 'secret123')).toBe(
                'Please enter a valid email address.'
            );
        });

        it('returns error for short password (< 6 chars)', () => {
            expect(validateAuthCredentials('user@example.com', '12345')).toBe(
                'Password must be at least 6 characters.'
            );
        });

        it('returns null for valid email and password', () => {
            expect(validateAuthCredentials('user@example.com', 'secret123')).toBeNull();
        });
    });
});
