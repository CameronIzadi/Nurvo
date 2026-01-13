import React, { useState, useLayoutEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { MEDICAL_CONDITIONS } from '../../config/constants';

const accentColor = '#C4A484';

export default function MedicalConditionsEditScreen() {
  const navigation = useNavigation();
  const { user, updateProfile } = useUser();
  const { theme, appColors } = useTheme();
  const profile = user?.profile;

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editConditions, setEditConditions] = useState<string[]>(profile?.medical_conditions || []);

  const cardGradient = appColors.cardGradient;

  const getConditionLabel = (id: string) => {
    const condition = MEDICAL_CONDITIONS.find((c) => c.id === id);
    return condition?.label || id;
  };

  const handleEdit = useCallback(() => {
    setEditConditions(profile?.medical_conditions || []);
    setIsEditing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [profile]);

  const handleCancel = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await updateProfile({
        medical_conditions: editConditions,
      });
      setIsEditing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  }, [editConditions, updateProfile]);

  const toggleCondition = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Special handling for "none" option
    if (id === 'none') {
      setEditConditions(['none']);
      return;
    }

    // If selecting a condition, remove "none" if present
    setEditConditions((prev) => {
      const filtered = prev.filter((c) => c !== 'none');
      if (filtered.includes(id)) {
        return filtered.filter((c) => c !== id);
      }
      return [...filtered, id];
    });
  }, []);

  // Header buttons
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        isEditing ? (
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={handleCancel} style={styles.headerBtn}>
              <Text style={[styles.headerButtonText, { color: appColors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.headerBtn}>
              {saving ? (
                <ActivityIndicator size={16} color={accentColor} />
              ) : (
                <Text style={[styles.headerButtonText, { color: accentColor }]}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={handleEdit} style={styles.headerBtn}>
            <Text style={[styles.headerButtonText, { color: accentColor }]}>Edit</Text>
          </TouchableOpacity>
        ),
    });
  }, [navigation, isEditing, saving, appColors, handleCancel, handleSave, handleEdit]);

  const conditions = profile?.medical_conditions || [];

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
            These conditions affect how we calculate your metabolism and daily targets.
          </Text>

          {isEditing ? (
            <View style={styles.conditionsList}>
              {MEDICAL_CONDITIONS.map((condition) => {
                const isSelected = editConditions.includes(condition.id);
                const isNoneSelected = editConditions.includes('none');
                const isDisabled = condition.id !== 'none' && isNoneSelected;

                return (
                  <TouchableOpacity
                    key={condition.id}
                    style={[
                      styles.conditionItem,
                      isSelected && styles.conditionItemSelected,
                      isDisabled && styles.conditionItemDisabled,
                    ]}
                    onPress={() => toggleCondition(condition.id)}
                    disabled={isDisabled}
                  >
                    <View style={styles.conditionContent}>
                      <MaterialCommunityIcons
                        name={condition.id === 'none' ? 'check-circle-outline' : 'heart-pulse'}
                        size={18}
                        color={isSelected ? '#FF9800' : isDisabled ? appColors.textMuted : appColors.textSoft}
                      />
                      <Text
                        style={[
                          styles.conditionLabel,
                          { color: isSelected ? '#FFB74D' : isDisabled ? appColors.textMuted : appColors.textSoft },
                        ]}
                      >
                        {condition.label}
                      </Text>
                    </View>
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={20} color="#FF9800" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : conditions.length > 0 ? (
            <View style={styles.chipContainer}>
              {conditions.map((conditionId) => (
                <View key={conditionId} style={styles.conditionChip}>
                  <MaterialCommunityIcons
                    name={conditionId === 'none' ? 'check-circle-outline' : 'heart-pulse'}
                    size={14}
                    color="#FF9800"
                  />
                  <Text style={styles.conditionChipText}>{getConditionLabel(conditionId)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              No medical conditions specified
            </Text>
          )}
        </LinearGradient>

        {/* Disclaimer */}
        <View style={[styles.disclaimer, { backgroundColor: 'rgba(255, 171, 145, 0.1)' }]}>
          <MaterialCommunityIcons name="shield-alert-outline" size={18} color="#FFAB91" />
          <Text style={[styles.disclaimerText, { color: appColors.textSoft }]}>
            This information is private and only used to improve the accuracy of your nutrition targets. We are not medical professionals and this app does not provide medical advice.
          </Text>
        </View>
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
    paddingBottom: 40,
  },

  // Header
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  headerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },

  // Section
  section: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 17,
  },
  sectionSubtitle: {
    marginBottom: 20,
    lineHeight: 20,
    fontSize: 14,
  },

  // Conditions list (edit mode)
  conditionsList: {
    gap: 8,
  },
  conditionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  conditionItemSelected: {
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    borderColor: '#FF9800',
  },
  conditionItemDisabled: {
    opacity: 0.4,
  },
  conditionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  conditionLabel: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },

  // Chips (display mode)
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  conditionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    borderWidth: 1,
    borderColor: '#FF9800',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  conditionChipText: {
    color: '#FFB74D',
    fontWeight: '600',
    fontSize: 14,
  },

  // Empty state
  emptyText: {
    fontStyle: 'italic',
  },

  // Disclaimer
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
