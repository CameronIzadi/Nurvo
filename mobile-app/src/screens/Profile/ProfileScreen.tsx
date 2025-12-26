import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, Surface, Avatar, Divider, List, Switch, SegmentedButtons } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { ProfileStackParamList } from '../../navigation/ProfileNavigator';

type ProfileScreenNavigationProp = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { user, logout } = useUser();
  const { theme, themeMode, setThemeMode, isDark } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();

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
            <List.Item
              title="My Program"
              description="View your diet plan"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="food-apple" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('ViewProgram')}
            />
            <Divider style={{ backgroundColor: theme.colors.outline }} />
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
              title="Meal Log"
              description="View past meals"
              titleStyle={{ color: theme.colors.onSurface }}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={(props) => <List.Icon {...props} icon="history" color={theme.colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" color={theme.colors.onSurfaceVariant} />}
              onPress={() => navigation.navigate('MealLog')}
            />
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
