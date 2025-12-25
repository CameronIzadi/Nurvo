import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

// Shared colors
const sharedColors = {
  primary: '#4CAF50',      // Green - health/fitness
  secondary: '#2196F3',    // Blue - trust/reliability
  tertiary: '#FF9800',     // Orange - energy/motivation
  error: '#F44336',
  onPrimary: '#FFFFFF',
  onSecondary: '#FFFFFF',
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...sharedColors,
    background: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceVariant: '#F5F5F5',
    onBackground: '#212121',
    onSurface: '#212121',
    onSurfaceVariant: '#757575',
    outline: '#E0E0E0',
    card: '#1A1A2E',        // Dark cards on light background
    cardText: '#FFFFFF',
  },
  roundness: 12,
  dark: false,
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...sharedColors,
    background: '#0D1B2A',
    surface: '#1B2838',
    surfaceVariant: '#243447',
    onBackground: '#FFFFFF',
    onSurface: '#FFFFFF',
    onSurfaceVariant: '#B0BEC5',
    outline: '#37474F',
    card: '#1B2838',
    cardText: '#FFFFFF',
  },
  roundness: 12,
  dark: true,
};

export type AppTheme = typeof lightTheme;

// Navigation theme for React Navigation
export const navigationLightTheme = {
  dark: false,
  colors: {
    primary: sharedColors.primary,
    background: lightTheme.colors.background,
    card: lightTheme.colors.surface,
    text: lightTheme.colors.onBackground,
    border: lightTheme.colors.outline,
    notification: sharedColors.error,
  },
};

export const navigationDarkTheme = {
  dark: true,
  colors: {
    primary: sharedColors.primary,
    background: darkTheme.colors.background,
    card: darkTheme.colors.surface,
    text: darkTheme.colors.onBackground,
    border: darkTheme.colors.outline,
    notification: sharedColors.error,
  },
};
