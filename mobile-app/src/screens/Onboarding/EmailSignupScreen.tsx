import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TextInput as RNTextInput,
  Pressable,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useUser } from '../../context/UserContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';
import StepIndicator from '../../components/StepIndicator';

type EmailSignupScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'EmailSignup'>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function EmailSignupScreen({ navigation }: EmailSignupScreenProps) {
  const { signup, updateProfile, isLoading } = useUser();
  const { data: onboardingData, clearData } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const isFormValid = email.trim().length > 0 && password.length >= 8;

  // Button animations
  const createScale = useSharedValue(1);

  const createAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: createScale.value }],
  }));

  const handleBack = () => {
    navigation.goBack();
  };

  const handleCreateAccount = async () => {
    if (!isFormValid) return;

    const trimmedEmail = email.trim();

    if (!trimmedEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setError('');

      // Sign up with the name from onboarding context
      await signup(trimmedEmail, password, onboardingData.name);

      // Calculate age from birthday
      let age: number | null = null;
      if (onboardingData.birthday) {
        const birthDate = new Date(onboardingData.birthday);
        const today = new Date();
        age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
      }

      // Build profile data from onboarding
      const profileData: any = {
        has_completed_onboarding: true,
      };

      if (onboardingData.goal) profileData.goal = onboardingData.goal;
      if (onboardingData.intensity) profileData.intensity = onboardingData.intensity;
      if (onboardingData.activityLevel) profileData.activity_level = onboardingData.activityLevel;
      if (onboardingData.sex) profileData.gender = onboardingData.sex;
      if (age) profileData.age = age;
      if (onboardingData.height_cm) profileData.height_cm = onboardingData.height_cm;
      if (onboardingData.weight_kg) profileData.weight_kg = onboardingData.weight_kg;
      if (onboardingData.medicalConditions.length > 0) {
        profileData.medical_conditions = onboardingData.medicalConditions;
      }
      if (onboardingData.allergies.length > 0) {
        profileData.allergies = onboardingData.allergies;
      }
      if (onboardingData.dietaryPreference && onboardingData.dietaryPreference !== 'none') {
        profileData.dietary_preference = onboardingData.dietaryPreference;
      }
      if (onboardingData.foodDislikes.length > 0) {
        profileData.food_dislikes = onboardingData.foodDislikes;
      }

      // Update profile with collected data
      await updateProfile(profileData);

      // Clear the temporary onboarding data
      clearData();

      // Remove show_upgrade flag since we already showed it
      await AsyncStorage.removeItem('show_upgrade_after_onboarding');

      // RootNavigator will automatically show Main because
      // isAuthenticated=true and has_completed_onboarding=true
    } catch (err: any) {
      setError(err.message || 'Could not create account. Please try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={19}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Create your account
            </Text>
            <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
              You'll use this to log in to your account
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputWrapper}>
              <RNTextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (error) setError('');
                }}
                placeholder="Enter your email"
                placeholderTextColor={onboardingColors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                autoFocus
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
                placeholder="Create a password"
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

          <View style={styles.spacer} />

          <AnimatedPressable
            style={[
              styles.createButton,
              { backgroundColor: onboardingColors.buttonDisabled },
              isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
              createAnimatedStyle,
            ]}
            onPress={handleCreateAccount}
            disabled={!isFormValid || isLoading}
            onPressIn={() => {
              if (isFormValid) createScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
            }}
            onPressOut={() => {
              createScale.value = withSpring(1, { damping: 15, stiffness: 400 });
            }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={onboardingColors.buttonTextEnabled} />
            ) : (
              <Text
                style={[
                  styles.createButtonText,
                  { color: onboardingColors.buttonTextDisabled },
                  isFormValid && { color: onboardingColors.buttonTextEnabled },
                ]}
              >
                Create Account
              </Text>
            )}
          </AnimatedPressable>

          <View style={styles.termsContainer}>
            <Text style={[styles.termsText, { color: onboardingColors.textMuted }]}>
              By continuing, I accept the{' '}
              <Text
                style={[styles.termsLink, { color: onboardingColors.text }]}
                onPress={() => rootNavigation.navigate('TermsOfService')}
              >
                Terms and Conditions
              </Text>
              .
            </Text>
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
  keyboardView: {
    flex: 1,
  },
  content: {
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
  subtitle: {
    lineHeight: 24,
  },
  formContainer: {
    gap: 24,
  },
  inputWrapper: {
    gap: 8,
  },
  input: {
    borderRadius: 14,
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
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  createButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  createButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  termsContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  termsText: {
    fontSize: 14,
    textAlign: 'center',
  },
  termsLink: {
    fontWeight: '500',
  },
});
