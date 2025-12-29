import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import { UserProvider } from './src/context/UserContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { FoodyFindsProvider } from './src/context/FoodyFindsContext';
import { NetworkProvider } from './src/context/NetworkContext';
import OfflineBanner from './src/components/OfflineBanner';
import RootNavigator from './src/navigation/RootNavigator';

function AppContent() {
  const { theme, navigationTheme, isDark } = useTheme();

  return (
    <PaperProvider theme={theme}>
      <NetworkProvider>
        <UserProvider>
          <FoodyFindsProvider>
            <NavigationContainer theme={navigationTheme}>
              <OfflineBanner />
              <RootNavigator />
              <StatusBar style={isDark ? 'light' : 'dark'} />
            </NavigationContainer>
          </FoodyFindsProvider>
        </UserProvider>
      </NetworkProvider>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
