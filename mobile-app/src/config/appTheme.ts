import { AppTheme } from './theme';

export type AppThemeTokens = {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  divider: string;
  text: string;
  textMuted: string;
  textSoft: string;
  textFaint: string;
  cardText: string;
  cardTextMuted: string;
  cardItem: string;
  cardItemAlt: string;
  cardItemStrong: string;
  cardGradient: string[];
  cardGradientStrong: string[];
};

export const getAppThemeTokens = (theme: AppTheme, isDark: boolean): AppThemeTokens => ({
  background: theme.colors.background,
  surface: theme.colors.surface,
  surfaceAlt: theme.colors.surfaceVariant,
  border: theme.colors.outline,
  divider: isDark ? 'rgba(255, 255, 255, 0.08)' : theme.colors.outline,
  text: theme.colors.onSurface,
  textMuted: isDark ? '#D6D6D6' : theme.colors.onSurface,
  textSoft: isDark ? '#B8B8B8' : theme.colors.onSurface,
  textFaint: isDark ? '#9A9A9A' : theme.colors.onSurface,
  cardText: isDark ? '#FFFFFF' : theme.colors.onSurface,
  cardTextMuted: isDark ? '#D6D6D6' : theme.colors.onSurface,
  cardItem: isDark ? '#1C1C1E' : theme.colors.surfaceVariant, // Cooler gray
  cardItemAlt: isDark ? '#2C2C2E' : theme.colors.surfaceVariant, // Cooler gray tone from iOS
  cardItemStrong: isDark ? '#3A3A3C' : theme.colors.surfaceVariant, // Cooler gray
  cardGradient: isDark ? [theme.colors.surface, theme.colors.surface] : [theme.colors.surface, theme.colors.surface],
  cardGradientStrong: isDark ? ['#2C2C2E', '#2C2C2E'] : [theme.colors.surface, theme.colors.surface], // Cooler gray tone from iOS
});
