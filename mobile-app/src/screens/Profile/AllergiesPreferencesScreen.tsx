import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Chip } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { COMMON_ALLERGENS } from '../../config/constants';

export default function AllergiesPreferencesScreen() {
  const { user } = useUser();
  const { theme, appColors } = useTheme();
  const profile = user?.profile;

  const cardGradient = appColors.cardGradient;

  const allergies = profile?.allergies || [];
  const foodDislikes = profile?.food_dislikes || [];

  const getAllergenLabel = (id: string) => {
    const allergen = COMMON_ALLERGENS.find((a) => a.id === id);
    return allergen?.label || id;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Food Allergies Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="alert-circle-outline" size={22} color="#FF6B6B" />
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Food Allergies
            </Text>
          </View>
          {allergies.length > 0 ? (
            <View style={styles.chipContainer}>
              {allergies.map((allergyId) => (
                <Chip
                  key={allergyId}
                  style={styles.allergyChip}
                  textStyle={styles.allergyChipText}
                  icon={() => <MaterialCommunityIcons name="alert" size={16} color="#FF6B6B" />}
                >
                  {getAllergenLabel(allergyId)}
                </Chip>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              No allergies specified
            </Text>
          )}
        </LinearGradient>

        {/* Food Dislikes Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="food-off-outline" size={22} color="#FFC107" />
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Foods You Dislike
            </Text>
          </View>
          {foodDislikes.length > 0 ? (
            <View style={styles.chipContainer}>
              {foodDislikes.map((dislike) => (
                <Chip
                  key={dislike}
                  style={styles.dislikeChip}
                  textStyle={styles.dislikeChipText}
                  icon={() => <MaterialCommunityIcons name="close-circle" size={16} color="#FFC107" />}
                >
                  {dislike}
                </Chip>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              No food dislikes specified
            </Text>
          )}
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
          Your meal plan is customized to avoid these foods. To update your preferences, please contact support.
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },

  // Chips
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  allergyChip: {
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
    borderWidth: 1,
    borderColor: '#FF6B6B',
  },
  allergyChipText: {
    color: '#FF8A8A',
    fontWeight: '600',
  },
  dislikeChip: {
    backgroundColor: 'rgba(255, 193, 7, 0.15)',
    borderWidth: 1,
    borderColor: '#FFC107',
  },
  dislikeChipText: {
    color: '#FFD54F',
    fontWeight: '600',
  },
  emptyText: {
    color: '#78909C',
    fontStyle: 'italic',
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
