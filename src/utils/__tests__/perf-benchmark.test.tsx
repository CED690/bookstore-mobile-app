import React, { useMemo, useState } from 'react';
import { Button, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@/context/theme-context';
import { BookCard } from '@/components/book-card';
import { BOOKS } from '@/data/books';
import { filterBooks } from '@/utils/bookstore';

describe('Performance optimization measurements', () => {
    it('measures React.memo preventing BookCard re-renders on unrelated parent state updates', async () => {
        let memoCardRenders = 0;
        const onPress = jest.fn();
        const onToggleFavorite = jest.fn();
        const book = BOOKS[0];

        const TrackedBookCard = React.memo(function TrackedBookCard({
            isFavorite,
        }: {
            isFavorite: boolean;
        }) {
            memoCardRenders += 1;
            return (
                <BookCard
                    book={book}
                    onPress={onPress}
                    isFavorite={isFavorite}
                    onToggleFavorite={onToggleFavorite}
                    index={0}
                />
            );
        });

        function ParentHarness() {
            const [toastCount, setToastCount] = useState(0);
            return (
                <ThemeProvider>
                    <View>
                        <Button
                            title={`Trigger ${toastCount}`}
                            onPress={() => setToastCount((c) => c + 1)}
                        />
                        <TrackedBookCard isFavorite={false} />
                    </View>
                </ThemeProvider>
            );
        }

        await render(<ParentHarness />);
        expect(memoCardRenders).toBe(1);

        // Simulate 10 unrelated parent state updates (e.g., toast/modal toggles)
        for (let i = 0; i < 10; i++) {
            await fireEvent.press(screen.getByText(`Trigger ${i}`));
        }

        // Without React.memo, card would render 11 times (1 initial + 10 parent updates).
        // With React.memo + stable callbacks, it stays at 1 render.
        expect(memoCardRenders).toBe(1);
    });

    it('measures useMemo avoiding repeated filterBooks recomputations', async () => {
        let filterCalls = 0;
        const favs = new Set<string>(['1', '5']);

        function MemoHarness() {
            const [unrelated, setUnrelated] = useState(0);
            const filtered = useMemo(() => {
                filterCalls += 1;
                return filterBooks(BOOKS, 'Sci-Fi', '', favs);
            }, []);

            return (
                <View>
                    <Button
                        title={`Count ${filtered.length} - ${unrelated}`}
                        onPress={() => setUnrelated((c) => c + 1)}
                    />
                </View>
            );
        }

        await render(<MemoHarness />);
        expect(filterCalls).toBe(1);

        for (let i = 0; i < 20; i++) {
            await fireEvent.press(screen.getByText(`Count 4 - ${i}`));
        }

        // Without useMemo, filterBooks runs 21 times; with useMemo it runs once.
        expect(filterCalls).toBe(1);
    });
});
