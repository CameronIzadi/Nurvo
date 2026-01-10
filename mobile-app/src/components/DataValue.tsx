import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, TextStyle } from 'react-native';
import { typography, colors, motion } from '../config/designSystem';

type DataValueSize = 'hero' | 'large' | 'medium' | 'small';
type DataValueFormat = 'integer' | 'decimal' | 'signed' | 'signedDecimal';

interface DataValueProps {
  value: number;
  format?: DataValueFormat;
  decimals?: number;
  unit?: string;
  color?: string;
  size?: DataValueSize;
  animate?: boolean;
  duration?: number;
  style?: TextStyle;
  unitStyle?: TextStyle;
}

const SIZE_CONFIG: Record<DataValueSize, { value: TextStyle; unit: TextStyle }> = {
  hero: {
    value: {
      ...typography.displayLarge,
      fontVariant: ['tabular-nums'],
    },
    unit: {
      ...typography.headlineMedium,
      fontVariant: ['tabular-nums'],
    },
  },
  large: {
    value: {
      ...typography.dataLarge,
      fontVariant: ['tabular-nums'],
    },
    unit: {
      ...typography.bodyLarge,
      fontVariant: ['tabular-nums'],
    },
  },
  medium: {
    value: {
      ...typography.dataMedium,
      fontVariant: ['tabular-nums'],
    },
    unit: {
      ...typography.bodyMedium,
      fontVariant: ['tabular-nums'],
    },
  },
  small: {
    value: {
      ...typography.dataSmall,
      fontVariant: ['tabular-nums'],
    },
    unit: {
      ...typography.bodySmall,
      fontVariant: ['tabular-nums'],
    },
  },
};

const formatValue = (
  value: number,
  format: DataValueFormat,
  decimals: number
): string => {
  const absValue = Math.abs(value);
  let formatted: string;

  switch (format) {
    case 'integer':
      formatted = Math.round(absValue).toString();
      break;
    case 'decimal':
      formatted = absValue.toFixed(decimals);
      break;
    case 'signed':
      formatted = Math.round(absValue).toString();
      return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
    case 'signedDecimal':
      formatted = absValue.toFixed(decimals);
      return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
    default:
      formatted = absValue.toFixed(decimals);
  }

  return formatted;
};

const DataValue: React.FC<DataValueProps> = ({
  value,
  format = 'integer',
  decimals = 1,
  unit,
  color = colors.text.primary,
  size = 'medium',
  animate = true,
  duration = motion.countUp.duration,
  style,
  unitStyle,
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const [displayValue, setDisplayValue] = React.useState(animate ? 0 : value);
  const sizeConfig = SIZE_CONFIG[size];

  useEffect(() => {
    if (!animate) {
      setDisplayValue(value);
      return;
    }

    animatedValue.setValue(0);

    const animation = Animated.timing(animatedValue, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    const listener = animatedValue.addListener(({ value: animValue }) => {
      setDisplayValue(animValue);
    });

    animation.start();

    return () => {
      animatedValue.removeListener(listener);
      animation.stop();
    };
  }, [value, animate, duration, animatedValue]);

  const formattedValue = formatValue(displayValue, format, decimals);

  return (
    <View style={styles.container}>
      <Text
        style={[
          sizeConfig.value,
          { color },
          style,
        ]}
      >
        {formattedValue}
      </Text>
      {unit && (
        <Text
          style={[
            sizeConfig.unit,
            styles.unit,
            { color },
            unitStyle,
          ]}
        >
          {unit}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  unit: {
    marginLeft: 4,
    opacity: 0.7,
  },
});

export default React.memo(DataValue);
