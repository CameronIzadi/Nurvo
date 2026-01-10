import { AppTheme } from './theme';
import {
  AppThemeTokens,
  getDarkThemeTokens,
  getLightThemeTokens
} from './designSystem';

// Re-export for backward compatibility
export type { AppThemeTokens };

export const getAppThemeTokens = (_theme: AppTheme, isDark: boolean): AppThemeTokens => {
  return isDark ? getDarkThemeTokens() : getLightThemeTokens();
};
