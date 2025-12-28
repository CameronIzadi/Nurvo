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
    background: '#F4F4F4',
    surface: '#FFFFFF',
    surfaceVariant: '#F4F4F4',
    onPrimary: '#000000',
    onSecondary: '#FFFFFF',
    onBackground: '#000000',
    onSurface: '#000000',
    onSurfaceVariant: '#000000',
    outline: '#E0E0E0',
    // Custom colors
    inputBackground: '#FFFFFF',
    cardBackground: '#FFFFFF',
    textSecondary: '#000000',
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
    background: '#1F1F21',
    surface: '#2C2C2E', // Cooler gray tone from iOS
    surfaceVariant: '#1C1C1E', // Cooler gray
    onPrimary: '#000000',
    onSecondary: '#FFFFFF',
    onBackground: '#FFFFFF',
    onSurface: '#FFFFFF',
    onSurfaceVariant: '#FFFFFF',
    outline: '#3A3A3C', // Cooler gray
    // Custom colors
    inputBackground: '#1C1C1E', // Cooler gray
    cardBackground: '#2C2C2E', // Cooler gray tone from iOS
    textSecondary: '#FFFFFF',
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
