import React from 'react';
import Animated, {
  FadeInUp,
  FadeInDown,
  SlideInRight,
  SlideInLeft,
  Layout,
} from 'react-native-reanimated';
import { ViewStyle } from 'react-native';
import { motion } from '../config/designSystem';

type EnteringAnimation = 'fadeInUp' | 'fadeInDown' | 'slideInRight' | 'slideInLeft';

interface AnimatedListItemProps {
  children: React.ReactNode;
  /** Index of the item in the list (for stagger calculation) */
  index: number;
  /** Base delay before first item animates (ms) */
  baseDelay?: number;
  /** Delay between each item (ms) */
  staggerDelay?: number;
  /** Animation duration (ms) */
  duration?: number;
  /** Type of entering animation */
  animation?: EnteringAnimation;
  /** Whether to animate layout changes */
  animateLayout?: boolean;
  /** Additional styles */
  style?: ViewStyle;
}

/**
 * Wrap list items in this component for staggered entering animations.
 *
 * Usage:
 * ```tsx
 * {items.map((item, index) => (
 *   <AnimatedListItem key={item.id} index={index}>
 *     <MyCard data={item} />
 *   </AnimatedListItem>
 * ))}
 * ```
 */
const AnimatedListItem: React.FC<AnimatedListItemProps> = ({
  children,
  index,
  baseDelay = motion.stagger.delayChildren,
  staggerDelay = motion.stagger.staggerChildren,
  duration = 350,
  animation = 'fadeInUp',
  animateLayout = false,
  style,
}) => {
  const delay = baseDelay + index * staggerDelay;

  const getEnteringAnimation = () => {
    switch (animation) {
      case 'fadeInUp':
        return FadeInUp.duration(duration).delay(delay).springify().damping(15);
      case 'fadeInDown':
        return FadeInDown.duration(duration).delay(delay).springify().damping(15);
      case 'slideInRight':
        return SlideInRight.duration(duration).delay(delay).springify().damping(15);
      case 'slideInLeft':
        return SlideInLeft.duration(duration).delay(delay).springify().damping(15);
      default:
        return FadeInUp.duration(duration).delay(delay).springify().damping(15);
    }
  };

  return (
    <Animated.View
      entering={getEnteringAnimation()}
      layout={animateLayout ? Layout.springify().damping(15) : undefined}
      style={style}
    >
      {children}
    </Animated.View>
  );
};

export default React.memo(AnimatedListItem);
