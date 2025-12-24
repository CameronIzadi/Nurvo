import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, Surface, Avatar, Divider, List } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useUser } from '../../context/UserContext';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { ProfileStackParamList } from '../../navigation/ProfileNavigator';

type ProfileScreenNavigationProp = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { user, logout } = useUser();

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
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Avatar.Text
            size={80}
            label={getInitials(user?.email || 'U')}
            style={styles.avatar}
          />
          <Text variant="headlineSmall" style={styles.email}>
            {user?.email}
          </Text>
          <View style={styles.tierBadge}>
            <Text style={styles.tierText}>
              {user?.tier === 'pro' ? '⭐ Pro Member' : '🆓 Free Trial'}
            </Text>
          </View>
        </View>

        {user?.tier === 'free' && (
          <Surface style={styles.upgradeCard} elevation={2}>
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
            >
              $19.99/month
            </Button>
          </Surface>
        )}

        <Surface style={styles.section} elevation={1}>
          <List.Item
            title="My Program"
            description="View your diet plan"
            left={(props) => <List.Icon {...props} icon="food-apple" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => navigation.navigate('ViewProgram')}
          />
          <Divider />
          <List.Item
            title="Weight History"
            description="View your projected progress"
            left={(props) => <List.Icon {...props} icon="chart-line" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
          <Divider />
          <List.Item
            title="Meal Log"
            description="View past meals"
            left={(props) => <List.Icon {...props} icon="history" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
        </Surface>

        <Surface style={styles.section} elevation={1}>
          <List.Item
            title="Personal Info"
            description="Height, weight, age, gender"
            left={(props) => <List.Icon {...props} icon="account" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => navigation.navigate('PersonalInfo')}
          />
          <Divider />
          <List.Item
            title="Allergies & Preferences"
            description="View food restrictions"
            left={(props) => <List.Icon {...props} icon="food-off" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => navigation.navigate('AllergiesPreferences')}
          />
          <Divider />
          <List.Item
            title="Medical Conditions"
            description="Conditions affecting metabolism"
            left={(props) => <List.Icon {...props} icon="medical-bag" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => navigation.navigate('MedicalConditionsEdit')}
          />
        </Surface>

        <Surface style={styles.section} elevation={1}>
          <List.Item
            title="Subscription"
            description={user?.tier === 'pro' ? 'Manage your subscription' : 'Upgrade to Pro'}
            left={(props) => <List.Icon {...props} icon="credit-card" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleUpgrade}
          />
          <Divider />
          <List.Item
            title="Privacy Policy"
            left={(props) => <List.Icon {...props} icon="shield-account" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
          <Divider />
          <List.Item
            title="Terms of Service"
            left={(props) => <List.Icon {...props} icon="file-document" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
          <Divider />
          <List.Item
            title="Help & Support"
            left={(props) => <List.Icon {...props} icon="help-circle" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
        </Surface>

        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.logoutButton}
          textColor="#F44336"
        >
          Logout
        </Button>

        <Text variant="bodySmall" style={styles.version}>
          Ophem v1.0.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    backgroundColor: '#4CAF50',
  },
  email: {
    marginTop: 12,
    color: '#212121',
  },
  tierBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  tierText: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  upgradeCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#4CAF50',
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
    backgroundColor: '#FFFFFF',
  },
  section: {
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    overflow: 'hidden',
  },
  logoutButton: {
    borderColor: '#F44336',
    marginBottom: 16,
  },
  version: {
    textAlign: 'center',
    color: '#9E9E9E',
    marginBottom: 16,
  },
});
