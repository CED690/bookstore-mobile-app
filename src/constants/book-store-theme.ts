export const LightColors = {
    background: '#F8F9FD',
    surface: '#FFFFFF',
    surfaceAlt: '#EEF0F7',
    primary: '#1A1A2E',
    textPrimary: '#1A1A2E',
    textSecondary: '#8E8EA0',
    textBody: '#5A5A72',
    border: '#EAEAF2',
    accent: '#FF4D6D',
    star: '#F5A623',
    placeholder: '#8E8EA0',
    success: '#22A06B',
    overlay: 'rgba(26,26,46,0.55)',
    divider: '#EAEAF2',
};

export const DarkColors = {
    background: '#0F0F1A',
    surface: '#1C1C2E',
    surfaceAlt: '#16162400',
    primary: '#E8E8F5',
    textPrimary: '#F2F2F8',
    textSecondary: '#8E8EA0',
    textBody: '#B5B5C9',
    border: '#2A2A3E',
    accent: '#FF4D6D',
    star: '#F5A623',
    placeholder: '#6A6A82',
    success: '#22A06B',
    overlay: 'rgba(0,0,0,0.7)',
    divider: '#2A2A3E',
};

export type BookStoreTheme = typeof LightColors;

export const BookStoreColors = LightColors; // legacy fallback

export const BookStoreSpacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
};