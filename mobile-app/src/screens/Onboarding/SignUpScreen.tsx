import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput as RNTextInput,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type SignUpScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'SignUp'>;
};

export default function SignUpScreen({ navigation }: SignUpScreenProps) {
  const { signup, isLoading } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const canGoBack = navigation.canGoBack();

  const isFormValid = name.trim().length > 0 && email.trim().length > 0 && password.length >= 8;

  const handleContinue = async () => {
    if (!isFormValid) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your name');
      return;
    }

    if (!trimmedEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setError('');
      await signup(trimmedEmail, password, trimmedName);
      // After signup, user is authenticated and will be redirected to continue onboarding
    } catch (err: any) {
      setError(err.message || 'Could not create account. Please try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            if (canGoBack) {
              navigation.goBack();
            }
          }}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <StepIndicator currentStep={1} totalSteps={7} />

          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Sign up with Email and Password
            </Text>
            <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
              You'll use this to log in to your account
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputWrapper}>
              <RNTextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (error) setError('');
                }}
                placeholder="Enter your name"
                placeholderTextColor={onboardingColors.placeholder}
                autoCapitalize="words"
                autoComplete="name"
                style={[styles.input, { backgroundColor: onboardingColors.surface, color: onboardingColors.text }]}
              />
            </View>

            <View style={styles.inputWrapper}>
              <RNTextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (error) setError('');
                }}
                placeholder="Enter preferred email"
                placeholderTextColor={onboardingColors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                style={[styles.input, { backgroundColor: onboardingColors.surface, color: onboardingColors.text }]}
              />
              <Text style={[styles.inputHelper, { color: onboardingColors.textMuted }]}>
                Used for log in and account recovery
              </Text>
            </View>

            <View style={styles.inputWrapper}>
              <RNTextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (error) setError('');
                }}
                placeholder="Enter preferred password"
                placeholderTextColor={onboardingColors.placeholder}
                secureTextEntry
                autoCapitalize="none"
                style={[styles.input, { backgroundColor: onboardingColors.surface, color: onboardingColors.text }]}
              />
              <Text style={[styles.inputHelper, { color: onboardingColors.textMuted }]}>
                Minimum of 8 characters
              </Text>
            </View>

            {error ? (
              <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
            ) : null}
          </View>

          <View style={styles.bottomContainer}>
            <TouchableOpacity
              style={[
                styles.continueButton,
                { backgroundColor: onboardingColors.buttonDisabled },
                isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
              ]}
              onPress={handleContinue}
              disabled={!isFormValid || isLoading}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.continueButtonText,
                  { color: onboardingColors.buttonTextDisabled },
                  isFormValid && { color: onboardingColors.buttonTextEnabled },
                ]}
              >
                {isLoading ? 'Creating account...' : 'Continue'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontWeight: '700',
    marginBottom: 12,
  },
  subtitle: {},
  formContainer: {
    flex: 1,
    gap: 24,
  },
  inputWrapper: {
    gap: 8,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 17,
  },
  inputHelper: {
    fontSize: 14,
    paddingLeft: 4,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  bottomContainer: {
    paddingVertical: 24,
  },
  continueButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
