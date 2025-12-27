import React, { useState, useRef, useCallback } from 'react';
import { View, StyleSheet, PanResponder, Dimensions } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Path, Circle, Line, G, Text as SvgText } from 'react-native-svg';

type DataPoint = {
  date: string;
  label: string;
  value: number;
};

type Props = {
  data: DataPoint[];
  width?: number;
  height?: number;
  lineColor?: string;
  pointColor?: string;
  activePointColor?: string;
  gridColor?: string;
  labelColor?: string;
  valueFormatter?: (value: number) => string;
  showGrid?: boolean;
  todayIndex?: number;
  showYAxisTicks?: boolean;
  axisLabelX?: string;
  axisLabelY?: string;
  showXAxisLabels?: boolean;
};

const DEFAULT_WIDTH = Dimensions.get('window').width - 80;
const DEFAULT_HEIGHT = 120;
const PADDING_LEFT = 24;
const PADDING_RIGHT = 24;
const PADDING_TOP = 32;
const PADDING_BOTTOM = 28;

export default function InteractiveLineGraph({
  data,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  lineColor = '#13c8ec',
  pointColor = '#13c8ec',
  activePointColor = '#FF6B35',
  gridColor = 'rgba(255, 255, 255, 0.08)',
  labelColor = '#90A4AE',
  valueFormatter = (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`,
  showGrid = true,
  todayIndex,
  showYAxisTicks = false,
  axisLabelX,
  axisLabelY,
  showXAxisLabels = true,
}: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [tooltipSize, setTooltipSize] = useState({ width: 0, height: 0 });

  const showYAxis = showYAxisTicks || Boolean(axisLabelY);
  const paddingLeft = showYAxis ? 52 : PADDING_LEFT;
  const paddingRight = PADDING_RIGHT;
  const paddingTop = PADDING_TOP;
  const paddingBottom = showXAxisLabels ? PADDING_BOTTOM : 16;

  const graphWidth = width - paddingLeft - paddingRight;
  const graphHeight = height - paddingTop - paddingBottom;

  const values = data.map((d) => d.value);
  const minValue = Math.min(...values, 0);
  const maxValue = Math.max(...values, 0);
  const valueRange = maxValue - minValue || 1;
  const padding = valueRange * 0.15;
  const adjustedMin = minValue - padding;
  const adjustedMax = maxValue + padding;
  const adjustedRange = adjustedMax - adjustedMin;

  const getX = useCallback(
    (index: number) => paddingLeft + (index / (data.length - 1 || 1)) * graphWidth,
    [data.length, graphWidth, paddingLeft]
  );

  const getY = useCallback(
    (value: number) => paddingTop + (1 - (value - adjustedMin) / adjustedRange) * graphHeight,
    [adjustedMin, adjustedRange, graphHeight, paddingTop]
  );

  const linePath = data
    .map((d, i) => {
      const x = getX(i);
      const y = getY(d.value);
      return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
    })
    .join(' ');

  const zeroY = getY(0);

  const handleTouch = useCallback(
    (locationX: number) => {
      const relX = locationX - paddingLeft;
      const stepWidth = graphWidth / (data.length - 1 || 1);
      let closestIndex = Math.round(relX / stepWidth);
      closestIndex = Math.max(0, Math.min(closestIndex, data.length - 1));
      setActiveIndex(closestIndex);
    },
    [graphWidth, data.length, paddingLeft]
  );

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        handleTouch(evt.nativeEvent.locationX);
      },
      onPanResponderMove: (evt) => {
        handleTouch(evt.nativeEvent.locationX);
      },
      onPanResponderRelease: () => {
        setActiveIndex(null);
      },
      onPanResponderTerminate: () => {
        setActiveIndex(null);
      },
    })
  ).current;

  const activeData = activeIndex !== null ? data[activeIndex] : null;
  const activePoint =
    activeIndex !== null && data[activeIndex]
      ? { x: getX(activeIndex), y: getY(data[activeIndex].value) }
      : null;
  const tooltipWidth = tooltipSize.width || 90;
  const tooltipHeight = tooltipSize.height || 34;
  const tooltipLeft = activePoint
    ? Math.min(Math.max(activePoint.x - tooltipWidth / 2, 0), Math.max(0, width - tooltipWidth))
    : 0;
  const tooltipTop = activePoint
    ? Math.min(
        Math.max(activePoint.y - tooltipHeight - 10, 4),
        Math.max(4, height - tooltipHeight - 4)
      )
    : 0;
  const yTickValues = showYAxisTicks
    ? Array.from(new Set([adjustedMax, 0, adjustedMin].map((value) => Number(value.toFixed(1)))))
    : [];

  return (
    <View style={[styles.container, { width, height }]}>
      {activeData && (
        <View
          style={[styles.tooltip, { left: tooltipLeft, top: tooltipTop }]}
          onLayout={(event) =>
            setTooltipSize({
              width: event.nativeEvent.layout.width,
              height: event.nativeEvent.layout.height,
            })
          }
          pointerEvents="none"
        >
          <Text style={styles.tooltipDate}>{activeData.label}</Text>
          <Text style={styles.tooltipValue}>{valueFormatter(activeData.value)} lbs</Text>
        </View>
      )}
      <Svg width={width} height={height} {...panResponder.panHandlers}>
        {showGrid && (
          <Line
            x1={paddingLeft}
            y1={zeroY}
            x2={width - paddingRight}
            y2={zeroY}
            stroke={gridColor}
            strokeWidth={1}
            strokeDasharray="4,4"
          />
        )}

        <Path d={linePath} stroke={lineColor} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />

        {yTickValues.map((value) => (
          <SvgText
            key={`y-tick-${value}`}
            x={paddingLeft - 8}
            y={getY(value) + 3}
            fill={labelColor}
            fontSize="10"
            textAnchor="end"
          >
            {valueFormatter(value)}
          </SvgText>
        ))}

        {axisLabelY ? (
          <SvgText
            x={4}
            y={12}
            fill={labelColor}
            fontSize="10"
            textAnchor="start"
          >
            {axisLabelY}
          </SvgText>
        ) : null}

        {axisLabelX ? (
          <SvgText
            x={paddingLeft + graphWidth / 2}
            y={height - 4}
            fill={labelColor}
            fontSize="10"
            textAnchor="middle"
          >
            {axisLabelX}
          </SvgText>
        ) : null}

        {data.map((d, i) => {
          const x = getX(i);
          const y = getY(d.value);
          const isActive = activeIndex === i;
          const isToday = todayIndex === i;

          return (
            <G key={d.date}>
              <Circle
                cx={x}
                cy={y}
                r={isActive ? 8 : isToday ? 6 : 4}
                fill={isActive ? activePointColor : pointColor}
              />
              {isToday && !isActive && (
                <Circle
                  cx={x}
                  cy={y}
                  r={8}
                  fill="transparent"
                  stroke={pointColor}
                  strokeWidth={1.5}
                  opacity={0.5}
                />
              )}
            </G>
          );
        })}
      </Svg>

      {showXAxisLabels ? (
        <View style={[styles.labels, { left: paddingLeft, right: paddingRight }]}>
          {data.map((d, i) => {
            const isToday = todayIndex === i;
            return (
              <Text
                key={d.date}
                style={[styles.label, { color: labelColor }, isToday && styles.labelToday]}
              >
                {d.label}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  tooltip: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 10,
  },
  tooltipDate: {
    color: '#B0BEC5',
    fontSize: 11,
    fontWeight: '600',
  },
  tooltipValue: {
    color: '#E8EEF2',
    fontSize: 14,
    fontWeight: '700',
  },
  labels: {
    position: 'absolute',
    bottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 11,
    textAlign: 'center',
    width: 16,
  },
  labelToday: {
    fontWeight: '700',
    color: '#13c8ec',
  },
});
