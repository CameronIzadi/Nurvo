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

export default function AllergiesPreferencesScreen() {
  const navigation = useNavigation();
  const { user, updateProfile } = useUser();
  const { theme, appColors, isDark } = useTheme();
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
  const accentColor = appColors.primary || '#4F8EF7';

  const getAllergenLabel = (id: string) => {
    const allergen = COMMON_ALLERGENS.find((a) => a.id === id);
    return allergen?.label || id;
  };

  const getDietaryPreferenceLabel = () => {
    const pref = DIETARY_PREFERENCES.find((p) => p.id === profile?.dietary_preference);
    return pref?.label || 'No Restrictions';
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
  }, [navigation, isEditing, saving, appColors, accentColor, handleCancel, handleSave, handleEdit]);

  // Display mode
  const allergies = profile?.allergies || [];
  const foodDislikes = profile?.food_dislikes || [];

  const InfoRow = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: appColors.textMuted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: appColors.text }]}>{value}</Text>
    </View>
  );

  if (isEditing) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Dietary Preference */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <Text style={[styles.cardTitle, { color: appColors.text }]}>Dietary Preference</Text>
            <View style={styles.optionsList}>
              {DIETARY_PREFERENCES.map((pref) => {
                const isSelected = editDietaryPreference === pref.id;
                return (
                  <TouchableOpacity
                    key={pref.id}
                    style={[
                      styles.optionItem,
                      { backgroundColor: appColors.cardItem },
                      isSelected && { backgroundColor: appColors.surface, borderColor: accentColor, borderWidth: 1 },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setEditDietaryPreference(pref.id as DietaryPreference);
                    }}
                  >
                    <Text style={[styles.optionText, { color: isSelected ? appColors.text : appColors.textMuted }]}>
                      {pref.label}
                    </Text>
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={20} color={accentColor} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </LinearGradient>

          {/* Allergies */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <Text style={[styles.cardTitle, { color: appColors.text }]}>Food Allergies</Text>
            <Text style={[styles.cardSubtitle, { color: appColors.textMuted }]}>
              Select any foods you're allergic to
            </Text>
            <View style={styles.chipGrid}>
              {COMMON_ALLERGENS.map((allergen) => {
                const isSelected = editAllergies.includes(allergen.id);
                return (
                  <TouchableOpacity
                    key={allergen.id}
                    style={[
                      styles.selectableChip,
                      { backgroundColor: appColors.cardItem },
                      isSelected && { backgroundColor: appColors.surface, borderColor: accentColor, borderWidth: 1 },
                    ]}
                    onPress={() => toggleAllergen(allergen.id)}
                  >
                    <Text style={[styles.chipText, { color: isSelected ? appColors.text : appColors.textMuted }]}>
                      {allergen.label}
                    </Text>
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={16} color={accentColor} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </LinearGradient>

          {/* Food Dislikes */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <Text style={[styles.cardTitle, { color: appColors.text }]}>Foods You Dislike</Text>
            <Text style={[styles.cardSubtitle, { color: appColors.textMuted }]}>
              Add foods you'd prefer to avoid
            </Text>
            <View style={styles.addRow}>
              <TextInput
                style={[styles.input, { backgroundColor: appColors.cardItem, color: appColors.text }]}
                placeholder="Add a food..."
                placeholderTextColor={appColors.textMuted}
                value={newDislike}
                onChangeText={setNewDislike}
                onSubmitEditing={addDislike}
                returnKeyType="done"
              />
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: appColors.cardItem, opacity: newDislike.trim() ? 1 : 0.5 }]}
                onPress={addDislike}
                disabled={!newDislike.trim()}
              >
                <MaterialCommunityIcons name="plus" size={22} color={accentColor} />
              </TouchableOpacity>
            </View>
            {editDislikes.length > 0 && (
              <View style={styles.chipGrid}>
                {editDislikes.map((dislike) => (
                  <TouchableOpacity
                    key={dislike}
                    style={[styles.removableChip, { backgroundColor: appColors.cardItem }]}
                    onPress={() => removeDislike(dislike)}
                  >
                    <Text style={[styles.chipText, { color: appColors.text }]}>{dislike}</Text>
                    <MaterialCommunityIcons name="close" size={16} color={appColors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </LinearGradient>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Dietary Preference */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Dietary Preference</Text>
          <InfoRow label="Diet type" value={getDietaryPreferenceLabel()} />
        </LinearGradient>

        {/* Allergies */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Food Allergies</Text>
          {allergies.length > 0 ? (
            <View style={styles.displayChipGrid}>
              {allergies.map((allergyId) => (
                <View key={allergyId} style={[styles.displayChip, { backgroundColor: appColors.cardItem }]}>
                  <Text style={[styles.displayChipText, { color: appColors.text }]}>
                    {getAllergenLabel(allergyId)}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: appColors.textMuted }]}>
              No allergies specified
            </Text>
          )}
        </LinearGradient>

        {/* Food Dislikes */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Foods You Dislike</Text>
          {foodDislikes.length > 0 ? (
            <View style={styles.displayChipGrid}>
              {foodDislikes.map((dislike) => (
                <View key={dislike} style={[styles.displayChip, { backgroundColor: appColors.cardItem }]}>
                  <Text style={[styles.displayChipText, { color: appColors.text }]}>{dislike}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: appColors.textMuted }]}>
              No food dislikes specified
            </Text>
          )}
        </LinearGradient>

        {/* Info Note */}
        <View style={[styles.infoBox, { backgroundColor: appColors.cardItem }]}>
          <MaterialCommunityIcons name="information-outline" size={18} color={appColors.textMuted} />
          <Text style={[styles.infoBoxText, { color: appColors.textMuted }]}>
            Your meal recommendations are customized based on these preferences.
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
    gap: 16,
  },
  card: {
    borderRadius: 16,
    padding: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  cardSubtitle: {
    fontSize: 14,
    marginTop: -8,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 15,
    flex: 1,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'right',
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

  // Options list (edit mode)
  optionsList: {
    gap: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '500',
  },

  // Chip grid
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  removableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Display chips
  displayChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  displayChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  displayChipText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Add row
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Empty state
  emptyText: {
    fontSize: 14,
  },

  // Info box
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
