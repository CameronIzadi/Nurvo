import React, { useState, useLayoutEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Keyboard,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useUser, DietaryPreference } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { COMMON_ALLERGENS, DIETARY_PREFERENCES } from '../../config/constants';

const accentColor = '#C4A484';

export default function AllergiesPreferencesScreen() {
  const navigation = useNavigation();
  const { user, updateProfile } = useUser();
  const { theme, appColors } = useTheme();
  const profile = user?.profile;

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit state
  const [editAllergies, setEditAllergies] = useState<string[]>(profile?.allergies || []);
  const [editDislikes, setEditDislikes] = useState<string[]>(profile?.food_dislikes || []);
  const [editDietaryPreference, setEditDietaryPreference] = useState<DietaryPreference>(
    profile?.dietary_preference || 'none'
  );
  const [newDislike, setNewDislike] = useState('');

  const cardGradient = appColors.cardGradient;

  const getAllergenLabel = (id: string) => {
    const allergen = COMMON_ALLERGENS.find((a) => a.id === id);
    return allergen?.label || id;
  };

  const getDietaryPreferenceLabel = () => {
    const pref = DIETARY_PREFERENCES.find((p) => p.id === profile?.dietary_preference);
    return pref?.label || 'No Restrictions';
  };

  const getDietaryPreferenceIcon = () => {
    const pref = DIETARY_PREFERENCES.find((p) => p.id === profile?.dietary_preference);
    return (pref?.icon || 'food') as keyof typeof MaterialCommunityIcons.glyphMap;
  };

  const handleEdit = useCallback(() => {
    setEditAllergies(profile?.allergies || []);
    setEditDislikes(profile?.food_dislikes || []);
    setEditDietaryPreference(profile?.dietary_preference || 'none');
    setNewDislike('');
    setIsEditing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [profile]);

  const handleCancel = useCallback(() => {
    setIsEditing(false);
    setNewDislike('');
    Keyboard.dismiss();
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await updateProfile({
        allergies: editAllergies,
        food_dislikes: editDislikes,
        dietary_preference: editDietaryPreference,
      });
      setIsEditing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  }, [editAllergies, editDislikes, editDietaryPreference, updateProfile]);

  const toggleAllergen = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditAllergies((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  }, []);

  const removeDislike = useCallback((dislike: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditDislikes((prev) => prev.filter((d) => d !== dislike));
  }, []);

  const addDislike = useCallback(() => {
    const trimmed = newDislike.trim();
    if (trimmed && !editDislikes.includes(trimmed.toLowerCase())) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setEditDislikes((prev) => [...prev, trimmed.toLowerCase()]);
      setNewDislike('');
    }
  }, [newDislike, editDislikes]);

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

  // Display mode
  const allergies = profile?.allergies || [];
  const foodDislikes = profile?.food_dislikes || [];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Dietary Preference Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={22} color="#4CAF50" />
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Dietary Preference
            </Text>
          </View>

          {isEditing ? (
            <View style={styles.optionsContainer}>
              {DIETARY_PREFERENCES.map((pref) => {
                const isSelected = editDietaryPreference === pref.id;
                return (
                  <TouchableOpacity
                    key={pref.id}
                    style={[
                      styles.optionPill,
                      isSelected && { backgroundColor: 'rgba(76, 175, 80, 0.25)', borderColor: '#4CAF50' },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setEditDietaryPreference(pref.id as DietaryPreference);
                    }}
                  >
                    <MaterialCommunityIcons
                      name={pref.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                      size={18}
                      color={isSelected ? '#4CAF50' : appColors.textMuted}
                    />
                    <Text
                      style={[
                        styles.optionText,
                        { color: isSelected ? '#4CAF50' : appColors.textSoft },
                      ]}
                    >
                      {pref.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.displayRow}>
              <MaterialCommunityIcons
                name={getDietaryPreferenceIcon()}
                size={20}
                color="#4CAF50"
              />
              <Text style={[styles.displayValue, { color: appColors.cardText }]}>
                {getDietaryPreferenceLabel()}
              </Text>
            </View>
          )}
        </LinearGradient>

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

          {isEditing ? (
            <View style={styles.chipGrid}>
              {COMMON_ALLERGENS.map((allergen) => {
                const isSelected = editAllergies.includes(allergen.id);
                return (
                  <TouchableOpacity
                    key={allergen.id}
                    style={[
                      styles.selectableChip,
                      isSelected && styles.allergyChipSelected,
                    ]}
                    onPress={() => toggleAllergen(allergen.id)}
                  >
                    <Text
                      style={[
                        styles.selectableChipText,
                        { color: isSelected ? '#FF8A8A' : appColors.textSoft },
                      ]}
                    >
                      {allergen.label}
                    </Text>
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={16} color="#FF8A8A" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : allergies.length > 0 ? (
            <View style={styles.chipContainer}>
              {allergies.map((allergyId) => (
                <View key={allergyId} style={styles.allergyChip}>
                  <MaterialCommunityIcons name="alert" size={14} color="#FF6B6B" />
                  <Text style={styles.allergyChipText}>{getAllergenLabel(allergyId)}</Text>
                </View>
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

          {isEditing ? (
            <>
              <View style={styles.addDislikeRow}>
                <TextInput
                  style={[styles.dislikeInput, { color: appColors.cardText, borderColor: appColors.textMuted }]}
                  placeholder="Add a food you dislike..."
                  placeholderTextColor={appColors.textMuted}
                  value={newDislike}
                  onChangeText={setNewDislike}
                  onSubmitEditing={addDislike}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  style={[styles.addButton, { opacity: newDislike.trim() ? 1 : 0.5 }]}
                  onPress={addDislike}
                  disabled={!newDislike.trim()}
                >
                  <MaterialCommunityIcons name="plus" size={20} color="#FFC107" />
                </TouchableOpacity>
              </View>
              {editDislikes.length > 0 && (
                <View style={styles.chipContainer}>
                  {editDislikes.map((dislike) => (
                    <TouchableOpacity
                      key={dislike}
                      style={styles.dislikeChipEdit}
                      onPress={() => removeDislike(dislike)}
                    >
                      <Text style={styles.dislikeChipText}>{dislike}</Text>
                      <MaterialCommunityIcons name="close" size={16} color="#FFC107" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          ) : foodDislikes.length > 0 ? (
            <View style={styles.chipContainer}>
              {foodDislikes.map((dislike) => (
                <View key={dislike} style={styles.dislikeChip}>
                  <MaterialCommunityIcons name="close-circle" size={14} color="#FFC107" />
                  <Text style={styles.dislikeChipText}>{dislike}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              No food dislikes specified
            </Text>
          )}
        </LinearGradient>

        {/* Info Note */}
        {!isEditing && (
          <View style={[styles.infoNote, { backgroundColor: 'rgba(100, 181, 246, 0.1)' }]}>
            <MaterialCommunityIcons name="information-outline" size={18} color="#64B5F6" />
            <Text style={[styles.infoNoteText, { color: appColors.textSoft }]}>
              Your meal recommendations are customized based on these preferences.
            </Text>
          </View>
        )}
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

  // Sections
  section: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 17,
  },

  // Display mode
  displayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  displayValue: {
    fontSize: 16,
    fontWeight: '500',
  },

  // Options
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Chips display
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  allergyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
    borderWidth: 1,
    borderColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  allergyChipText: {
    color: '#FF8A8A',
    fontWeight: '600',
    fontSize: 14,
  },
  dislikeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 193, 7, 0.15)',
    borderWidth: 1,
    borderColor: '#FFC107',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  dislikeChipText: {
    color: '#FFD54F',
    fontWeight: '600',
    fontSize: 14,
  },

  // Edit mode chips
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  selectableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  allergyChipSelected: {
    backgroundColor: 'rgba(255, 107, 107, 0.2)',
    borderColor: '#FF6B6B',
  },
  selectableChipText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Add dislike
  addDislikeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  dislikeInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 193, 7, 0.15)',
    borderWidth: 1,
    borderColor: '#FFC107',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dislikeChipEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 193, 7, 0.15)',
    borderWidth: 1,
    borderColor: '#FFC107',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },

  // Empty state
  emptyText: {
    fontStyle: 'italic',
  },

  // Info note
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
