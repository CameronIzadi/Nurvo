import { MD3LightTheme, MD3DarkTheme, configureFonts } from 'react-native-paper';
import { colors, typography } from './designSystem';

// Configure fonts for React Native Paper
const fontConfig = {
  displayLarge: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.displayLarge.fontSize,
    lineHeight: typography.displayLarge.lineHeight,
    fontWeight: '700' as const,
    letterSpacing: 0,
  },
  displayMedium: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.displayMedium.fontSize,
    lineHeight: typography.displayMedium.lineHeight,
    fontWeight: '700' as const,
    letterSpacing: 0,
  },
  displaySmall: {
    fontFamily: typography.fonts.semiBold,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600' as const,
    letterSpacing: 0,
  },
  headlineLarge: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.headlineLarge.fontSize,
    lineHeight: typography.headlineLarge.lineHeight,
    fontWeight: '600' as const,
    letterSpacing: 0,
  },
  headlineMedium: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.headlineMedium.fontSize,
    lineHeight: typography.headlineMedium.lineHeight,
    fontWeight: '600' as const,
    letterSpacing: 0,
  },
  headlineSmall: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.headlineSmall.fontSize,
    lineHeight: typography.headlineSmall.lineHeight,
    fontWeight: '600' as const,
    letterSpacing: 0,
  },
  titleLarge: {
    fontFamily: typography.fonts.semiBold,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600' as const,
    letterSpacing: 0,
  },
  titleMedium: {
    fontFamily: typography.fonts.medium,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500' as const,
    letterSpacing: 0.15,
  },
  titleSmall: {
    fontFamily: typography.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
    letterSpacing: 0.1,
  },
  bodyLarge: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.bodyLarge.fontSize,
    lineHeight: typography.bodyLarge.lineHeight,
    fontWeight: '400' as const,
    letterSpacing: 0.15,
  },
  bodyMedium: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.bodyMedium.fontSize,
    lineHeight: typography.bodyMedium.lineHeight,
    fontWeight: '400' as const,
    letterSpacing: 0.25,
  },
  bodySmall: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.bodySmall.fontSize,
    lineHeight: typography.bodySmall.lineHeight,
    fontWeight: '400' as const,
    letterSpacing: 0.4,
  },
  labelLarge: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.labelLarge.fontSize,
    lineHeight: typography.labelLarge.lineHeight,
    fontWeight: '500' as const,
    letterSpacing: typography.labelLarge.letterSpacing,
  },
  labelMedium: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.labelMedium.fontSize,
    lineHeight: typography.labelMedium.lineHeight,
    fontWeight: '500' as const,
    letterSpacing: typography.labelMedium.letterSpacing,
  },
  labelSmall: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.labelSmall.fontSize,
    lineHeight: typography.labelSmall.lineHeight,
    fontWeight: '500' as const,
    letterSpacing: typography.labelSmall.letterSpacing,
  },
};

const fonts = configureFonts({ config: fontConfig });

export const lightTheme = {
  ...MD3LightTheme,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.accent.primary,
    secondary: colors.macros.carbs,
    tertiary: colors.macros.fat,
    error: colors.feedback.error,
    background: colors.baseLight.background,
    surface: colors.baseLight.surface,
    surfaceVariant: colors.baseLight.surfaceAlt,
    onPrimary: '#000000',
    onSecondary: '#FFFFFF',
    onBackground: colors.textLight.primary,
    onSurface: colors.textLight.primary,
    onSurfaceVariant: colors.textLight.muted,
    outline: colors.baseLight.border,
    // Custom colors
    inputBackground: colors.baseLight.surface,
    cardBackground: colors.baseLight.surface,
    textSecondary: colors.textLight.muted,
  },
  roundness: 12,
  dark: false,
};

export const darkTheme = {
  ...MD3DarkTheme,
  fonts,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colors.accent.primary,
    secondary: colors.macros.carbs,
    tertiary: colors.macros.fat,
    error: colors.feedback.error,
    background: colors.base.background,
    surface: colors.base.surface,
    surfaceVariant: colors.base.surfaceAlt,
    onPrimary: '#000000',
    onSecondary: '#FFFFFF',
    onBackground: colors.text.primary,
    onSurface: colors.text.primary,
    onSurfaceVariant: colors.text.muted,
    outline: colors.base.border,
    // Custom colors
    inputBackground: colors.base.surfaceAlt,
    cardBackground: colors.base.surface,
    textSecondary: colors.text.muted,
  },
  roundness: 12,
  dark: true,
};

export type AppTheme = typeof lightTheme;

// Navigation theme for React Navigation
export const navigationLightTheme = {
  dark: false,
  colors: {
    primary: colors.accent.primary,
    background: colors.baseLight.background,
    card: colors.baseLight.surface,
    text: colors.textLight.primary,
    border: colors.baseLight.border,
    notification: colors.feedback.error,
  },
};

export const navigationDarkTheme = {
  dark: true,
  colors: {
    primary: colors.accent.primary,
    background: colors.base.background,
    card: colors.base.surface,
    text: colors.text.primary,
    border: colors.base.border,
    notification: colors.feedback.error,
  },
};
