import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import { UserProvider } from './src/context/UserContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { FoodyFindsProvider } from './src/context/FoodyFindsContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { OnboardingProvider } from './src/context/OnboardingContext';
import OfflineBanner from './src/components/OfflineBanner';
import RootNavigator from './src/navigation/RootNavigator';

function AppContent() {
  const { theme, navigationTheme, isDark } = useTheme();

  return (
    <PaperProvider theme={theme}>
      <NetworkProvider>
        <UserProvider>
          <OnboardingProvider>
            <FoodyFindsProvider>
              <NavigationContainer theme={navigationTheme}>
                <OfflineBanner />
                <RootNavigator />
                <StatusBar style={isDark ? 'light' : 'dark'} />
              </NavigationContainer>
            </FoodyFindsProvider>
          </OnboardingProvider>
        </UserProvider>
      </NetworkProvider>
    </PaperProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#13c8ec" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D0D0F',
  },
});
