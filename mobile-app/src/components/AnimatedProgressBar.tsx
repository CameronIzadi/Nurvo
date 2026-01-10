import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  withDelay,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { motion } from '../config/designSystem';

interface AnimatedProgressBarProps {
  /** Progress value from 0 to 1 */
  progress: number;
  /** Gradient colors for the fill bar */
  colors: readonly [string, string, ...string[]];
  /** Background track color */
  trackColor?: string;
  /** Height of the progress bar */
  height?: number;
  /** Border radius */
  borderRadius?: number;
  /** Animation duration in ms */
  duration?: number;
  /** Delay before animation starts in ms */
  delay?: number;
  /** Additional styles for the container */
  style?: ViewStyle;
  /** Whether to animate (default: true) */
  animated?: boolean;
}

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  progress,
  colors,
  trackColor = 'rgba(255, 255, 255, 0.08)',
  height = 6,
  borderRadius = 3,
  duration = motion.progress.duration,
  delay = 0,
  style,
  animated = true,
}) => {
  const animatedProgress = useSharedValue(animated ? 0 : progress);

  useEffect(() => {
    if (animated) {
      animatedProgress.value = withDelay(
        delay,
        withTiming(Math.min(Math.max(progress, 0), 1), {
          duration,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        })
      );
    } else {
      animatedProgress.value = Math.min(Math.max(progress, 0), 1);
    }
  }, [progress, animated, duration, delay, animatedProgress]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
  }));

  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: trackColor,
          height,
          borderRadius,
        },
        style,
      ]}
    >
      <AnimatedLinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.fill,
          {
            height,
            borderRadius,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
});

export default React.memo(AnimatedProgressBar);
