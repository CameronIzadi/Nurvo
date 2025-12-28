import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Chip } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';

export default function MedicalConditionsEditScreen() {
  const { user } = useUser();
  const { theme, appColors } = useTheme();
  const profile = user?.profile;

  const cardGradient = appColors.cardGradient;

  const conditions = profile?.medical_conditions || [];

  const getConditionLabel = (id: string) => {
    const condition = MEDICAL_CONDITIONS.find((c) => c.id === id);
    return condition?.label || id;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Medical Conditions Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="medical-bag" size={22} color="#FF9800" />
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Medical Conditions
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.sectionSubtitle, { color: appColors.textSoft }]}>
            These conditions affect how we calculate your metabolism and weight projections.
          </Text>
          {conditions.length > 0 ? (
            <View style={styles.chipContainer}>
              {conditions.map((conditionId) => (
                <Chip
                  key={conditionId}
                  style={styles.conditionChip}
                  textStyle={styles.conditionChipText}
                  icon={() => <MaterialCommunityIcons name="heart-pulse" size={16} color="#FF9800" />}
                >
                  {getConditionLabel(conditionId)}
                </Chip>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              No medical conditions specified
            </Text>
          )}
        </LinearGradient>

        {/* Disclaimer Card */}
        <LinearGradient
          colors={['#3E2723', '#4E342E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.disclaimerCard}
        >
          <View style={styles.disclaimerHeader}>
            <MaterialCommunityIcons name="shield-alert-outline" size={20} color="#FFAB91" />
            <Text variant="labelMedium" style={[styles.disclaimerBadge, { color: theme.colors.primary }]}>
              DISCLAIMER
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.disclaimerText, { color: appColors.textSoft }]}>
            This information is kept private and only used to improve the accuracy of your weight projections. We are not medical professionals and this app does not provide medical advice.
          </Text>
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
            To update your medical conditions, please contact support.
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

  // Medical Conditions Section
  section: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },
  sectionSubtitle: {
    color: '#90A4AE',
    marginBottom: 20,
    lineHeight: 20,
  },

  // Chips
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  conditionChip: {
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    borderWidth: 1,
    borderColor: '#FF9800',
  },
  conditionChipText: {
    color: '#FFB74D',
    fontWeight: '600',
  },
  emptyText: {
    color: '#78909C',
    fontStyle: 'italic',
  },

  // Disclaimer Card
  disclaimerCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 24,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  disclaimerBadge: {
    color: '#FFAB91',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disclaimerText: {
    color: '#FFCCBC',
    lineHeight: 20,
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
