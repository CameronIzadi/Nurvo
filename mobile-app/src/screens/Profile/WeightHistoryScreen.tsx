import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';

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

  const cardGradient = appColors.cardGradient;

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
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="chart-line" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: appColors.cardText }]}>
            Weight History
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: appColors.textSoft }]}>
            Track your progress over time
          </Text>
        </LinearGradient>

        {/* Current Weight Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.currentCard}
        >
          <View style={styles.currentHeader}>
            <Text variant="labelMedium" style={[styles.currentLabel, { color: appColors.textSoft }]}>
              CURRENT WEIGHT
            </Text>
            <MaterialCommunityIcons
              name={isLosingWeight ? 'trending-down' : 'trending-up'}
              size={20}
              color="#13c8ec"
            />
          </View>
          <Text variant="displayMedium" style={[styles.currentWeight, { color: appColors.cardText }]}>
            {currentWeight}
            <Text variant="titleLarge" style={[styles.currentUnit, { color: appColors.textMuted }]}> lbs</Text>
          </Text>
        </LinearGradient>

        {/* History Entries */}
        {entries.length > 0 ? (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.historyCard}
          >
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="history" size={22} color="#FFC107" />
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
                <Text variant="titleMedium" style={styles.entryWeight}>
                  {formatWeight(entry.weight_kg)}
                </Text>
              </View>
            ))}
          </LinearGradient>
        ) : (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="chart-line-variant" size={64} color="#546E7A" />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: appColors.cardText }]}>
              No History Yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              Your weight tracking history will appear here as you log meals and track progress.
            </Text>
          </LinearGradient>
        )}

        {/* Info Card */}
        <LinearGradient
          colors={['#1E3A5F', '#2A4A6F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color="#64B5F6" />
            <Text variant="labelMedium" style={[styles.infoCardBadge, { color: theme.colors.primary }]}>
              HOW IT WORKS
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.infoCardText, { color: appColors.textSoft }]}>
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
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#90A4AE',
  },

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
    color: '#78909C',
    fontWeight: '700',
    letterSpacing: 1,
  },
  currentWeight: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },
  currentUnit: {
    color: '#B0BEC5',
  },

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
    color: '#E8EEF2',
    fontWeight: 'bold',
  },
  entryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  entryLeft: {
    flex: 1,
  },
  entryDate: {
    color: '#E8EEF2',
    marginBottom: 4,
  },
  entryChange: {
    color: '#78909C',
  },
  entryWeight: {
    color: '#13c8ec',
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
    color: '#E8EEF2',
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    color: '#90A4AE',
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
    color: '#64B5F6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoCardText: {
    color: '#90CAF9',
    lineHeight: 20,
  },
});
