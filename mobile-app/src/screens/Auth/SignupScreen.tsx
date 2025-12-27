import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput, Button, Checkbox } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/RootNavigator';

type SignupScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Signup'>;
};

export default function SignupScreen({ navigation }: SignupScreenProps) {
  const { signup, isLoading } = useUser();
  const { theme, isDark } = useTheme();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');

  const handleSignup = async () => {
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedUsername || !trimmedEmail || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    const usernamePattern = /^[a-zA-Z0-9_]{3,20}$/;
    if (!usernamePattern.test(trimmedUsername)) {
      setError('Username must be 3-20 characters and use letters, numbers, or underscores');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!acceptedTerms) {
      setError('Please accept the Terms of Service');
      return;
    }

    try {
      setError('');
      await signup(trimmedEmail, password, trimmedUsername);
    } catch (err) {
      setError('Could not create account. Please try again.');
    }
  };

  const heroGradient = isDark ? ['#1f3a3f', '#101f22'] : ['#dff7fb', '#f6f8f8'];
  const cardGradient = isDark ? ['#263238', '#1b2e33'] : ['#ffffff', '#f1f7f8'];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <LinearGradient colors={heroGradient} style={styles.heroCard}>
            <View style={styles.brandRow}>
              <View style={[styles.brandBadge, { backgroundColor: theme.colors.primary }]}>
                <MaterialCommunityIcons
                  name="star-four-points"
                  size={18}
                  color={isDark ? '#101f22' : '#000000'}
                />
              </View>
              <Text variant="titleLarge" style={[styles.brandText, { color: theme.colors.onBackground }]}>
                Ophem
              </Text>
            </View>
            <Text variant="headlineLarge" style={[styles.heroTitle, { color: theme.colors.onBackground }]}>
              Start fresh
            </Text>
            <Text variant="bodyMedium" style={[styles.heroSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              Build a plan that fits your life in minutes.
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={cardGradient}
            style={[styles.formContainer, { borderColor: theme.colors.outline }]}
          >
            <Text variant="titleLarge" style={[styles.formTitle, { color: theme.colors.onSurface }]}>
              Create Account
            </Text>

            <TextInput
              label="Username"
              value={username}
              onChangeText={setUsername}
              mode="outlined"
              autoCapitalize="none"
              autoComplete="username"
              style={styles.input}
              outlineColor={theme.colors.outline}
              activeOutlineColor={theme.colors.primary}
              textColor={theme.colors.onSurface}
              theme={{ colors: { background: theme.colors.surface } }}
            />

            <TextInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              style={styles.input}
              outlineColor={theme.colors.outline}
              activeOutlineColor={theme.colors.primary}
              textColor={theme.colors.onSurface}
              theme={{ colors: { background: theme.colors.surface } }}
            />

            <TextInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              style={styles.input}
              outlineColor={theme.colors.outline}
              activeOutlineColor={theme.colors.primary}
              textColor={theme.colors.onSurface}
              theme={{ colors: { background: theme.colors.surface } }}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
            />

            <TextInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              mode="outlined"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              style={styles.input}
              outlineColor={theme.colors.outline}
              activeOutlineColor={theme.colors.primary}
              textColor={theme.colors.onSurface}
              theme={{ colors: { background: theme.colors.surface } }}
            />

            <View style={styles.termsContainer}>
              <View
                style={[
                  styles.checkboxWrapper,
                  { borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant },
                  acceptedTerms && {
                    borderColor: theme.colors.primary,
                    backgroundColor: isDark ? theme.colors.surfaceVariant : '#E8F5E9',
                  },
                ]}
              >
                <Checkbox
                  status={acceptedTerms ? 'checked' : 'unchecked'}
                  onPress={() => setAcceptedTerms(!acceptedTerms)}
                  color={theme.colors.primary}
                />
              </View>
              <Text variant="bodySmall" style={[styles.termsText, { color: theme.colors.onSurfaceVariant }]}>
                I agree to the{' '}
                <Text
                  variant="bodySmall"
                  style={[styles.linkText, { color: theme.colors.primary }]}
                  onPress={() => navigation.navigate('TermsOfService')}
                >
                  Terms of Service
                </Text>
                {' '}and{' '}
                <Text
                  variant="bodySmall"
                  style={[styles.linkText, { color: theme.colors.primary }]}
                  onPress={() => navigation.navigate('PrivacyPolicy')}
                >
                  Privacy Policy
                </Text>
              </Text>
            </View>

            {error ? (
              <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
            ) : null}

            <Button
              mode="contained"
              onPress={handleSignup}
              loading={isLoading}
              disabled={isLoading}
              style={styles.signupButton}
              contentStyle={styles.buttonContent}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
            >
              Sign Up
            </Button>

            <Text variant="bodySmall" style={[styles.trialText, { color: theme.colors.onSurfaceVariant }]}>
              Start with a 7-day free trial. No credit card required.
            </Text>
          </LinearGradient>

          <View style={styles.loginContainer}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Already have an account?
            </Text>
            <Button
              mode="text"
              onPress={() => navigation.navigate('Login')}
              compact
              textColor={theme.colors.primary}
            >
              Log In
            </Button>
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
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontWeight: '700',
  },
  heroTitle: {
    marginTop: 20,
    fontWeight: '700',
  },
  heroSubtitle: {
    marginTop: 8,
  },
  formContainer: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
  },
  formTitle: {
    textAlign: 'left',
    marginBottom: 24,
    fontWeight: '600',
  },
  input: {
    marginBottom: 16,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  checkboxWrapper: {
    borderWidth: 2,
    borderRadius: 4,
  },
  termsText: {
    flex: 1,
    marginLeft: 8,
  },
  linkText: {
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  errorText: {
    textAlign: 'left',
    marginBottom: 16,
  },
  signupButton: {
    marginTop: 8,
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  trialText: {
    textAlign: 'center',
    marginTop: 16,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
});
