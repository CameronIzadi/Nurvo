import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/RootNavigator';

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Login'>;
};

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const { login, isLoading } = useUser();
  const { theme, isDark } = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier || !password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setError('');
      await login(trimmedIdentifier, password);
    } catch (err) {
      setError('Invalid email/username or password');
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
              Welcome back
            </Text>
            <Text variant="bodyMedium" style={[styles.heroSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              Log in to keep your nutrition on track.
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={cardGradient}
            style={[styles.formContainer, { borderColor: theme.colors.outline }]}
          >
            <Text variant="titleLarge" style={[styles.formTitle, { color: theme.colors.onSurface }]}>
              Log In
            </Text>

            <TextInput
              label="Email or Username"
              value={identifier}
              onChangeText={setIdentifier}
              mode="outlined"
              keyboardType="default"
              autoCapitalize="none"
              autoComplete="username"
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

            {error ? (
              <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
            ) : null}

            <Button
              mode="contained"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              style={styles.loginButton}
              contentStyle={styles.buttonContent}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
            >
              Log In
            </Button>

            <Button
              mode="text"
              onPress={() => {/* TODO: Forgot password */}}
              style={styles.forgotButton}
              textColor={theme.colors.primary}
            >
              Forgot Password?
            </Button>
          </LinearGradient>

          <View style={styles.signupContainer}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Don't have an account?
            </Text>
            <Button
              mode="text"
              onPress={() => navigation.navigate('Signup')}
              compact
              textColor={theme.colors.primary}
            >
              Sign Up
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
  errorText: {
    textAlign: 'left',
    marginBottom: 16,
  },
  loginButton: {
    marginTop: 8,
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  forgotButton: {
    marginTop: 16,
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
});
