import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';

export default function FoodyFindsScreen() {
  const { theme, appColors } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]}>
      <View style={styles.content}>
        <LinearGradient
          colors={appColors.cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <MaterialCommunityIcons name="map-marker-radius" size={64} color={theme.colors.primary} />
          <Text variant="headlineSmall" style={[styles.title, { color: appColors.cardText }]}>
            Foody Finds
          </Text>
          <Text variant="bodyMedium" style={[styles.subtitle, { color: appColors.textMuted }]}>
            Discover restaurants nearby that match your nutrition goals
          </Text>
          <View style={[styles.badge, { backgroundColor: appColors.surface }]}>
            <Text style={[styles.badgeText, { color: appColors.text }]}>PRO FEATURE</Text>
          </View>
        </LinearGradient>

        <Text
          variant="bodySmall"
          style={[styles.comingSoon, { color: appColors.textMuted }]}
        >
          Coming Soon
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  title: {
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 22,
  },
  badge: {
    marginTop: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontWeight: '600',
    fontSize: 12,
  },
  comingSoon: {
    marginTop: 24,
    fontStyle: 'italic',
  },
});
