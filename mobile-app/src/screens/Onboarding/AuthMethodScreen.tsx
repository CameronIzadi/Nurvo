import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';

type AuthMethodScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'AuthMethod'>;
};

export default function AuthMethodScreen({ navigation }: AuthMethodScreenProps) {
  const userContext = useUser();
  const isLoading = userContext.isLoading;
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  const handleAppleSignUp = async () => {
    // TODO: Implement Apple Sign In
    // For now, navigate to email signup
    console.log('Apple Sign In not yet implemented');
    navigation.navigate('Onboarding');
  };

  const handleGoogleSignUp = async () => {
    // TODO: Implement Google Sign In
    // For now, navigate to email signup
    console.log('Google Sign In not yet implemented');
    navigation.navigate('Onboarding');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Create an account with Ophem
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            Track your nutrition effortlessly with AI-powered meal logging
          </Text>
        </View>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.socialButton, { borderColor: onboardingColors.border }]}
            onPress={handleAppleSignUp}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            <MaterialCommunityIcons name="apple" size={24} color={onboardingColors.text} />
            <Text style={[styles.socialButtonText, { color: onboardingColors.text }]}>Sign up with Apple</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.socialButton, { borderColor: onboardingColors.border }]}
            onPress={handleGoogleSignUp}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            <MaterialCommunityIcons name="google" size={24} color={onboardingColors.text} />
            <Text style={[styles.socialButtonText, { color: onboardingColors.text }]}>Sign up with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.emailButton}
            onPress={() => navigation.navigate('Onboarding')}
            activeOpacity={0.7}
          >
            <Text style={[styles.emailButtonText, { color: onboardingColors.text }]}>Email</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={[styles.loginText, { color: onboardingColors.text }]}>
              Returning User?{' '}
              <Text style={[styles.loginTextBold, { color: onboardingColors.text }]}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginTop: 40,
    marginBottom: 60,
  },
  title: {
    fontWeight: '700',
    marginBottom: 16,
  },
  subtitle: {
    lineHeight: 24,
  },
  buttonsContainer: {
    gap: 16,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 16,
  },
  socialButtonText: {
    fontSize: 17,
    fontWeight: '500',
  },
  emailButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  emailButtonText: {
    fontSize: 17,
    fontWeight: '500',
  },
  bottomContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 24,
  },
  loginButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  loginText: {
    fontSize: 15,
  },
  loginTextBold: {
    fontWeight: '600',
  },
});
