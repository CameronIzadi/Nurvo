import React from 'react';
import { StyleSheet, ViewStyle, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

type CardVariant = 'hero' | 'primary' | 'secondary' | 'utility';

interface CardProps {
  variant?: CardVariant;
  children: React.ReactNode;
  style?: ViewStyle;
  noPadding?: boolean;
}

// Static config for padding, border radius, and shadow intensity
const VARIANT_CONFIG: Record<CardVariant, {
  padding: number;
  borderRadius: number;
  elevation: number;
  shadowOpacity: number;
  shadowRadius: number;
}> = {
  hero: {
    padding: 24,
    borderRadius: 20,
    elevation: 12,
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  primary: {
    padding: 20,
    borderRadius: 18,
    elevation: 8,
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  secondary: {
    padding: 16,
    borderRadius: 14,
    elevation: 4,
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  utility: {
    padding: 12,
    borderRadius: 12,
    elevation: 2,
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
};

const Card: React.FC<CardProps> = ({
  variant = 'secondary',
  children,
  style,
  noPadding = false,
}) => {
  const { appColors, isDark } = useTheme();
  const config = VARIANT_CONFIG[variant];

  // Theme-aware gradients from appColors (supports light/dark mode)
  const variantGradients: Record<CardVariant, [string, string]> = {
    hero: appColors.heroGradient,
    primary: appColors.elevatedGradient,
    secondary: appColors.cardGradient,
    utility: [appColors.surface, appColors.surface] as [string, string],
  };

  // Shadow styles - more prominent in light mode, subtle in dark mode
  const shadowStyle: ViewStyle = Platform.select({
    ios: {
      shadowColor: isDark ? '#000000' : '#1a2744',
      shadowOffset: { width: 0, height: config.elevation / 2 },
      shadowOpacity: isDark ? config.shadowOpacity * 0.6 : config.shadowOpacity,
      shadowRadius: config.shadowRadius,
    },
    android: {
      elevation: isDark ? config.elevation * 0.5 : config.elevation,
    },
  }) || {};

  // Light mode gets a subtle border for definition against background
  const borderStyle: ViewStyle = isDark
    ? {}
    : {
        borderWidth: 1,
        borderColor: appColors.cardBorder,
      };

  return (
    <LinearGradient
      colors={variantGradients[variant]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        shadowStyle,
        borderStyle,
        {
          borderRadius: config.borderRadius,
          padding: noPadding ? 0 : config.padding,
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
});

export default React.memo(Card);
