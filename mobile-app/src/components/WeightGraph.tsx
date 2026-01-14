import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { Defs, LinearGradient, Stop } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';

export type WeightDataPoint = {
  date: string;
  weight: number;
  label?: string;
};

type ViewMode = 'weekly' | 'monthly' | 'yearly';

type Props = {
  data: WeightDataPoint[];
  width?: number;
  height?: number;
  startingWeight: number;
  currentWeight: number;
  unit?: 'lbs' | 'kg';
  isPro?: boolean;
  onUpgradePress?: () => void;
};

const Y_AXIS_WIDTH = 44;
const CHART_SIDE_PADDING = 4;
const DATA_POINT_SIZE = 12;
const DATA_POINT_INNER_SIZE = 6;
const LEFT_BLEED = DATA_POINT_SIZE;
const TOOLTIP_WIDTH = 76;
const TOOLTIP_HEIGHT = 28;
const TOOLTIP_GAP = 8;
const WEEKLY_LABEL_WIDTH = 32;
const WEEKLY_LABEL_HEIGHT = 18;

const formatWeight = (value: number, unit: string = 'lbs'): string => {
  return `${value.toFixed(1)}${unit}`;
};

export default function WeightGraph({
  data,
  width = 300,
  height = 300, // Increased default height
  startingWeight,
  currentWeight,
  unit = 'lbs',
  isPro = false,
  onUpgradePress,
}: Props) {
  const { appColors, isDark } = useTheme();
  const [viewMode, setViewMode] = useState<ViewMode>('weekly');

  const handleViewModeChange = (mode: ViewMode) => {
    if ((mode === 'monthly' || mode === 'yearly') && !isPro) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      onUpgradePress?.();
      return;
    }
    Haptics.selectionAsync();
    setViewMode(mode);
  };

  // Theme-aware colors
  const lineColor = '#4F8EF7';

  // X-axis label color - ensure visibility in both themes
  const xAxisLabelColor = isDark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.45)';
  // Y-axis label color
  const yAxisLabelColor = isDark ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.4)';

  // Aggregate data based on view mode
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    if (viewMode === 'weekly') {
      // Show individual data points with week labels
      const weeklyData: Map<string, { sum: number; count: number; date: string }> = new Map();

      data.forEach((point) => {
        const date = new Date(point.date);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        const weekKey = weekStart.toISOString().split('T')[0];

        const existing = weeklyData.get(weekKey);
        if (existing) {
          existing.sum += point.weight;
          existing.count += 1;
        } else {
          weeklyData.set(weekKey, { sum: point.weight, count: 1, date: weekKey });
        }
      });

      return Array.from(weeklyData.values())
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-8) // Show last 8 weeks
        .map((week, index) => ({
          value: week.sum / week.count,
          date: week.date,
          label: `W${index + 1}`,
        }));
    }

    if (viewMode === 'monthly') {
      // Aggregate by month
      const monthlyData: Map<string, { sum: number; count: number; date: string }> = new Map();

      data.forEach((point) => {
        const date = new Date(point.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        const existing = monthlyData.get(monthKey);
        if (existing) {
          existing.sum += point.weight;
          existing.count += 1;
        } else {
          monthlyData.set(monthKey, { sum: point.weight, count: 1, date: monthKey });
        }
      });

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return Array.from(monthlyData.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-12) // Show last 12 months
        .map((month) => {
          const monthIndex = parseInt(month.date.split('-')[1], 10) - 1;
          return {
            value: month.sum / month.count,
            date: month.date,
            label: monthNames[monthIndex],
          };
        });
    }

    // Yearly view
    const yearlyData: Map<string, { sum: number; count: number; date: string }> = new Map();

    data.forEach((point) => {
      const date = new Date(point.date);
      const yearKey = String(date.getFullYear());

      const existing = yearlyData.get(yearKey);
      if (existing) {
        existing.sum += point.weight;
        existing.count += 1;
      } else {
        yearlyData.set(yearKey, { sum: point.weight, count: 1, date: yearKey });
      }
    });

    return Array.from(yearlyData.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-5) // Show last 5 years
      .map((year) => ({
        value: year.sum / year.count,
        date: year.date,
        label: year.date.slice(-2), // '24', '25', etc.
      }));
  }, [data, viewMode]);

  // Calculate Y-axis range with padding
  const { minY, maxY } = useMemo(() => {
    if (processedData.length === 0) {
      return { minY: startingWeight - 5, maxY: startingWeight + 5 };
    }

    const values = processedData.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min;
    const padding = Math.max(range * 0.2, 3);

    return {
      minY: Math.floor(min - padding),
      maxY: Math.ceil(max + padding)
    };
  }, [processedData, startingWeight]);

  // Calculate total weight change
  const totalChange = currentWeight - startingWeight;
  const changeText = totalChange >= 0 ? `+${totalChange.toFixed(1)}` : totalChange.toFixed(1);

  // Empty state
  if (!data || data.length === 0) {
    return (
      <View style={[styles.container, { width, height }]}>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: appColors.textSoft }]}>
            Log meals to see your weight trend
          </Text>
        </View>
      </View>
    );
  }

  const chartData = processedData.map((point) => ({
    value: point.value,
    label: point.label,
    labelTextStyle: {
      color: xAxisLabelColor,
      fontSize: 13,
      fontWeight: '500' as const,
    },
  }));

  // Chart dimensions - more space for the graph
  const chartWidth = Math.max(
    width - (Y_AXIS_WIDTH + CHART_SIDE_PADDING) + LEFT_BLEED,
    0
  );
  const chartHeight = Math.max(height - 160, 0); // More vertical space for graph
  const isSinglePoint = chartData.length === 1;
  const spacingInsets = 22; // Consistent spacing for all aggregated views
  const singlePointInset = DATA_POINT_SIZE / 2;
  const initialSpacing = isSinglePoint ? singlePointInset : spacingInsets;
  const endSpacing = spacingInsets;

  const availableWidth = Math.max(chartWidth - initialSpacing - endSpacing, 0);
  const dataPointSpacing =
    chartData.length > 1 ? availableWidth / (chartData.length - 1) : 0;
  const valueRange = Math.max(maxY - minY, 1);

  // Custom data point with blue outline
  const renderDataPoint = () => (
    <View style={styles.dataPoint}>
      <View style={styles.dataPointInner} />
    </View>
  );

  // Custom gradient that's deeper at top (higher values), fades at bottom (lower values)
  const renderAreaGradient = () => (
    <Defs>
      <LinearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor={lineColor} stopOpacity={isDark ? 0.4 : 0.35} />
        <Stop offset="40%" stopColor={lineColor} stopOpacity={isDark ? 0.18 : 0.15} />
        <Stop offset="100%" stopColor={lineColor} stopOpacity={0.02} />
      </LinearGradient>
    </Defs>
  );

  return (
    <View style={styles.container}>
      {/* Header with current weight */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerLabel, { color: appColors.textSoft }]}>
            Current weight
          </Text>
          <View style={styles.headerValueRow}>
            <Text style={[styles.headerValue, { color: appColors.cardText }]}>
              {currentWeight.toFixed(1)}
            </Text>
            <Text style={[styles.headerUnit, { color: appColors.textMuted }]}>
              {' '}{unit}
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Text style={[
            styles.changeValue,
            { color: totalChange <= 0 ? '#22C55E' : appColors.textMuted }
          ]}>
            {changeText} {unit}
          </Text>
          <Text style={[styles.changeLabel, { color: appColors.textMuted }]}>
            total
          </Text>
        </View>
      </View>

      {/* View mode toggle */}
      <View style={[styles.toggleContainer, { backgroundColor: appColors.cardItem }]}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === 'weekly' && styles.toggleButtonActive,
            viewMode === 'weekly' && { backgroundColor: appColors.surface },
          ]}
          onPress={() => handleViewModeChange('weekly')}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.toggleText,
            { color: viewMode === 'weekly' ? appColors.text : appColors.textMuted }
          ]}>
            Weekly
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === 'monthly' && styles.toggleButtonActive,
            viewMode === 'monthly' && { backgroundColor: appColors.surface },
          ]}
          onPress={() => handleViewModeChange('monthly')}
          activeOpacity={0.7}
        >
          <View style={styles.toggleButtonContent}>
            <Text style={[
              styles.toggleText,
              { color: viewMode === 'monthly' ? appColors.text : appColors.textMuted }
            ]}>
              Monthly
            </Text>
            {!isPro && (
              <MaterialCommunityIcons name="lock" size={12} color={appColors.textMuted} style={styles.lockIcon} />
            )}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === 'yearly' && styles.toggleButtonActive,
            viewMode === 'yearly' && { backgroundColor: appColors.surface },
          ]}
          onPress={() => handleViewModeChange('yearly')}
          activeOpacity={0.7}
        >
          <View style={styles.toggleButtonContent}>
            <Text style={[
              styles.toggleText,
              { color: viewMode === 'yearly' ? appColors.text : appColors.textMuted }
            ]}>
              Yearly
            </Text>
            {!isPro && (
              <MaterialCommunityIcons name="lock" size={12} color={appColors.textMuted} style={styles.lockIcon} />
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* Chart with Y-axis on LEFT */}
      <View style={styles.chartRow}>
        {/* Y-axis labels on LEFT side like pic1 */}
        <View
          style={[styles.yAxisContainer, { height: chartHeight }]}
          pointerEvents="none"
        >
          <Text style={[styles.yAxisLabel, { color: yAxisLabelColor }]}>
            {maxY}{unit}
          </Text>
          <Text style={[styles.yAxisLabel, { color: yAxisLabelColor }]}>
            {Math.round((maxY + minY) / 2)}{unit}
          </Text>
          <Text style={[styles.yAxisLabel, { color: yAxisLabelColor }]}>
            {minY}{unit}
          </Text>
        </View>

        {/* Chart */}
        <View style={styles.chartContainer}>
          <LineChart
            data={chartData}
            width={chartWidth}
            height={chartHeight}

            // Smooth curves
            curved
            curvature={0.2}

            // Custom gradient - deeper at top (higher weight), fades at bottom
            areaChart={!isSinglePoint}
            areaGradientComponent={isSinglePoint ? undefined : renderAreaGradient}
            areaGradientId="weightGradient"

            // Line styling
            color={lineColor}
            thickness={2.5}

            // X-axis labels
            xAxisColor="transparent"
            xAxisThickness={0}

            // Hide Y-axis (we render our own on left)
            hideRules
            hideYAxisText
            yAxisThickness={0}
            yAxisLabelWidth={-1}

            // Y-axis configuration
            yAxisOffset={minY}
            maxValue={maxY - minY}
            noOfSections={2}

            // Custom data points - white center with blue outline
            hideDataPoints={false}
            customDataPoint={renderDataPoint}
            dataPointsWidth={DATA_POINT_SIZE}
            dataPointsHeight={DATA_POINT_SIZE}
            dataPointsRadius={DATA_POINT_SIZE / 2}

            // Spacing
            initialSpacing={initialSpacing}
            endSpacing={endSpacing}
            spacing={dataPointSpacing}

            // Animation
            isAnimated
            animationDuration={600}

            // Pointer Configuration for interaction (Fixed alignment and hidden line)
            pointerConfig={{
              pointerStripHeight: chartHeight,
              pointerStripColor: 'transparent', // Hide the line
              pointerStripWidth: 2, 
              pointerColor: lineColor,
              radius: 4,
              pointerLabelWidth: 20, // Hack: Small width prevents auto-adjust from snapping it right
              pointerLabelHeight: TOOLTIP_HEIGHT,
              activatePointersOnLongPress: true,
              autoAdjustPointerLabelPosition: true, // Keep on to ensure visibility
              pointerVanishDelay: 500,
              onPointerEnter: () => {
                Haptics.selectionAsync();
              },
              pointerLabelComponent: (items: any) => {
                const value = items?.[0]?.value;
                if (!Number.isFinite(value)) {
                  return null;
                }
                return (
                  <View style={{
                    width: 20, // Match the small width
                    height: TOOLTIP_HEIGHT + TOOLTIP_GAP,
                    justifyContent: 'center',
                    alignItems: 'center',
                    overflow: 'visible', // Allow tooltip to bleed out
                  }}>
                    <View style={{
                      position: 'absolute',
                      bottom: TOOLTIP_GAP + 5,
                      width: TOOLTIP_WIDTH,
                      left: -(TOOLTIP_WIDTH / 2) + 10, // Center relative to the 20px container
                      alignItems: 'center',
                    }}>
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipValue}>
                          {value.toFixed(1)}{unit}
                        </Text>
                      </View>
                      <View style={styles.tooltipArrow} />
                    </View>
                  </View>
                );
              },
            }}
          />
          <View style={[styles.weeklyLabelsRow, { width: chartWidth, height: WEEKLY_LABEL_HEIGHT }]}>
            {chartData.map((point, index) => {
              const left = initialSpacing + index * dataPointSpacing;
              const clampedLeft = Math.min(
                Math.max(left - WEEKLY_LABEL_WIDTH / 2, 0),
                Math.max(chartWidth - WEEKLY_LABEL_WIDTH, 0)
              );
              return (
                <View
                  key={`label-${point.label ?? index}`}
                  style={[styles.weeklyLabelWrap, { left: clampedLeft, width: WEEKLY_LABEL_WIDTH }]}
                >
                  <Text style={[styles.weeklyLabelText, { color: xAxisLabelColor }]}>
                    {point.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingHorizontal: 0,
  },
  headerLeft: {
    gap: 4,
  },
  headerLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  headerValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  headerValue: {
    fontSize: 36,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  headerUnit: {
    fontSize: 20,
    fontWeight: '500',
  },
  headerRight: {
    alignItems: 'flex-end',
    paddingTop: 4,
  },
  changeValue: {
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  changeLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  toggleContainer: {
    flexDirection: 'row',
    borderRadius: 20,
    padding: 3,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  toggleButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 17,
  },
  toggleButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  toggleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockIcon: {
    marginLeft: 2,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    overflow: 'visible',
  },
  yAxisContainer: {
    width: Y_AXIS_WIDTH,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 4,
    paddingTop: 0,
    paddingBottom: 25, // Account for x-axis labels
  },
  yAxisLabel: {
    fontSize: 10,
    fontWeight: '400',
    fontVariant: ['tabular-nums'],
  },
  chartContainer: {
    flex: 1,
    overflow: 'visible',
  },
  weeklyLabelsRow: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  weeklyLabelWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  weeklyLabelText: {
    fontSize: 13,
    fontWeight: '500',
  },
  tooltip: {
    backgroundColor: '#4F8EF7',
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#4F8EF7',
  },
  tooltipValue: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  singlePointContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 40,
  },
  singlePoint: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  singlePointValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  keepLogging: {
    fontSize: 13,
    textAlign: 'center',
  },
  dataPoint: {
    width: DATA_POINT_SIZE,
    height: DATA_POINT_SIZE,
    borderRadius: DATA_POINT_SIZE / 2,
    backgroundColor: '#4F8EF7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dataPointInner: {
    width: DATA_POINT_INNER_SIZE,
    height: DATA_POINT_INNER_SIZE,
    borderRadius: DATA_POINT_INNER_SIZE / 2,
    backgroundColor: '#FFFFFF',
  },
});
