import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';

type AuthMethodScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'AuthMethod'>;
};

export default function AuthMethodScreen({ navigation }: AuthMethodScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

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
    // TODO: Implement Apple Sign In
    console.log('Apple Sign In');
  };

  const handleGoogleSignIn = async () => {
    // TODO: Implement Google Sign In
    console.log('Google Sign In');
  };

  const handleEmailSelected = () => {
    navigation.navigate('EmailSignup');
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
        <Animated.View style={[styles.header, headerStyle]}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Create your account
          </Text>
        </Animated.View>

        <View style={styles.buttonsContainer}>
          <Animated.View style={appleStyle}>
            <TouchableOpacity
              style={[styles.authButton, { backgroundColor: '#000000', borderColor: '#000000' }]}
              onPress={handleAppleSignIn}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="apple" size={24} color="#FFFFFF" />
              <Text style={[styles.authButtonText, { color: '#FFFFFF' }]}>
                Continue with Apple
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={googleStyle}>
            <TouchableOpacity
              style={[styles.authButton, { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border }]}
              onPress={handleGoogleSignIn}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="google" size={24} color={onboardingColors.text} />
              <Text style={[styles.authButtonText, { color: onboardingColors.text }]}>
                Continue with Google
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={emailStyle}>
            <TouchableOpacity
              style={[styles.authButton, { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border }]}
              onPress={handleEmailSelected}
              activeOpacity={0.8}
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
    marginBottom: 60,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 16,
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