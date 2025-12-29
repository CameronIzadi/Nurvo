import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetwork } from '../context/NetworkContext';
import { useTheme } from '../context/ThemeContext';

export default function OfflineBanner() {
  const { isOffline } = useNetwork();
  const { appColors } = useTheme();
  const insets = useSafeAreaInsets();

  if (!isOffline) {
    return null;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 6 }]}>
      <View style={[styles.banner, { backgroundColor: appColors.cardItemStrong, borderColor: appColors.border }]}>
        <Text style={[styles.text, { color: appColors.text }]}>
          You're offline. We'll sync changes once you're back online.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    zIndex: 50,
    paddingHorizontal: 16,
  },
  banner: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  text: {
    fontSize: 12,
  },
});
