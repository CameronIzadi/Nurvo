import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { INTENSITY_LEVELS } from '../../config/constants';

export default function PersonalInfoScreen() {
  const { user } = useUser();
  const { theme, appColors } = useTheme();
  const profile = user?.profile;

  const cardGradient = appColors.cardGradient;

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

  const InfoRow = ({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) => (
    <View style={[styles.infoRow, { borderBottomColor: appColors.divider }]}>
      <View style={styles.infoLeft}>
        <MaterialCommunityIcons name={icon as any} size={20} color={color} />
        <Text variant="bodyLarge" style={[styles.infoLabel, { color: appColors.textMuted }]}>{label}</Text>
      </View>
      <Text variant="bodyLarge" style={[styles.infoValue, { color: appColors.cardText }]}>{value}</Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Basic Info Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.section}
        >
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
            Basic Info
          </Text>
          <InfoRow icon="gender-male-female" label="Gender" value={formatGender(profile?.gender)} color="#13c8ec" />
          <InfoRow icon="cake-variant" label="Age" value={`${profile?.age || '-'} years`} color="#FF9800" />
          <InfoRow icon="human-male-height" label="Height" value={formatHeight(profile?.height_cm)} color="#4CAF50" />
          <InfoRow icon="scale-bathroom" label="Weight" value={formatWeight(profile?.weight_kg)} color="#9C27B0" />
        </LinearGradient>

        {/* Goals Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.section}
        >
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
            Goals
          </Text>
          <InfoRow icon="target" label="Goal" value={formatGoal(profile?.goal)} color="#13c8ec" />
          <InfoRow icon="speedometer" label="Intensity" value={formatIntensity(profile?.intensity)} color="#FF6B35" />
          <InfoRow
            icon="trending-down"
            label="Target Change"
            value={`${profile?.target_weight_change_per_week || '-'} lbs/week`}
            color="#FFC107"
          />
        </LinearGradient>

        {/* Info Card */}
        <LinearGradient
          colors={['#1E3A5F', '#2A4A6F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color="#64B5F6" />
          <Text variant="labelMedium" style={[styles.infoCardBadge, { color: theme.colors.primary }]}>
            INFO
          </Text>
        </View>
        <Text variant="bodyMedium" style={[styles.infoCardText, { color: appColors.textSoft }]}>
          To update your personal information, please contact support or complete the onboarding process again.
        </Text>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },

  // Sections
  section: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginBottom: 20,
  },

  // Info Rows
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoLabel: {
    color: '#B0BEC5',
  },
  infoValue: {
    color: '#E8EEF2',
    fontWeight: '600',
  },

  // Info Card
  infoCard: {
    padding: 20,
    borderRadius: 20,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoCardBadge: {
    color: '#64B5F6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoCardText: {
    color: '#90CAF9',
    lineHeight: 20,
  },
});
