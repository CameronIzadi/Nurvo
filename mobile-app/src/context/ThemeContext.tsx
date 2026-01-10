import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import { lightTheme, darkTheme, navigationLightTheme, navigationDarkTheme, AppTheme } from '../config/theme';
import { AppThemeTokens, getAppThemeTokens } from '../config/appTheme';
import { colors } from '../config/designSystem';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: AppTheme;
  navigationTheme: typeof navigationLightTheme;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  appColors: AppThemeTokens;
  themeProgress: SharedValue<number>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'ophem_theme_mode';
const TRANSITION_DURATION = 350;

const getIsDarkForMode = (mode: ThemeMode, systemColorScheme: string | null) =>
  mode === 'dark' || (mode === 'system' && systemColorScheme === 'dark');

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // Animation progress: 0 = light, 1 = dark
  const progress = useSharedValue(0);

  // Load saved theme preference on mount
  useEffect(() => {
    loadThemePreference();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadThemePreference = async () => {
    try {
      const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      const resolvedMode =
        savedMode && ['light', 'dark', 'system'].includes(savedMode) ? (savedMode as ThemeMode) : 'system';
      setThemeModeState(resolvedMode);
      // Set initial progress without animation
      const initialIsDark = getIsDarkForMode(resolvedMode, systemColorScheme ?? null);
      progress.value = initialIsDark ? 1 : 0;
    } catch (error) {
      console.error('Error loading theme preference:', error);
    } finally {
      setIsLoaded(true);
    }
  };

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  // Compute isDark from current state
  const isDark = getIsDarkForMode(themeMode, systemColorScheme ?? null);

  // Animate progress when isDark changes
  useEffect(() => {
    if (!isLoaded) return;
    progress.value = withTiming(isDark ? 1 : 0, {
      duration: TRANSITION_DURATION,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    });
  }, [isDark, isLoaded, progress]);

  const theme = isDark ? darkTheme : lightTheme;
  const navigationTheme = isDark ? navigationDarkTheme : navigationLightTheme;
  const appColors = getAppThemeTokens(theme, isDark);

  // Animated background style for smooth transition
  const animatedBackgroundStyle = useAnimatedStyle(() => {
    return {
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        [colors.baseLight.background, colors.base.background]
      ),
    };
  });

  // Don't render until theme is loaded to prevent flash
  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        navigationTheme,
        isDark,
        themeMode,
        setThemeMode,
        appColors,
        themeProgress: progress,
      }}
    >
      <Animated.View style={[styles.container, animatedBackgroundStyle]}>
        {children}
      </Animated.View>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

/**
 * Hook to get animated background style for smooth theme transitions.
 * Use this on screen containers instead of static backgroundColor.
 */
export function useAnimatedBackground(): ViewStyle {
  const { themeProgress } = useTheme();

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      backgroundColor: interpolateColor(
        themeProgress.value,
        [0, 1],
        [colors.baseLight.background, colors.base.background]
      ),
    };
  });

  return animatedStyle as unknown as ViewStyle;
}

/**
 * Hook to get animated surface/card background style.
 */
export function useAnimatedSurface(): ViewStyle {
  const { themeProgress } = useTheme();

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      backgroundColor: interpolateColor(
        themeProgress.value,
        [0, 1],
        [colors.baseLight.surface, colors.base.surface]
      ),
    };
  });

  return animatedStyle as unknown as ViewStyle;
}
