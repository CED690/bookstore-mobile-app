jest.mock('@expo/vector-icons', () => {
    const React = require('react');
    const { Text } = require('react-native');
    return {
        Ionicons: ({ name, ...props }: { name: string }) => React.createElement(Text, props, name),
    };
});

jest.mock('expo-sqlite/localStorage/install', () => {});

jest.mock('react-native-safe-area-context', () => {
    const React = require('react');
    const { View } = require('react-native');
    return {
        SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
            React.createElement(View, props, children),
        SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
        useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    };
});
