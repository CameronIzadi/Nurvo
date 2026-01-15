import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { useSocialAuth } from '../../hooks/useSocialAuth';

type AuthMethodScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'AuthMethod'>;
};

export default function AuthMethodScreen({ navigation }: AuthMethodScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { socialLogin } = useUser();
  const {
    signInWithGoogle,
    signInWithApple,
    isGoogleAvailable,
    isAppleAvailable,
    isLoading: socialAuthLoading,
  } = useSocialAuth();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Animation values
  const headerOpacity = useSharedValue(0);
  const appleOpacity = useSharedValue(0);
  const googleOpacity = useSharedValue(0);
  const emailOpacity = useSharedValue(0);
  const termsOpacity = useSharedValue(0);

  useEffect(() => {
    // Staggered fade-in animations
    headerOpacity.value = withTiming(1, { duration: 500 });
    appleOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));
    googleOpacity.value = withDelay(350, withTiming(1, { duration: 400 }));
    emailOpacity.value = withDelay(500, withTiming(1, { duration: 400 }));
    termsOpacity.value = withDelay(650, withTiming(1, { duration: 400 }));
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
  }));

  const appleStyle = useAnimatedStyle(() => ({
    opacity: appleOpacity.value,
  }));

  const googleStyle = useAnimatedStyle(() => ({
    opacity: googleOpacity.value,
  }));

  const emailStyle = useAnimatedStyle(() => ({
    opacity: emailOpacity.value,
  }));

  const termsStyle = useAnimatedStyle(() => ({
    opacity: termsOpacity.value,
  }));

  const handleAppleSignIn = async () => {
    if (isProcessing || socialAuthLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const result = await signInWithApple();

      if (result.success && result.token && result.user) {
        await socialLogin({
          token: result.token,
          user: result.user,
          is_new_user: result.is_new_user,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // User is now authenticated - navigation will handle redirect
      } else if (result.error && result.error !== 'cancelled') {
        setErrorMessage(result.error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Apple Sign In failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isProcessing || socialAuthLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const result = await signInWithGoogle();

      if (result.success && result.token && result.user) {
        await socialLogin({
          token: result.token,
          user: result.user,
          is_new_user: result.is_new_user,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // User is now authenticated - navigation will handle redirect
      } else if (result.error && result.error !== 'cancelled') {
        setErrorMessage(result.error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Google Sign In failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEmailSelected = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('EmailSignup');
  };

  const isLoading = isProcessing || socialAuthLoading;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          disabled={isLoading}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color={isLoading ? onboardingColors.textMuted : onboardingColors.text}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Animated.View style={[styles.header, headerStyle]}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Create your account
          </Text>
        </Animated.View>

        {errorMessage && (
          <View style={[styles.errorContainer, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
            <Text style={[styles.errorText, { color: '#EF4444' }]}>{errorMessage}</Text>
          </View>
        )}

        <View style={styles.buttonsContainer}>
          {/* Apple Sign In - iOS only */}
          {Platform.OS === 'ios' && (
            <Animated.View style={appleStyle}>
              <TouchableOpacity
                style={[
                  styles.authButton,
                  { backgroundColor: '#000000', borderColor: '#000000' },
                  isLoading && styles.authButtonDisabled,
                ]}
                onPress={handleAppleSignIn}
                activeOpacity={0.8}
                disabled={isLoading || !isAppleAvailable}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="apple" size={24} color="#FFFFFF" />
                    <Text style={[styles.authButtonText, { color: '#FFFFFF' }]}>
                      Continue with Apple
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Google Sign In */}
          <Animated.View style={googleStyle}>
            <TouchableOpacity
              style={[
                styles.authButton,
                { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                isLoading && styles.authButtonDisabled,
              ]}
              onPress={handleGoogleSignIn}
              activeOpacity={0.8}
              disabled={isLoading || !isGoogleAvailable}
            >
              {isLoading ? (
                <ActivityIndicator color={onboardingColors.text} size="small" />
              ) : (
                <>
                  <MaterialCommunityIcons name="google" size={24} color={onboardingColors.text} />
                  <Text style={[styles.authButtonText, { color: onboardingColors.text }]}>
                    Continue with Google
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Email Sign Up */}
          <Animated.View style={emailStyle}>
            <TouchableOpacity
              style={[
                styles.authButton,
                { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                isLoading && styles.authButtonDisabled,
              ]}
              onPress={handleEmailSelected}
              activeOpacity={0.8}
              disabled={isLoading}
            >
              <MaterialCommunityIcons name="email-outline" size={24} color={onboardingColors.text} />
              <Text style={[styles.authButtonText, { color: onboardingColors.text }]}>
                Continue with Email
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        <Animated.View style={[styles.termsContainer, termsStyle]}>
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
        </Animated.View>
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
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 40,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  errorContainer: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  buttonsContainer: {
    gap: 16,
  },
  authButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 18,
    minHeight: 60,
  },
  authButtonDisabled: {
    opacity: 0.7,
  },
  authButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  termsContainer: {
    position: 'absolute',
    bottom: 32,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  termsText: {
    fontSize: 14,
    textAlign: 'center',
  },
  termsLink: {
    fontWeight: '500',
  },
});
