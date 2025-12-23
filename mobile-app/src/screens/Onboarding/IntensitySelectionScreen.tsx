import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, Intensity } from '../../context/UserContext';
import { INTENSITY_LEVELS } from '../../config/constants';

type IntensitySelectionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'IntensitySelection'>;
};

const intensities: { id: Intensity; emoji: string }[] = [
  { id: 'low', emoji: '🐢' },
  { id: 'medium', emoji: '🚶' },
  { id: 'high', emoji: '🏃' },
];

export default function IntensitySelectionScreen({ navigation }: IntensitySelectionScreenProps) {
  const { user, updateProfile } = useUser();
  const [selectedIntensity, setSelectedIntensity] = useState<Intensity | null>(null);

  const isLosing = user?.profile?.goal === 'lose_weight';
  const isGaining = user?.profile?.goal === 'gain_weight';

  const handleContinue = async () => {
    if (!selectedIntensity) return;

    const intensityData = INTENSITY_LEVELS[selectedIntensity];
    await updateProfile({
      intensity: selectedIntensity,
      target_weight_change_per_week: intensityData.weight_change_per_week,
    });
    navigation.navigate('PersonalInfo');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepIndicator}>Step 2 of 6</Text>
          <Text variant="headlineMedium" style={styles.title}>
            How intense do you want to go?
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            {isLosing
              ? 'Higher intensity means faster weight loss but requires more discipline'
              : isGaining
              ? 'Higher intensity means faster muscle gain with strict eating'
              : 'Choose how strictly you want to follow your plan'}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {intensities.map((intensity) => {
            const data = INTENSITY_LEVELS[intensity.id];
            return (
              <TouchableOpacity
                key={intensity.id}
                onPress={() => setSelectedIntensity(intensity.id)}
                activeOpacity={0.7}
              >
                <Surface
                  style={[
                    styles.optionCard,
                    selectedIntensity === intensity.id && styles.optionCardSelected,
                  ]}
                  elevation={selectedIntensity === intensity.id ? 3 : 1}
                >
                  <Text style={styles.optionEmoji}>{intensity.emoji}</Text>
                  <View style={styles.optionTextContainer}>
                    <Text
                      variant="titleLarge"
                      style={[
                        styles.optionTitle,
                        selectedIntensity === intensity.id && styles.optionTitleSelected,
                      ]}
                    >
                      {data.label}
                    </Text>
                    <Text variant="bodyMedium" style={styles.optionDescription}>
                      {data.description}
                    </Text>
                    <View style={styles.weightChangeContainer}>
                      <Text variant="labelLarge" style={styles.weightChangeLabel}>
                        {isLosing ? 'Lose' : isGaining ? 'Gain' : 'Change'}:
                      </Text>
                      <Text variant="titleMedium" style={styles.weightChangeValue}>
                        {data.weight_change_per_week} lbs/week
                      </Text>
                    </View>
                  </View>
                </Surface>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            contentStyle={styles.buttonContent}
          >
            Back
          </Button>
          <Button
            mode="contained"
            onPress={handleContinue}
            disabled={!selectedIntensity}
            style={styles.continueButton}
            contentStyle={styles.buttonContent}
          >
            Continue
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  header: {
    marginBottom: 24,
  },
  stepIndicator: {
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#757575',
    marginTop: 8,
  },
  optionsContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },
  optionEmoji: {
    fontSize: 40,
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    color: '#212121',
    fontWeight: '600',
  },
  optionTitleSelected: {
    color: '#4CAF50',
  },
  optionDescription: {
    color: '#757575',
    marginTop: 4,
  },
  weightChangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#F5F5F5',
    padding: 8,
    borderRadius: 8,
  },
  weightChangeLabel: {
    color: '#757575',
    marginRight: 8,
  },
  weightChangeValue: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  backButton: {
    flex: 1,
    borderRadius: 12,
  },
  continueButton: {
    flex: 2,
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
