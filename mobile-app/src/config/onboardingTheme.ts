import { AppTheme } from './theme';
import { colors } from './designSystem';

export type OnboardingColors = {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  placeholder: string;
  accent: string;
  accentSoft: string;
  buttonDisabled: string;
  buttonEnabled: string;
  buttonTextDisabled: string;
  buttonTextEnabled: string;
};

export const getOnboardingColors = (theme: AppTheme): OnboardingColors => {
  const isDark = theme.dark;

  return {
    background: isDark ? colors.base.background : colors.baseLight.background,
    surface: isDark ? colors.base.surface : colors.baseLight.surface,
    surfaceAlt: isDark ? colors.base.surfaceAlt : colors.baseLight.surfaceAlt,
    border: isDark ? colors.base.border : colors.baseLight.border,
    text: isDark ? colors.text.primary : colors.textLight.primary,
    textMuted: isDark ? colors.text.muted : colors.textLight.muted,
    placeholder: isDark ? colors.text.soft : colors.textLight.soft,
    accent: colors.accent.primary,
    accentSoft: colors.accent.primarySoft,
    buttonDisabled: isDark ? colors.base.border : colors.baseLight.border,
    buttonEnabled: isDark ? colors.text.primary : colors.textLight.primary,
    buttonTextDisabled: isDark ? colors.text.soft : colors.textLight.soft,
    buttonTextEnabled: isDark ? colors.base.background : colors.baseLight.background,
  };
};
