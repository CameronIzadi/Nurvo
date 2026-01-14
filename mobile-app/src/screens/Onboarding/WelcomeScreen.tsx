import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { colors } from '../../config/designSystem';

type WelcomeScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Welcome'>;
};

export default function WelcomeScreen({ navigation }: WelcomeScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  // Animation values
  const titleOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const getStartedOpacity = useSharedValue(0);
  const loginOpacity = useSharedValue(0);

  useEffect(() => {
    // Staggered fade-in animations
    titleOpacity.value = withTiming(1, { duration: 600 });
    taglineOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
    getStartedOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));
    loginOpacity.value = withDelay(800, withTiming(1, { duration: 500 }));
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  const getStartedStyle = useAnimatedStyle(() => ({
    opacity: getStartedOpacity.value,
  }));

  const loginStyle = useAnimatedStyle(() => ({
    opacity: loginOpacity.value,
  }));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.content}>
        {/* Title */}
        <View style={styles.topSection}>
          <Animated.Text style={[styles.title, { color: onboardingColors.text }, titleStyle]}>
            Nurvo
          </Animated.Text>
        </View>

        {/* Tagline */}
        <View style={styles.centerSection}>
          <Animated.Text style={[styles.tagline, { color: onboardingColors.textMuted }, taglineStyle]}>
            Let's get you where you need to be!
          </Animated.Text>
        </View>

        {/* Buttons */}
        <View style={styles.bottomSection}>
          <Animated.View style={getStartedStyle}>
            <TouchableOpacity
              style={styles.getStartedButton}
              onPress={() => navigation.navigate('Onboarding')}
              activeOpacity={0.8}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={loginStyle}>
            <TouchableOpacity
              style={[styles.loginButton, { borderColor: onboardingColors.border }]}
              onPress={() => navigation.navigate('LoginMethod')}
              activeOpacity={0.8}
            >
              <Text style={[styles.loginText, { color: onboardingColors.text }]}>
                I Already Have an Account
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topSection: {
    paddingTop: 60,
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 52,
    textAlign: 'center',
  },
  centerSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  tagline: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 28,
    textAlign: 'center',
    lineHeight: 38,
  },
  bottomSection: {
    paddingBottom: 32,
    gap: 16,
  },
  getStartedButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  getStartedText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 17,
    color: '#0D0D0F',
  },
  loginButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  loginText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 17,
  },
});
