import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput as RNTextInput,
} from 'react-native';
import { Text, Surface, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { getContactPhoneHashes, hashPhoneNumber } from '../../utils/contacts';
import { api } from '../../services/api';

type ContactsSyncScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ContactsSync'>;
};

export default function ContactsSyncScreen({ navigation }: ContactsSyncScreenProps) {
  const { refreshUser } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [syncing, setSyncing] = useState(false);
  const [userPhone, setUserPhone] = useState('');

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSyncContacts = async () => {
    try {
      setSyncing(true);
      const result = await getContactPhoneHashes();

      if (!result.granted) {
        Alert.alert(
          'Permission Required',
          'Please grant contacts permission in your device settings to find friends.',
          [{ text: 'OK' }]
        );
        setSyncing(false);
        return;
      }

      if (result.hashes.length === 0) {
        Alert.alert(
          'No Contacts Found',
          'We couldn\'t find any contacts with phone numbers.',
          [{ text: 'OK' }]
        );
        setSyncing(false);
        navigation.navigate('UpgradeToPro');
        return;
      }

      // Hash user's phone number if provided (normalize to digits only)
      let userPhoneHash: string | undefined;
      const normalizedPhone = userPhone.replace(/\D/g, '');
      if (normalizedPhone.length >= 10) {
        userPhoneHash = await hashPhoneNumber(normalizedPhone);
      }

      const response = await api.syncContacts(result.hashes, userPhoneHash);

      if (response.success) {
        await refreshUser();
        const friendsFound = response.friends_found || 0;
        if (friendsFound > 0) {
          Alert.alert(
            'Friends Found!',
            `We found ${friendsFound} friend${friendsFound > 1 ? 's' : ''} already using the app!`,
            [{ text: 'Awesome!', onPress: () => navigation.navigate('UpgradeToPro') }]
          );
        } else {
          navigation.navigate('UpgradeToPro');
        }
      } else {
        Alert.alert('Error', response.error || 'Failed to sync contacts. Please try again.');
      }
    } catch (error: any) {
      console.error('Contacts sync error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSkip = () => {
    navigation.navigate('UpgradeToPro');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={17}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Find Friends
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            Connect with friends and compete on the leaderboard!
          </Text>
        </View>

        <View style={styles.illustrationContainer}>
          <Surface
            style={[styles.illustrationCard, { backgroundColor: onboardingColors.surface }]}
            elevation={0}
          >
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(196, 164, 132, 0.15)' }]}>
              <MaterialCommunityIcons
                name="account-group"
                size={48}
                color="#C4A484"
              />
            </View>
            <Text
              variant="titleMedium"
              style={[styles.illustrationTitle, { color: onboardingColors.text }]}
            >
              Leaderboard Competition
            </Text>
            <Text
              variant="bodyMedium"
              style={[styles.illustrationText, { color: onboardingColors.textMuted }]}
            >
              Track your progress alongside friends!
            </Text>
          </Surface>
        </View>

        <View style={styles.featuresContainer}>
          <View style={styles.featureRow}>
            <MaterialCommunityIcons name="trophy" size={24} color="#D4AF37" />
            <Text style={[styles.featureText, { color: onboardingColors.text }]}>
              Weekly weight change rankings
            </Text>
          </View>
          <View style={styles.featureRow}>
            <MaterialCommunityIcons name="fire" size={24} color="#FF6B6B" />
            <Text style={[styles.featureText, { color: onboardingColors.text }]}>
              Logging streak competitions
            </Text>
          </View>
          <View style={styles.featureRow}>
            <MaterialCommunityIcons name="shield-check" size={24} color="#4CAF50" />
            <Text style={[styles.featureText, { color: onboardingColors.text }]}>
              Only mutual friends see your progress
            </Text>
          </View>
        </View>

        <Surface style={[styles.phoneSection, { backgroundColor: onboardingColors.surface }]} elevation={0}>
          <Text style={[styles.phoneLabel, { color: onboardingColors.text }]}>
            Your phone number (optional)
          </Text>
          <Text style={[styles.phoneHint, { color: onboardingColors.textMuted }]}>
            So friends can find you on the leaderboard
          </Text>
          <RNTextInput
            placeholder="(555) 555-5555"
            placeholderTextColor={onboardingColors.placeholder}
            value={userPhone}
            onChangeText={setUserPhone}
            keyboardType="phone-pad"
            style={[
              styles.phoneInput,
              { backgroundColor: onboardingColors.surfaceAlt || onboardingColors.surface, color: onboardingColors.text },
            ]}
          />
        </Surface>

        <View style={[styles.infoBox, { backgroundColor: onboardingColors.surface }]}>
          <MaterialCommunityIcons name="lock" size={20} color={onboardingColors.textMuted} />
          <Text style={[styles.infoText, { color: onboardingColors.textMuted }]}>
            Your contacts are hashed for privacy.
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.syncButton,
            { backgroundColor: onboardingColors.buttonEnabled },
            syncing && { opacity: 0.7 },
          ]}
          onPress={handleSyncContacts}
          activeOpacity={0.8}
          disabled={syncing}
        >
          {syncing ? (
            <ActivityIndicator size="small" color={onboardingColors.buttonTextEnabled} />
          ) : (
            <>
              <MaterialCommunityIcons
                name="contacts"
                size={20}
                color={onboardingColors.buttonTextEnabled}
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.syncButtonText, { color: onboardingColors.buttonTextEnabled }]}>
                Find Friends
              </Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSkip}
          activeOpacity={0.8}
          disabled={syncing}
        >
          <Text style={[styles.skipButtonText, { color: onboardingColors.textMuted }]}>
            Skip for now
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    lineHeight: 24,
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  illustrationCard: {
    width: '100%',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  illustrationTitle: {
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  illustrationText: {
    textAlign: 'center',
    lineHeight: 22,
  },
  featuresContainer: {
    gap: 16,
    marginBottom: 24,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    flex: 1,
  },
  phoneSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  phoneLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  phoneHint: {
    fontSize: 13,
    marginBottom: 12,
  },
  phoneInput: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  syncButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  syncButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  skipButton: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  skipButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
