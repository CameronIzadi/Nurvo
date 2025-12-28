import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  TextInput as RNTextInput,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { RootStackParamList } from '../../navigation/RootNavigator';

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Login'>;
};

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const { login, isLoading } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const canGoBack = navigation.canGoBack();

  const isFormValid = email.trim().length > 0 && password.length > 0;

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setError('');
      await login(trimmedEmail, password);
    } catch (err) {
      setError('Invalid email or password');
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
          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Welcome back
            </Text>
            <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
              Log in to keep your nutrition on track.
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
                placeholder="Email"
                placeholderTextColor={onboardingColors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                style={[styles.input, { backgroundColor: onboardingColors.surface, color: onboardingColors.text }]}
              />
            </View>

            <View style={styles.inputWrapper}>
              <RNTextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (error) setError('');
                }}
                placeholder="Password"
                placeholderTextColor={onboardingColors.placeholder}
                secureTextEntry
                autoCapitalize="none"
                style={[styles.input, { backgroundColor: onboardingColors.surface, color: onboardingColors.text }]}
              />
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
              onPress={handleLogin}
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
                {isLoading ? 'Logging in...' : 'Log In'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signupButton}
              onPress={() => navigation.navigate('Onboarding')}
              activeOpacity={0.7}
            >
              <Text style={[styles.signupText, { color: onboardingColors.text }]}>
                Don't have an account?{' '}
                <Text style={[styles.signupTextBold, { color: onboardingColors.text }]}>Create Account</Text>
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
  errorText: {},
  bottomContainer: {
    paddingVertical: 24,
  },
  continueButton: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  signupButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  signupText: {
    fontSize: 15,
  },
  signupTextBold: {
    fontWeight: '600',
  },
});
