import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type BirthdayScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Birthday'>;
};

const ITEM_HEIGHT = 48;
const VISIBLE_ITEMS = 5;

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const days = Array.from({ length: 31 }, (_, i) => i + 1);
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

export default function BirthdayScreen({ navigation }: BirthdayScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);

  // Parse existing birthday or use defaults
  const existingDate = data.birthday ? new Date(data.birthday) : null;
  const [selectedMonth, setSelectedMonth] = useState(existingDate?.getMonth() ?? 0);
  const [selectedDay, setSelectedDay] = useState(existingDate?.getDate() ?? 15);
  const [selectedYear, setSelectedYear] = useState(existingDate?.getFullYear() ?? 1990);

  const monthListRef = useRef<FlatList>(null);
  const dayListRef = useRef<FlatList>(null);
  const yearListRef = useRef<FlatList>(null);

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    // Create date string in ISO format
    const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    setField('birthday', dateStr);
    navigation.navigate('Height');
  };

  const handleMomentumScrollEnd = useCallback(
    (setter: (value: number) => void, values: any[]) =>
      (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const y = event.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, values.length - 1));
        setter(typeof values[clampedIndex] === 'string' ? clampedIndex : values[clampedIndex]);
      },
    []
  );

  const renderPickerItem = useCallback(
    (item: string | number, index: number, selectedIndex: number, isMonth = false) => {
      const isSelected = isMonth ? index === selectedIndex : item === selectedIndex;
      return (
        <View style={styles.pickerItem}>
          <Text
            style={[
              styles.pickerItemText,
              { color: onboardingColors.textMuted },
              isSelected && { color: onboardingColors.text, fontWeight: '600' },
            ]}
          >
            {item}
          </Text>
        </View>
      );
    },
    [onboardingColors]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    []
  );

  // Calculate max days for selected month/year
  const maxDays = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const validDay = Math.min(selectedDay, maxDays);
  if (validDay !== selectedDay) {
    setSelectedDay(validDay);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={6}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            When is your birthday?
          </Text>
        </View>

        <View style={styles.pickerContainer}>
          <View style={[styles.selectionHighlight, { backgroundColor: onboardingColors.surface }]} />

          <View style={styles.pickerRow}>
            {/* Month Picker */}
            <View style={styles.pickerColumn}>
              <FlatList
                ref={monthListRef}
                data={months}
                keyExtractor={(item) => item}
                renderItem={({ item, index }) => renderPickerItem(item, index, selectedMonth, true)}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumScrollEnd(setSelectedMonth, months)}
                contentContainerStyle={{
                  paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
                }}
                initialScrollIndex={selectedMonth}
              />
            </View>

            {/* Day Picker */}
            <View style={[styles.pickerColumn, styles.dayColumn]}>
              <FlatList
                ref={dayListRef}
                data={days.slice(0, maxDays)}
                keyExtractor={(item) => String(item)}
                renderItem={({ item, index }) => renderPickerItem(item, index, selectedDay)}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumScrollEnd(setSelectedDay, days.slice(0, maxDays))}
                contentContainerStyle={{
                  paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
                }}
                initialScrollIndex={Math.min(selectedDay - 1, maxDays - 1)}
              />
            </View>

            {/* Year Picker */}
            <View style={styles.pickerColumn}>
              <FlatList
                ref={yearListRef}
                data={years}
                keyExtractor={(item) => String(item)}
                renderItem={({ item, index }) => renderPickerItem(item, index, selectedYear)}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumScrollEnd(setSelectedYear, years)}
                contentContainerStyle={{
                  paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
                }}
                initialScrollIndex={years.indexOf(selectedYear)}
              />
            </View>
          </View>
        </View>

        <View style={styles.spacer} />

        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: onboardingColors.buttonEnabled }]}
          onPress={handleContinue}
          activeOpacity={0.8}
        >
          <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
            Next
          </Text>
        </TouchableOpacity>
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
  header: {
    marginBottom: 40,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  pickerContainer: {
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    overflow: 'hidden',
    position: 'relative',
  },
  selectionHighlight: {
    position: 'absolute',
    top: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    zIndex: -1,
  },
  pickerRow: {
    flexDirection: 'row',
    flex: 1,
  },
  pickerColumn: {
    flex: 2,
    overflow: 'hidden',
  },
  dayColumn: {
    flex: 1,
  },
  pickerItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    fontSize: 20,
  },
  spacer: {
    flex: 1,
  },
  continueButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
