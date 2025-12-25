import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

// Design tokens from mockup
const colors = {
  // Primary cyan from mockup
  primary: '#13c8ec',
  primaryDark: '#0ea5c7',

  // Secondary colors
  secondary: '#9C27B0', // Purple for carbs
  tertiary: '#FF9800',  // Orange for fats/energy

  // Status colors
  error: '#F44336',
  warning: '#FFC107',
  success: '#4CAF50',
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    secondary: colors.secondary,
    tertiary: colors.tertiary,
    error: colors.error,
    background: '#f6f8f8',
    surface: '#FFFFFF',
    surfaceVariant: '#F5F5F5',
    onPrimary: '#000000',
    onSecondary: '#FFFFFF',
    onBackground: '#212121',
    onSurface: '#212121',
    onSurfaceVariant: '#757575',
    outline: '#E0E0E0',
    // Custom colors
    inputBackground: '#FFFFFF',
    cardBackground: '#FFFFFF',
    textSecondary: '#757575',
  },
  roundness: 12,
  dark: false,
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colors.primary,
    secondary: colors.secondary,
    tertiary: colors.tertiary,
    error: colors.error,
    background: '#101f22',
    surface: '#192f33',
    surfaceVariant: '#234248',
    onPrimary: '#000000',
    onSecondary: '#FFFFFF',
    onBackground: '#FFFFFF',
    onSurface: '#FFFFFF',
    onSurfaceVariant: '#92c0c9',
    outline: '#37474F',
    // Custom colors
    inputBackground: '#234248',
    cardBackground: '#1a2c30',
    textSecondary: '#92c0c9',
  },
  roundness: 12,
  dark: true,
};

export type AppTheme = typeof lightTheme;

// Navigation theme for React Navigation
export const navigationLightTheme = {
  dark: false,
  colors: {
    primary: colors.primary,
    background: lightTheme.colors.background,
    card: lightTheme.colors.surface,
    text: lightTheme.colors.onBackground,
    border: lightTheme.colors.outline,
    notification: colors.error,
  },
};

export const navigationDarkTheme = {
  dark: true,
  colors: {
    primary: colors.primary,
    background: darkTheme.colors.background,
    card: darkTheme.colors.surface,
    text: darkTheme.colors.onBackground,
    border: darkTheme.colors.outline,
    notification: colors.error,
  },
};
