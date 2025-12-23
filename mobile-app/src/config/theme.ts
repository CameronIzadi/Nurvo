import { MD3LightTheme } from 'react-native-paper';

export const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#4CAF50',      // Green - health/fitness
    secondary: '#2196F3',    // Blue - trust/reliability
    tertiary: '#FF9800',     // Orange - energy/motivation
    error: '#F44336',
    background: '#FAFAFA',
    surface: '#FFFFFF',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
    onBackground: '#212121',
    onSurface: '#212121',
  },
  roundness: 12,
};

export type AppTheme = typeof theme;
