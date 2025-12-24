import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from '../../context/UserContext';
import { INTENSITY_LEVELS } from '../../config/constants';

export default function PersonalInfoScreen() {
  const { user } = useUser();
  const profile = user?.profile;

  const formatHeight = (cm: number | undefined) => {
    if (!cm) return '-';
    const totalInches = cm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${feet}'${inches}"`;
  };

  const formatWeight = (kg: number | undefined) => {
    if (!kg) return '-';
    return `${Math.round(kg * 2.205)} lbs`;
  };

  const formatGender = (gender: string | undefined) => {
    if (!gender) return '-';
    return gender.charAt(0).toUpperCase() + gender.slice(1);
  };

  const formatGoal = (goal: string | undefined) => {
    switch (goal) {
      case 'lose_weight':
        return 'Lose Weight';
      case 'gain_weight':
        return 'Gain Weight';
      case 'maintain':
        return 'Maintain Weight';
      default:
        return '-';
    }
  };

  const formatIntensity = (intensity: string | undefined) => {
    if (!intensity) return '-';
    const level = INTENSITY_LEVELS[intensity as keyof typeof INTENSITY_LEVELS];
    return level?.label || intensity;
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Basic Info
          </Text>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Gender</Text>
            <Text variant="bodyMedium" style={styles.value}>{formatGender(profile?.gender)}</Text>
          </View>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Age</Text>
            <Text variant="bodyMedium" style={styles.value}>{profile?.age || '-'} years</Text>
          </View>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Height</Text>
            <Text variant="bodyMedium" style={styles.value}>{formatHeight(profile?.height_cm)}</Text>
          </View>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Weight</Text>
            <Text variant="bodyMedium" style={styles.value}>{formatWeight(profile?.weight_kg)}</Text>
          </View>
        </Surface>

        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Goals
          </Text>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Goal</Text>
            <Text variant="bodyMedium" style={styles.value}>{formatGoal(profile?.goal)}</Text>
          </View>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Intensity</Text>
            <Text variant="bodyMedium" style={styles.value}>{formatIntensity(profile?.intensity)}</Text>
          </View>
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>Target Change</Text>
            <Text variant="bodyMedium" style={styles.value}>
              {profile?.target_weight_change_per_week || '-'} lbs/week
            </Text>
          </View>
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <Text variant="bodySmall" style={styles.infoText}>
            To update your personal information, please contact support or complete the onboarding process again.
          </Text>
        </Surface>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#212121',
    fontWeight: '600',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  label: {
    color: '#757575',
  },
  value: {
    color: '#212121',
    fontWeight: '500',
  },
  infoCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#E3F2FD',
  },
  infoText: {
    color: '#1565C0',
    textAlign: 'center',
  },
});
