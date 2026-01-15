import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput as RNTextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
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

      // Hash user's phone number if provided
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

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Find friends on{'\n'}the leaderboard
            </Text>
          </View>

          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="account-group"
              size={80}
              color={onboardingColors.textMuted}
            />
          </View>

          <View style={styles.inputContainer}>
            <RNTextInput
              value={userPhone}
              onChangeText={setUserPhone}
              placeholder="Your phone number"
              placeholderTextColor={onboardingColors.placeholder}
              keyboardType="phone-pad"
              style={[styles.phoneInput, { color: onboardingColors.text }]}
              textAlign="center"
            />
            <View style={[styles.underline, { backgroundColor: onboardingColors.border }]} />
            <Text style={[styles.hint, { color: onboardingColors.textMuted }]}>
              So friends can find you
            </Text>
          </View>

          <View style={styles.spacer} />

          <TouchableOpacity
            style={[
              styles.continueButton,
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
              <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
                Find Friends
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            activeOpacity={0.8}
            disabled={syncing}
          >
            <Text style={[styles.skipButtonText, { color: onboardingColors.textMuted }]}>
              Skip
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  inputContainer: {
    alignItems: 'center',
  },
  phoneInput: {
    fontSize: 32,
    fontWeight: '600',
    width: '100%',
    paddingVertical: 8,
  },
  underline: {
    height: 3,
    width: '70%',
    borderRadius: 2,
    marginTop: 8,
  },
  hint: {
    fontSize: 14,
    marginTop: 16,
  },
  spacer: {
    flex: 1,
  },
  continueButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  skipButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
