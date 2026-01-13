import React from 'react';
import { StyleSheet, View, Image } from 'react-native';
import { Text } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import type { LeaderboardEntry, LeaderboardMode } from '../types/leaderboard';

interface FriendsRankingCardProps {
  friends: LeaderboardEntry[];
  userData: LeaderboardEntry;
  mode: LeaderboardMode;
  loading?: boolean;
}

const FriendsRankingCard: React.FC<FriendsRankingCardProps> = ({
  friends,
  userData,
  mode,
  loading = false,
}) => {
  const { appColors, isDark } = useTheme();

  // Combine user with friends and sort by rank
  const allEntries = [
    { ...userData, is_current_user: true },
    ...friends.map(f => ({ ...f, is_current_user: false })),
  ].sort((a, b) => a.rank - b.rank);

  const formatValue = (entry: LeaderboardEntry) => {
    if (mode === 'weight') {
      const change = entry.weight_change_kg || 0;
      const changeLbs = change * 2.20462;
      const sign = changeLbs >= 0 ? '+' : '';
      return `${sign}${changeLbs.toFixed(1)} lbs`;
    } else {
      return `${entry.current_streak || 0} days`;
    }
  };

  const getInitials = (name: string | undefined) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Warm tan/brown accent colors from pic6
  const accentColor = '#C4A484';
  const goldColor = '#D4AF37';
  const silverColor = '#A0A0A0';
  const bronzeColor = '#CD7F32';

  const getRankColor = (rank: number) => {
    if (rank === 1) return goldColor;
    if (rank === 2) return silverColor;
    if (rank === 3) return bronzeColor;
    return appColors.textMuted;
  };

  const renderRankBadge = (rank: number) => {
    const color = getRankColor(rank);
    const size = rank <= 3 ? 28 : 24;

    return (
      <View style={[styles.rankBadge, { backgroundColor: color + '20' }]}>
        <Text
          style={[
            styles.rankNumber,
            { color, fontSize: rank <= 3 ? 14 : 12 },
          ]}
        >
          {rank}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <LinearGradient
        colors={appColors.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          !isDark && { borderWidth: 1, borderColor: appColors.cardBorder },
        ]}
      >
        <Text variant="titleMedium" style={[styles.title, { color: appColors.cardText }]}>
          Friends
        </Text>
        <View style={styles.loadingContainer}>
          <Text style={{ color: appColors.textMuted }}>Loading...</Text>
        </View>
      </LinearGradient>
    );
  }

  if (allEntries.length <= 1) {
    return (
      <LinearGradient
        colors={appColors.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          !isDark && { borderWidth: 1, borderColor: appColors.cardBorder },
        ]}
      >
        <Text variant="titleMedium" style={[styles.title, { color: appColors.cardText }]}>
          Friends
        </Text>
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="account-group-outline"
            size={40}
            color={appColors.textMuted}
          />
          <Text style={[styles.emptyText, { color: appColors.textMuted }]}>
            No friends yet
          </Text>
          <Text style={[styles.emptySubtext, { color: appColors.textSoft }]}>
            Sync your contacts to find friends using the app
          </Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={appColors.cardGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        !isDark && { borderWidth: 1, borderColor: appColors.cardBorder },
      ]}
    >
      <Text variant="titleMedium" style={[styles.title, { color: appColors.cardText }]}>
        Friends
      </Text>

      <View style={styles.listContainer}>
        {allEntries.slice(0, 10).map((entry, index) => (
          <View
            key={entry.user_id}
            style={[
              styles.entryRow,
              entry.is_current_user && styles.currentUserRow,
              entry.is_current_user && { backgroundColor: accentColor + '15' },
              index < allEntries.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: appColors.divider,
              },
            ]}
          >
            {renderRankBadge(entry.rank)}

            <View style={styles.avatarContainer}>
              {entry.profile_picture_url ? (
                <Image
                  source={{ uri: entry.profile_picture_url }}
                  style={styles.avatar}
                />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: accentColor + '30' }]}>
                  <Text style={[styles.initials, { color: accentColor }]}>
                    {getInitials(entry.name)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.entryInfo}>
              <Text
                variant="bodyMedium"
                style={[
                  styles.entryName,
                  { color: appColors.cardText },
                  entry.is_current_user && styles.currentUserText,
                ]}
                numberOfLines={1}
              >
                {entry.is_current_user ? 'You' : entry.name || 'Unknown'}
              </Text>
              {mode === 'weight' && entry.starting_weight_kg && entry.current_weight_kg && (
                <Text
                  variant="bodySmall"
                  style={{ color: appColors.textMuted }}
                  numberOfLines={1}
                >
                  {(entry.starting_weight_kg * 2.20462).toFixed(0)} → {(entry.current_weight_kg * 2.20462).toFixed(0)} lbs
                </Text>
              )}
            </View>

            <Text
              variant="titleSmall"
              style={[
                styles.entryValue,
                { color: entry.is_current_user ? accentColor : appColors.cardText },
              ]}
            >
              {formatValue(entry)}
            </Text>
          </View>
        ))}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 20,
    overflow: 'hidden',
  },
  title: {
    fontWeight: '700',
    marginBottom: 16,
  },
  loadingContainer: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: 4,
    fontSize: 13,
    textAlign: 'center',
  },
  listContainer: {
    gap: 0,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  currentUserRow: {
    marginHorizontal: -4,
    paddingHorizontal: 8,
  },
  currentUserText: {
    fontWeight: '700',
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankNumber: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 14,
    fontWeight: '600',
  },
  entryInfo: {
    flex: 1,
    marginRight: 8,
  },
  entryName: {
    fontWeight: '500',
  },
  entryValue: {
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});

export default React.memo(FriendsRankingCard);
