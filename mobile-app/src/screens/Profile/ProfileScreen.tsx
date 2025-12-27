import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, Surface, Avatar, Divider, List, Switch, SegmentedButtons } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useUser } from '../../context/UserContext';
import { RATE_LIMITS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { ProfileStackParamList } from '../../navigation/ProfileNavigator';

type ProfileScreenNavigationProp = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { user, usage, logout } = useUser();
  const { theme, themeMode, setThemeMode, isDark } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const isPro = user?.tier === 'pro';

  const usageItems = [
    {
      key: 'photos',
      label: isPro ? 'Photos (per day)' : 'Photos (per week)',
      used: isPro ? usage.photos_today : usage.photos_this_week,
      limit: isPro ? RATE_LIMITS.pro.photos_per_day : RATE_LIMITS.free.photos_per_week,
    },
    {
      key: 'chat',
      label: 'AI Chat (per day)',
      used: usage.chat_today,
      limit: isPro ? RATE_LIMITS.pro.chat_per_day : RATE_LIMITS.free.chat_per_day,
    },
    {
      key: 'foody',
      label: 'Foody Finds (per month)',
      used: usage.foody_finds_used || 0,
      limit: isPro ? RATE_LIMITS.pro.foody_finds_per_month : RATE_LIMITS.free.foody_finds_per_month,
    },
  ];

  const renderUsageRow = (item: { key: string; label: string; used: number; limit: number }) => {
    const isUnlimited = item.limit === Infinity;
    const isLocked = !isUnlimited && item.limit === 0;
    const progress = isUnlimited ? 1 : item.limit > 0 ? Math.min(item.used / item.limit, 1) : 0;
    const barColor = isLocked
      ? theme.colors.outline
      : !isUnlimited && item.limit > 0 && item.used >= item.limit
        ? theme.colors.error
        : theme.colors.primary;
    const limitLabel = isUnlimited ? 'Unlimited' : isLocked ? 'Locked' : `${item.used}/${item.limit}`;

    return (
      <View key={item.key} style={styles.usageRow}>
        <View style={styles.usageRowHeader}>
          <Text variant="bodyMedium" style={[styles.usageLabel, { color: theme.colors.onSurface }]}>
            {item.label}
          </Text>
          <Text variant="bodySmall" style={[styles.usageValue, { color: theme.colors.onSurfaceVariant }]}>
            {limitLabel}
          </Text>
        </View>
        <View style={[styles.usageTrack, { backgroundColor: theme.colors.surfaceVariant }]}>
          <View style={[styles.usageFill, { width: `${progress * 100}%`, backgroundColor: barColor }]} />
        </View>
      </View>
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', onPress: logout, style: 'destructive' },
      ]
    );
  };

  const handleUpgrade = async () => {
    try {
      await showRevenueCatPaywall();
    } catch (error: any) {
      console.error('RevenueCat paywall error:', error);
      Alert.alert('Upgrade', 'Unable to show paywall right now.');
    }
  };

  const getInitials = (email: string) => {
    return email.charAt(0).toUpperCase();
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        <View style={styles.header}>
          <Avatar.Text
            size={80}
            label={getInitials(user?.email || 'U')}
            style={[styles.avatar, { backgroundColor: theme.colors.primary }]}
          />
          <Text variant="headlineSmall" style={[styles.email, { color: theme.colors.onBackground }]}>
            {user?.email}
          </Text>
          <View style={[styles.tierBadge, { backgroundColor: isDark ? theme.colors.surfaceVariant : '#E8F5E9' }]}>
            <Text style={[styles.tierText, { color: theme.colors.primary }]}>
              {user?.tier === 'pro' ? 'Pro Member' : 'Free Trial'}
            </Text>
          </View>
        </View>

        {user?.tier === 'free' && (
          <Surface style={[styles.upgradeCard, { backgroundColor: theme.colors.primary }]} elevation={2}>
            <Text variant="titleMedium" style={styles.upgradeTitle}>
              Upgrade to Pro
            </Text>
            <Text variant="bodyMedium" style={styles.upgradeDescription}>
              Get unlimited photo uploads, AI chat messages, and unlock all features.
            </Text>
            <Button
              mode="contained"
              onPress={handleUpgrade}
              style={styles.upgradeButton}
              buttonColor="#FFFFFF"
              textColor={theme.colors.primary}
            >
              $19.99/month
            </Button>
          </Surface>
        )}

        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.sectionContent}>
            <View style={styles.usageHeader}>
              <Text variant="titleMedium" style={[styles.usageTitle, { color: theme.colors.onSurface }]}>
                Usage & Limits
              </Text>
              <Text variant="bodySmall" style={[styles.usageSubtitle, { color: theme.colors.onSurfaceVariant }]}>
                Track how much of your monthly plan you have left.
              </Text>
            </View>
            <View style={styles.usageList}>
              {usageItems.map(renderUsageRow)}
            </View>
          </View>
        </Surface>

        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.sectionContent}>
            <List.Item
              title="Personal Info"
              description="Height, weight, age, gender"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="account" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('PersonalInfo')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Allergies & Preferences"
              description="View food restrictions"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="food-off" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('AllergiesPreferences')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Medical Conditions"
              description="Conditions affecting metabolism"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="medical-bag" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('MedicalConditionsEdit')}
            />
          </View>
        </Surface>

        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.sectionContent}>
            <List.Item
              title="Weight History"
              description="View your projected progress"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="chart-line" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('WeightHistory')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Trends"
              description="Daily pace and weekly recaps"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="chart-line-variant" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('Trends')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Meal Log"
              description="View past meals"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="history" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('MealLog')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Meal Gallery"
              description="7-day photo history"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="image-multiple" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('MealPhotoGallery')}
            />
          </View>
        </Surface>

        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.sectionContent}>
            <List.Item
              title="Appearance"
              description="Choose your theme"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="brightness-6" color={theme.colors.primary} />}
            />
            <View style={styles.themeSelector}>
              <SegmentedButtons
                value={themeMode}
                onValueChange={(value) => setThemeMode(value as 'light' | 'dark' | 'system')}
                buttons={[
                  { value: 'light', label: 'Light', icon: 'white-balance-sunny' },
                  { value: 'dark', label: 'Dark', icon: 'moon-waning-crescent' },
                  { value: 'system', label: 'Auto', icon: 'cellphone' },
                ]}
                style={styles.segmentedButtons}
              />
            </View>
          </View>
        </Surface>

        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.sectionContent}>
            <List.Item
              title="Subscription"
              description={user?.tier === 'pro' ? 'Manage your subscription' : 'Upgrade to Pro'}
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="credit-card" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={handleUpgrade}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Privacy Policy"
              titleStyle={{ color: theme.colors.onSurface }}
              left={(props) => <List.Icon {...props} icon="shield-account" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('PrivacyPolicy')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Terms of Service"
              titleStyle={{ color: theme.colors.onSurface }}
              left={(props) => <List.Icon {...props} icon="file-document" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('TermsOfService')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
            <List.Item
              title="Help & Support"
              titleStyle={{ color: theme.colors.onSurface }}
              left={(props) => <List.Icon {...props} icon="help-circle" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('HelpSupport')}
            />
          </View>
        </Surface>

        <Button
          mode="outlined"
          onPress={handleLogout}
          style={[styles.logoutButton, { borderColor: theme.colors.error }]}
          textColor={theme.colors.error}
        >
          Logout
        </Button>

        <Text variant="bodySmall" style={[styles.version, { color: theme.colors.onSurfaceVariant }]}>
          Ophem v1.0.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {},
  email: {
    marginTop: 12,
  },
  tierBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  tierText: {
    fontWeight: '600',
  },
  upgradeCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  upgradeTitle: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  upgradeDescription: {
    color: 'rgba(255,255,255,0.9)',
    marginTop: 8,
  },
  upgradeButton: {
    marginTop: 16,
  },
  section: {
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionContent: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  usageHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  usageTitle: {
    fontWeight: '600',
  },
  usageSubtitle: {
    marginTop: 4,
  },
  usageList: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  usageRow: {
    gap: 6,
  },
  usageRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  usageLabel: {
    flexShrink: 1,
  },
  usageValue: {
    fontWeight: '600',
  },
  usageTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    borderRadius: 999,
  },
  themeSelector: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  segmentedButtons: {
    marginTop: 8,
  },
  logoutButton: {
    marginBottom: 16,
  },
  version: {
    textAlign: 'center',
    marginBottom: 16,
  },
});
