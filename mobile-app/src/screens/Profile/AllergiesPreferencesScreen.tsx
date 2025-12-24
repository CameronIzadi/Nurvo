import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface, Chip } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from '../../context/UserContext';
import { COMMON_ALLERGENS } from '../../config/constants';

export default function AllergiesPreferencesScreen() {
  const { user } = useUser();
  const profile = user?.profile;

  const allergies = profile?.allergies || [];
  const foodDislikes = profile?.food_dislikes || [];

  const getAllergenLabel = (id: string) => {
    const allergen = COMMON_ALLERGENS.find((a) => a.id === id);
    return allergen?.label || id;
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Food Allergies
          </Text>
          {allergies.length > 0 ? (
            <View style={styles.chipContainer}>
              {allergies.map((allergyId) => (
                <Chip key={allergyId} style={styles.chip} textStyle={styles.chipText}>
                  {getAllergenLabel(allergyId)}
                </Chip>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={styles.emptyText}>
              No allergies specified
            </Text>
          )}
        </Surface>

        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Foods You Dislike
          </Text>
          {foodDislikes.length > 0 ? (
            <View style={styles.chipContainer}>
              {foodDislikes.map((dislike) => (
                <Chip key={dislike} style={styles.chip} textStyle={styles.chipText}>
                  {dislike}
                </Chip>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={styles.emptyText}>
              No food dislikes specified
            </Text>
          )}
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <Text variant="bodySmall" style={styles.infoText}>
            Your meal plan is customized to avoid these foods. To update your preferences, please contact support.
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
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#E8F5E9',
  },
  chipText: {
    color: '#2E7D32',
  },
  emptyText: {
    color: '#9E9E9E',
    fontStyle: 'italic',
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
