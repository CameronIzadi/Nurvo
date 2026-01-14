import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  withSequence,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { getOnboardingColors } from '../../config/onboardingTheme';

// Import SVGs
import Apple from '../../../assets/splash-icons/apple.svg';
import Avocado from '../../../assets/splash-icons/avocado.svg';
import Broccoli from '../../../assets/splash-icons/broccoli.svg';
import Cheese from '../../../assets/splash-icons/cheese.svg';
import Chinese from '../../../assets/splash-icons/chinese.svg';
import Donut from '../../../assets/splash-icons/donut.svg';
import Drink from '../../../assets/splash-icons/drink.svg';
import Fries from '../../../assets/splash-icons/fries.svg';
import Icecream from '../../../assets/splash-icons/icecream.svg';
import Orange from '../../../assets/splash-icons/orange.svg';
import Pasta from '../../../assets/splash-icons/pasta.svg';
import Snackbar from '../../../assets/splash-icons/snackbar.svg';
import Strawberry from '../../../assets/splash-icons/strawberry.svg';
import Sushi from '../../../assets/splash-icons/sushi.svg';
import Taco from '../../../assets/splash-icons/taco.svg';

const ICONS = [
  Apple, Avocado, Broccoli, Cheese, Chinese, Donut, Drink,
  Fries, Icecream, Orange, Pasta, Snackbar, Strawberry, Sushi, Taco
];

// Helper to get random number in range
const random = (min: number, max: number) => Math.random() * (max - min) + min;

type IconConfig = {
  Icon: React.FC<any>;
  delay: number;
  durationUp: number;
  durationDown: number;
  throwHeightRatio: number; // Ratio of screen height
  drift: number;
  rotateEnd: number;
  startXRatio: number; // Ratio of screen width
  scale: number;
};

type FlyingIconProps = {
  config: IconConfig;
  screenHeight: number;
  screenWidth: number;
};

const FlyingIcon = ({ config, screenHeight, screenWidth }: FlyingIconProps) => {
  const startX = config.startXRatio * (screenWidth - 130) + 20; // Calculate X based on width
  const throwHeight = config.throwHeightRatio * screenHeight; // Calculate throw height

  const translateY = useSharedValue(screenHeight);
  const translateX = useSharedValue(startX);
  const rotate = useSharedValue(random(-30, 30));
  const scale = useSharedValue(config.scale);

  useEffect(() => {
    // Go up (decelerate)
    translateY.value = withDelay(
      config.delay,
      withSequence(
        withTiming(screenHeight - throwHeight, {
          duration: config.durationUp,
          easing: Easing.out(Easing.quad),
        }),
        // Come down (accelerate)
        withTiming(screenHeight + 150, {
          duration: config.durationDown,
          easing: Easing.in(Easing.quad),
        })
      )
    );

    // Horizontal drift
    translateX.value = withDelay(
      config.delay,
      withTiming(translateX.value + config.drift, {
        duration: config.durationUp + config.durationDown,
      })
    );

    // Rotation
    rotate.value = withDelay(
      config.delay,
      withTiming(rotate.value + config.rotateEnd, {
        duration: config.durationUp + config.durationDown,
      })
    );
  }, [config, screenHeight, throwHeight, rotate, translateX, translateY]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate.value}deg` },
        { scale: scale.value },
      ],
      position: 'absolute',
      left: 0,
      top: 0,
    };
  });

  return (
    <Animated.View style={animatedStyle}>
      <config.Icon width={110} height={110} />
    </Animated.View>
  );
};

export type SplashAnimationScreenProps = {
  onFinish?: () => void;
};

export default function SplashAnimationScreen({ onFinish }: SplashAnimationScreenProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { width, height } = useWindowDimensions();
  const { isAuthenticated, user } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  const titleOpacity = useSharedValue(0);
  const subtitleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(20);
  const subtitleTranslateY = useSharedValue(20);

  // Generate configs once using ratios instead of absolute values
  const iconConfigs = useMemo(() => {
    return ICONS.map((Icon, index) => {
      const delay = 2800 + (index * 140);
      const durationUp = random(1100, 1500);
      const durationDown = random(1000, 1200);

      return {
        Icon,
        delay,
        durationUp,
        durationDown,
        throwHeightRatio: random(0.5, 0.75), // Throw between 50% and 75% of height
        drift: random(-80, 80),
        rotateEnd: random(270, 540),
        startXRatio: Math.random(), // Random X position ratio (0 to 1)
        scale: random(0.9, 1.3),
      };
    });
  }, []);

  const totalAnimationTime = useMemo(() => {
    const lastIcon = iconConfigs[iconConfigs.length - 1];
    return lastIcon.delay + lastIcon.durationUp + lastIcon.durationDown + 500; // +buffer
  }, [iconConfigs]);

  const finishAnimation = () => {
    if (onFinish) {
      onFinish();
      return;
    }
    
    if (isAuthenticated) {
      if (!user?.has_completed_onboarding) {
        navigation.replace('Onboarding' as any);
      } else {
        navigation.replace('Main' as any);
      }
    } else {
      navigation.replace('Welcome');
    }
  };

  useEffect(() => {
    // Text Animations
    titleOpacity.value = withTiming(1, { duration: 800 });
    titleTranslateY.value = withTiming(0, { duration: 800 });

    subtitleOpacity.value = withDelay(1200, withTiming(1, { duration: 800 }));
    subtitleTranslateY.value = withDelay(1200, withTiming(0, { duration: 800 }));

    const timer = setTimeout(() => {
      finishAnimation();
    }, totalAnimationTime);

    return () => clearTimeout(timer);
  }, [totalAnimationTime]);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
    transform: [{ translateY: subtitleTranslateY.value }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      {/* Render icons first so they appear behind the text */}
      {iconConfigs.map((config, index) => (
        <FlyingIcon
          key={index}
          config={config}
          screenHeight={height}
          screenWidth={width}
        />
      ))}

      <SafeAreaView style={styles.content}>
        {/* Top Section: App Name */}
        <View style={styles.topSection}>
          <Animated.Text style={[styles.title, titleStyle, { color: onboardingColors.text }]}>
            Nurvo
          </Animated.Text>
        </View>

        {/* Center Section: Subtitle */}
        <View style={styles.centerSection}>
          <Animated.Text style={[styles.subtitle, subtitleStyle, { color: onboardingColors.textMuted }]}>
            Let's get you where you want to be!
          </Animated.Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  topSection: {
    paddingTop: 40,
    alignItems: 'center',
    zIndex: 20,
  },
  centerSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 20,
    paddingBottom: 100, // Visual balance
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 52,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 32,
    textAlign: 'center',
    lineHeight: 42,
  },
});
