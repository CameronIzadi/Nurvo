import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme, Animated, View, StyleSheet } from 'react-native';
import { lightTheme, darkTheme, navigationLightTheme, navigationDarkTheme, AppTheme } from '../config/theme';
import { AppThemeTokens, getAppThemeTokens } from '../config/appTheme';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: AppTheme;
  navigationTheme: typeof navigationLightTheme;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  appColors: AppThemeTokens;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'ophem_theme_mode';
const getIsDarkForMode = (mode: ThemeMode, systemColorScheme: string | null) =>
  mode === 'dark' || (mode === 'system' && systemColorScheme === 'dark');

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [activeIsDark, setActiveIsDark] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const [overlayColor, setOverlayColor] = useState<string | null>(null);
  const isTransitioning = useRef(false);

  // Load saved theme preference on mount
  useEffect(() => {
    loadThemePreference();
  }, []);

  const loadThemePreference = async () => {
    try {
      const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      const resolvedMode =
        savedMode && ['light', 'dark', 'system'].includes(savedMode) ? (savedMode as ThemeMode) : 'system';
      setThemeModeState(resolvedMode);
      setActiveIsDark(getIsDarkForMode(resolvedMode, systemColorScheme));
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

  const desiredIsDark = getIsDarkForMode(themeMode, systemColorScheme);

  const theme = activeIsDark ? darkTheme : lightTheme;
  const navigationTheme = activeIsDark ? navigationDarkTheme : navigationLightTheme;
  const appColors = getAppThemeTokens(theme, activeIsDark);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }
    if (desiredIsDark === activeIsDark || isTransitioning.current) {
      return;
    }

    isTransitioning.current = true;
    setOverlayColor(theme.colors.background);
    overlayOpacity.setValue(0);

    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setActiveIsDark(desiredIsDark);
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setOverlayColor(null);
        isTransitioning.current = false;
      });
    });
  }, [activeIsDark, desiredIsDark, isLoaded, overlayOpacity, theme.colors.background]);

  // Don't render until theme is loaded to prevent flash
  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        navigationTheme,
        isDark: activeIsDark,
        themeMode,
        setThemeMode,
        appColors,
      }}
    >
      <View style={styles.container}>
        {children}
        {overlayColor ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor, opacity: overlayOpacity }]}
          />
        ) : null}
      </View>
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
