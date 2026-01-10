import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { Card } from '../../components';

type WeightEntry = {
  date: string;
  weight_kg: number;
  projected_change: number;
};

export default function WeightHistoryScreen() {
  const { theme, appColors } = useTheme();
  const { user } = useUser();
  const [entries, setEntries] = useState<WeightEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeightHistory = async () => {
      try {
        // Mock data for now - replace with actual API call
        // const response = await api.getWeightHistory();
        setEntries([]);
      } catch (err) {
        console.error('Failed to fetch weight history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchWeightHistory();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatWeight = (kg: number) => {
    const lbs = Math.round(kg * 2.205);
    return `${lbs} lbs`;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading weight history...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentWeight = user?.profile?.weight_kg ? Math.round(user.profile.weight_kg * 2.205) : 0;
  const isLosingWeight = user?.profile?.goal === 'lose_weight';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <Card variant="hero" style={styles.headerCard}>
          <MaterialCommunityIcons name="chart-line" size={48} color={appColors.primary} />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: appColors.cardText }]}>
            Weight History
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: appColors.textSoft }]}>
            Track your progress over time
          </Text>
        </Card>

        {/* Current Weight Card */}
        <Card variant="primary" style={styles.currentCard}>
          <View style={styles.currentHeader}>
            <Text variant="labelMedium" style={[styles.currentLabel, { color: appColors.textSoft }]}>
              CURRENT WEIGHT
            </Text>
            <MaterialCommunityIcons
              name={isLosingWeight ? 'trending-down' : 'trending-up'}
              size={20}
              color={appColors.primary}
            />
          </View>
          <Text variant="displayMedium" style={[styles.currentWeight, { color: appColors.cardText }]}>
            {currentWeight}
            <Text variant="titleLarge" style={[styles.currentUnit, { color: appColors.textMuted }]}> lbs</Text>
          </Text>
        </Card>

        {/* History Entries */}
        {entries.length > 0 ? (
          <Card variant="primary" style={styles.historyCard}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="history" size={22} color={appColors.warning} />
              <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
                Past Entries
              </Text>
            </View>
            {entries.map((entry, index) => (
              <View
                key={`${entry.date}-${index}`}
                style={[styles.entryRow, { borderBottomColor: appColors.divider }]}
              >
                <View style={styles.entryLeft}>
                  <Text variant="bodyLarge" style={[styles.entryDate, { color: appColors.cardText }]}>
                    {formatDate(entry.date)}
                  </Text>
                  <Text variant="bodySmall" style={[styles.entryChange, { color: appColors.textSoft }]}>
                    {entry.projected_change > 0 ? '+' : ''}
                    {entry.projected_change.toFixed(1)} lbs projected
                  </Text>
                </View>
                <Text variant="titleMedium" style={[styles.entryWeight, { color: appColors.primary }]}>
                  {formatWeight(entry.weight_kg)}
                </Text>
              </View>
            ))}
          </Card>
        ) : (
          <Card variant="hero" style={styles.emptyCard}>
            <MaterialCommunityIcons name="chart-line-variant" size={64} color={appColors.textMuted} />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: appColors.cardText }]}>
              No History Yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              Your weight tracking history will appear here as you log meals and track progress.
            </Text>
          </Card>
        )}

        {/* Info Card */}
        <LinearGradient
          colors={appColors.aiGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color={appColors.primary} />
            <Text variant="labelMedium" style={[styles.infoCardBadge, { color: appColors.primary }]}>
              HOW IT WORKS
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.infoCardText, { color: appColors.cardText }]}>
            Weight projections are calculated based on your calorie intake, activity level, and metabolic rate. Actual results may vary.
          </Text>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },

  // Header Card
  headerCard: {
    padding: 32,
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {},

  // Current Weight Card
  currentCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  currentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  currentLabel: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  currentWeight: {
    fontWeight: 'bold',
  },
  currentUnit: {},

  // History Card
  historyCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: 'bold',
  },
  entryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  entryLeft: {
    flex: 1,
  },
  entryDate: {
    marginBottom: 4,
  },
  entryChange: {},
  entryWeight: {
    fontWeight: '600',
  },

  // Empty State
  emptyCard: {
    padding: 48,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    textAlign: 'center',
    lineHeight: 20,
  },

  // Info Card
  infoCard: {
    padding: 20,
    borderRadius: 20,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoCardBadge: {
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoCardText: {
    lineHeight: 20,
  },
});
