export const lightTheme = {
    primary: '#6200EE', // Deep Purple
    secondary: '#FF9100', // Orange
    background: '#F5F5F5',
    surface: '#FFFFFF',
    error: '#B00020',
    textPrimary: '#000000',
    textSecondary: '#666666',
    white: '#FFFFFF',
    border: '#E0E0E0',
    placeholder: '#9E9E9E',
    inputBackground: '#FFFFFF',
    statusBarStyle: 'dark-content',
};

export const darkTheme = {
    primary: '#BB86FC', // Lighter Purple for dark mode
    secondary: '#FFB74D', // Lighter Orange
    background: '#121212', // Very dark grey
    surface: '#1E1E1E', // Slightly lighter grey for cards
    error: '#CF6679',
    textPrimary: '#FFFFFF',
    textSecondary: '#B0B0B0',
    white: '#FFFFFF', // Keep white for specific UI elements that need it
    border: '#333333',
    placeholder: '#666666',
    inputBackground: '#2C2C2C',
    statusBarStyle: 'light-content',
};

// Default export for backward compatibility during refactor (pointing to lightTheme)
export const colors = lightTheme;
