import { AppTheme } from './theme';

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
    background: isDark ? '#000000' : '#FFFFFF',
    surface: isDark ? '#1C1C1E' : '#F2F2F7',
    surfaceAlt: isDark ? '#2C2C2E' : '#E5E5EA',
    border: isDark ? '#3A3A3C' : '#D1D1D6',
    text: isDark ? '#FFFFFF' : '#000000',
    textMuted: isDark ? '#8E8E93' : '#6E6E73',
    placeholder: isDark ? '#8E8E93' : '#C7C7CC',
    accent: theme.colors.primary,
    accentSoft: isDark ? 'rgba(19, 200, 236, 0.2)' : 'rgba(19, 200, 236, 0.15)',
    buttonDisabled: isDark ? '#3A3A3C' : '#E5E5EA',
    buttonEnabled: isDark ? '#FFFFFF' : '#000000',
    buttonTextDisabled: isDark ? '#8E8E93' : '#6E6E73',
    buttonTextEnabled: isDark ? '#000000' : '#FFFFFF',
  };
};
