import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface LeaderboardCardProps {
  rank: number | null;
  onPress: () => void;
  loading?: boolean;
}

const LeaderboardCard: React.FC<LeaderboardCardProps> = ({
  rank,
  onPress,
  loading = false,
}) => {
  const { appColors, isDark } = useTheme();

  const getRankDisplay = () => {
    if (loading || rank === null) return '--';
    return `#${rank}`;
  };

  const getRankSuffix = (n: number) => {
    if (n % 100 >= 11 && n % 100 <= 13) return 'th';
    switch (n % 10) {
      case 1: return 'st';
      case 2: return 'nd';
      case 3: return 'rd';
      default: return 'th';
    }
  };

  const getSubtitle = () => {
    if (loading || rank === null) return 'Tap to view';
    if (rank === 1) return 'You\'re in the lead!';
    if (rank <= 3) return 'Top 3!';
    if (rank <= 10) return 'Top 10';
    return 'See rankings';
  };

  // Warm tan/brown colors inspired by pic6
  const accentColor = '#C4A484'; // Warm tan
  const accentColorLight = '#E8D4B8';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.touchable}
    >
      <LinearGradient
        colors={appColors.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          !isDark && {
            borderWidth: 1,
            borderColor: appColors.cardBorder,
          },
        ]}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="trophy-outline"
              size={24}
              color={accentColor}
            />
          </View>

          <View style={styles.textContainer}>
            <Text
              variant="labelSmall"
              style={[styles.label, { color: appColors.textMuted }]}
            >
              LEADERBOARD
            </Text>
            <View style={styles.rankRow}>
              <Text
                variant="headlineMedium"
                style={[
                  styles.rank,
                  { color: appColors.cardText },
                  loading && { opacity: 0.5 },
                ]}
              >
                {getRankDisplay()}
              </Text>
              {rank !== null && !loading && (
                <Text
                  variant="bodySmall"
                  style={[styles.subtitle, { color: appColors.textMuted }]}
                >
                  {getSubtitle()}
                </Text>
              )}
            </View>
          </View>

          <MaterialCommunityIcons
            name="chevron-right"
            size={24}
            color={appColors.textMuted}
          />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {
    width: '100%',
  },
  card: {
    borderRadius: 18,
    padding: 20,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(196, 164, 132, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 2,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  rank: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    fontSize: 13,
  },
});

export default React.memo(LeaderboardCard);
