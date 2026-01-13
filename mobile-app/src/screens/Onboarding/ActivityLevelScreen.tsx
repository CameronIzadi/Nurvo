import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Surface, RadioButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, ActivityLevel } from '../../context/UserContext';
import { ACTIVITY_LEVELS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getOnboardingColors } from '../../config/onboardingTheme';

type ActivityLevelScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ActivityLevel'>;
};

const activityLevels: {
  id: ActivityLevel;
  title: string;
  description: string;
  icon: string;
}[] = [
  {
    id: 'sedentary',
    title: 'Sedentary',
    description: 'Little to no exercise',
    icon: 'sofa',
  },
  {
    id: 'light',
    title: 'Lightly Active',
    description: 'Light exercise 1-3 days/week',
    icon: 'walk',
  },
  {
    id: 'moderate',
    title: 'Moderately Active',
    description: 'Moderate exercise 3-5 days/week',
    icon: 'bike',
  },
  {
    id: 'very_active',
    title: 'Very Active',
    description: 'Hard exercise 6-7 days/week',
    icon: 'run-fast',
  },
  {
    id: 'extra_active',
    title: 'Extra Active',
    description: 'Very hard exercise/physical job',
    icon: 'weight-lifter',
  },
];

export default function ActivityLevelScreen({ navigation }: ActivityLevelScreenProps) {
  const { user, updateProfile } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedLevel, setSelectedLevel] = useState<ActivityLevel>('moderate');
  const canGoBack = navigation.canGoBack();

  const isFormValid = selectedLevel !== null;
  const isMaintainGoal = user?.profile?.goal === 'maintain';

  const handleContinue = async () => {
    await updateProfile({ activity_level: selectedLevel });
    // Skip IntensitySelection for maintain goal (intensity already set)
    if (isMaintainGoal) {
      navigation.navigate('PersonalInfo');
    } else {
      navigation.navigate('IntensitySelection');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            if (canGoBack) {
              navigation.goBack();
            }
          }}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <StepIndicator currentStep={3} totalSteps={9} />

        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            How active are you{'\n'}day-to-day?
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            This helps us calculate your daily calorie needs more accurately.
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {activityLevels.map((level) => (
            <TouchableOpacity
              key={level.id}
              onPress={() => setSelectedLevel(level.id)}
              activeOpacity={0.8}
            >
              <Surface
                style={[
                  styles.optionCard,
                  { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
                  selectedLevel === level.id && { borderColor: onboardingColors.accent },
                ]}
                elevation={0}
              >
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: onboardingColors.surfaceAlt },
                    selectedLevel === level.id && { backgroundColor: onboardingColors.accentSoft },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={level.icon as any}
                    size={24}
                    color={selectedLevel === level.id ? onboardingColors.text : onboardingColors.textMuted}
                  />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text
                    variant="titleMedium"
                    style={[
                      styles.optionTitle,
                      { color: onboardingColors.text },
                    ]}
                  >
                    {level.title}
                  </Text>
                  <Text variant="bodySmall" style={[styles.optionDescription, { color: onboardingColors.textMuted }]}>
                    {level.description}
                  </Text>
                </View>
                <RadioButton
                  value={level.id}
                  status={selectedLevel === level.id ? 'checked' : 'unchecked'}
                  onPress={() => setSelectedLevel(level.id)}
                  color={selectedLevel === level.id ? onboardingColors.accent : onboardingColors.textMuted}
                />
              </Surface>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.continueButton,
            { backgroundColor: onboardingColors.buttonDisabled },
            isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
          ]}
          onPress={handleContinue}
          disabled={!isFormValid}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.continueButtonText,
              { color: onboardingColors.buttonTextDisabled },
              isFormValid && { color: onboardingColors.buttonTextEnabled },
            ]}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontWeight: '700',
    marginBottom: 12,
  },
  subtitle: {
    lineHeight: 24,
  },
  optionsContainer: {
    flex: 1,
    gap: 12,
    marginBottom: 24,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 2,
    gap: 14,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontWeight: '600',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  continueButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
