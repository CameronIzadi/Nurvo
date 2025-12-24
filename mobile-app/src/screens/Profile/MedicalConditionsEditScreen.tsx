import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface, Chip } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from '../../context/UserContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';

export default function MedicalConditionsEditScreen() {
  const { user } = useUser();
  const profile = user?.profile;

  const conditions = profile?.medical_conditions || [];

  const getConditionLabel = (id: string) => {
    const condition = MEDICAL_CONDITIONS.find((c) => c.id === id);
    return condition?.label || id;
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Medical Conditions
          </Text>
          <Text variant="bodySmall" style={styles.sectionSubtitle}>
            These conditions affect how we calculate your metabolism and weight projections.
          </Text>
          {conditions.length > 0 ? (
            <View style={styles.chipContainer}>
              {conditions.map((conditionId) => (
                <Chip key={conditionId} style={styles.chip} textStyle={styles.chipText}>
                  {getConditionLabel(conditionId)}
                </Chip>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={styles.emptyText}>
              No medical conditions specified
            </Text>
          )}
        </Surface>

        <Surface style={styles.disclaimerCard} elevation={1}>
          <Text variant="bodySmall" style={styles.disclaimerText}>
            This information is kept private and only used to improve the accuracy of your weight projections. We are not medical professionals and this app does not provide medical advice.
          </Text>
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <Text variant="bodySmall" style={styles.infoText}>
            To update your medical conditions, please contact support.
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
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: '#757575',
    marginBottom: 16,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#FFF3E0',
  },
  chipText: {
    color: '#E65100',
  },
  emptyText: {
    color: '#9E9E9E',
    fontStyle: 'italic',
  },
  disclaimerCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFF8E1',
    marginBottom: 16,
  },
  disclaimerText: {
    color: '#F57C00',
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
