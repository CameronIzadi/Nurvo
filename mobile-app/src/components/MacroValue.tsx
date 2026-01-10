import React from 'react';
import { View, Text, StyleSheet, TextStyle } from 'react-native';
import { typography, colors, motion } from '../config/designSystem';
import DataValue from './DataValue';

type MacroType = 'calories' | 'protein' | 'carbs' | 'fat';
type MacroValueSize = 'large' | 'medium' | 'small';

interface MacroValueProps {
  type: MacroType;
  current: number;
  target?: number;
  size?: MacroValueSize;
  animate?: boolean;
  showUnit?: boolean;
  style?: TextStyle;
}

const MACRO_UNITS: Record<MacroType, string> = {
  calories: '',
  protein: 'g',
  carbs: 'g',
  fat: 'g',
};

const MacroValue: React.FC<MacroValueProps> = ({
  type,
  current,
  target,
  size = 'medium',
  animate = true,
  showUnit = true,
  style,
}) => {
  const macroColor = colors.macros[type];
  const unit = showUnit ? MACRO_UNITS[type] : undefined;

  if (target !== undefined) {
    // Render current/target format
    return (
      <View style={styles.container}>
        <DataValue
          value={current}
          format="integer"
          color={macroColor}
          size={size}
          animate={animate}
          style={style}
        />
        <Text
          style={[
            styles.separator,
            SIZE_STYLES[size].separator,
            { color: colors.text.soft },
          ]}
        >
          /
        </Text>
        <DataValue
          value={target}
          format="integer"
          unit={unit}
          color={colors.text.muted}
          size={size}
          animate={false}
          style={style}
        />
      </View>
    );
  }

  // Render single value
  return (
    <DataValue
      value={current}
      format="integer"
      unit={unit}
      color={macroColor}
      size={size}
      animate={animate}
      style={style}
    />
  );
};

const SIZE_STYLES: Record<MacroValueSize, { separator: TextStyle }> = {
  large: {
    separator: {
      ...typography.dataLarge,
      fontVariant: ['tabular-nums'],
    },
  },
  medium: {
    separator: {
      ...typography.dataMedium,
      fontVariant: ['tabular-nums'],
    },
  },
  small: {
    separator: {
      ...typography.dataSmall,
      fontVariant: ['tabular-nums'],
    },
  },
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  separator: {
    marginHorizontal: 2,
  },
});

export default React.memo(MacroValue);
