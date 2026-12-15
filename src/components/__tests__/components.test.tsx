import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@/context/theme-context';
import { BookCard } from '@/components/book-card';
import { SearchBar } from '@/components/search-bar';
import { CategoryChips } from '@/components/category-chips';
import { BOOKS } from '@/data/books';

async function renderWithTheme(ui: React.ReactElement) {
    return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('BookStore UI components', () => {
    it('renders BookCard with title, author, price, and handles press', async () => {
        const book = BOOKS[0];
        const onPress = jest.fn();
        const onToggleFavorite = jest.fn();

        await renderWithTheme(
            <BookCard
                book={book}
                onPress={onPress}
                isFavorite={false}
                onToggleFavorite={onToggleFavorite}
                index={0}
            />
        );

        expect(screen.getByText(book.title)).toBeTruthy();
        expect(screen.getByText(book.author)).toBeTruthy();
        expect(screen.getByText(`$${book.price.toFixed(2)}`)).toBeTruthy();

        fireEvent.press(screen.getByText(book.title));
        expect(onPress).toHaveBeenCalledWith(book);
    });

    it('calls onChangeText when typing in SearchBar', async () => {
        const onChangeText = jest.fn();
        await renderWithTheme(
            <SearchBar value="" onChangeText={onChangeText} placeholder="Search books..." />
        );

        fireEvent.changeText(screen.getByPlaceholderText('Search books...'), 'Dune');
        expect(onChangeText).toHaveBeenCalledWith('Dune');
    });

    it('renders CategoryChips and invokes onSelect on press', async () => {
        const onSelect = jest.fn();
        const categories = ['All', 'Fiction', 'Sci-Fi'];

        await renderWithTheme(
            <CategoryChips categories={categories} selected="All" onSelect={onSelect} />
        );

        fireEvent.press(screen.getByText('Sci-Fi'));
        expect(onSelect).toHaveBeenCalledWith('Sci-Fi');
    });
});
