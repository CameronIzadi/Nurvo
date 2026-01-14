import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle, DimensionValue } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

interface SkeletonCardProps {
  style?: ViewStyle;
}

interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number;
  lastLineWidth?: string;
  style?: ViewStyle;
}

/**
 * Base Skeleton component with shimmer animation
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const { isDark } = useTheme();
  const shimmerProgress = useSharedValue(0);

  useEffect(() => {
    shimmerProgress.value = withRepeat(
      withTiming(1, {
        duration: 1200,
        easing: Easing.bezier(0.4, 0, 0.6, 1),
      }),
      -1,
      false
    );
  }, [shimmerProgress]);

  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      shimmerProgress.value,
      [0, 1],
      [-200, 200]
    );

    return {
      transform: [{ translateX }],
    };
  });

  // Theme-aware colors
  const baseColor = isDark ? '#27272A' : '#E5E5E7';
  const shimmerColors = isDark
    ? ['transparent', 'rgba(255, 255, 255, 0.08)', 'transparent']
    : ['transparent', 'rgba(255, 255, 255, 0.6)', 'transparent'];

  return (
    <View
      style={[
        styles.skeleton,
        {
          width: typeof width === 'number' ? width : width,
          height,
          borderRadius,
          backgroundColor: baseColor,
        },
        style,
      ]}
    >
      <Animated.View style={[styles.shimmerContainer, animatedStyle]}>
        <LinearGradient
          colors={shimmerColors as [string, string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.shimmer}
        />
      </Animated.View>
    </View>
  );
};

/**
 * Skeleton for text content with multiple lines
 */
export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 3,
  lineHeight = 14,
  lastLineWidth = '60%',
  style,
}) => {
  return (
    <View style={[styles.textContainer, style]}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          width={index === lines - 1 ? lastLineWidth : '100%'}
          height={lineHeight}
          borderRadius={4}
          style={index < lines - 1 ? styles.textLine : undefined}
        />
      ))}
    </View>
  );
};

/**
 * Skeleton for card-style loading state
 */
export const SkeletonCard: React.FC<SkeletonCardProps> = ({ style }) => {
  const { appColors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: appColors.surface },
        style,
      ]}
    >
      {/* Header row */}
      <View style={styles.cardHeader}>
        <Skeleton width={44} height={44} borderRadius={12} />
        <View style={styles.cardHeaderText}>
          <Skeleton width="70%" height={16} borderRadius={4} />
          <Skeleton width="40%" height={12} borderRadius={4} style={styles.cardSubtitle} />
        </View>
      </View>
      {/* Content */}
      <SkeletonText lines={2} lineHeight={12} style={styles.cardContent} />
    </View>
  );
};

/**
 * Skeleton for hero/stat card
 */
export const SkeletonHeroCard: React.FC<SkeletonCardProps> = ({ style }) => {
  const { appColors } = useTheme();

  return (
    <View
      style={[
        styles.heroCard,
        { backgroundColor: appColors.surface },
        style,
      ]}
    >
      {/* Badge */}
      <Skeleton width={100} height={24} borderRadius={12} style={styles.heroBadge} />
      {/* Big number */}
      <Skeleton width={180} height={56} borderRadius={8} style={styles.heroValue} />
      {/* Label */}
      <Skeleton width={120} height={14} borderRadius={4} style={styles.heroLabel} />
      {/* Footer row */}
      <View style={styles.heroFooter}>
        <Skeleton width="45%" height={12} borderRadius={4} />
        <Skeleton width="45%" height={12} borderRadius={4} />
      </View>
    </View>
  );
};

/**
 * Skeleton for list item (restaurant card, meal log, etc.)
 */
export const SkeletonListItem: React.FC<SkeletonCardProps> = ({ style }) => {
  const { appColors } = useTheme();

  return (
    <View
      style={[
        styles.listItem,
        { backgroundColor: appColors.surface },
        style,
      ]}
    >
      {/* Image placeholder */}
      <Skeleton width={64} height={64} borderRadius={12} />
      {/* Content */}
      <View style={styles.listItemContent}>
        <Skeleton width="80%" height={16} borderRadius={4} />
        <Skeleton width="50%" height={12} borderRadius={4} style={styles.listItemMeta} />
        <Skeleton width="70%" height={12} borderRadius={4} style={styles.listItemMeta} />
      </View>
      {/* Action */}
      <Skeleton width={40} height={40} borderRadius={20} />
    </View>
  );
};

/**
 * Skeleton for macro progress bars
 */
export const SkeletonMacros: React.FC<SkeletonCardProps> = ({ style }) => {
  const { appColors } = useTheme();

  return (
    <View
      style={[
        styles.macrosCard,
        { backgroundColor: appColors.surface },
        style,
      ]}
    >
      {/* Title */}
      <Skeleton width={140} height={18} borderRadius={4} style={styles.macrosTitle} />
      {/* Macro rows */}
      {[1, 2, 3, 4].map((_, index) => (
        <View key={index} style={styles.macroRow}>
          <View style={styles.macroLabel}>
            <Skeleton width={28} height={28} borderRadius={8} />
            <Skeleton width={60} height={14} borderRadius={4} style={styles.macroLabelText} />
          </View>
          <Skeleton width="60%" height={6} borderRadius={3} />
          <Skeleton width={50} height={14} borderRadius={4} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
  },
  shimmerContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  shimmer: {
    width: 200,
    height: '100%',
  },
  textContainer: {
    gap: 8,
  },
  textLine: {
    marginBottom: 0,
  },
  card: {
    padding: 16,
    borderRadius: 14,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardHeaderText: {
    flex: 1,
    gap: 6,
  },
  cardSubtitle: {
    marginTop: 2,
  },
  cardContent: {
    marginTop: 4,
  },
  heroCard: {
    padding: 24,
    borderRadius: 20,
    gap: 8,
  },
  heroBadge: {
    alignSelf: 'flex-start',
  },
  heroValue: {
    marginVertical: 8,
  },
  heroLabel: {
    marginBottom: 16,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    gap: 12,
  },
  listItemContent: {
    flex: 1,
    gap: 6,
  },
  listItemMeta: {
    marginTop: 2,
  },
  macrosCard: {
    padding: 20,
    borderRadius: 18,
    gap: 16,
  },
  macrosTitle: {
    marginBottom: 4,
  },
  macroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  macroLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 100,
  },
  macroLabelText: {
    flex: 1,
  },
});

export default Skeleton;
