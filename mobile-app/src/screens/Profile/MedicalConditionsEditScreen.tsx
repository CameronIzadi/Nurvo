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

export default function MedicalConditionsEditScreen() {
  const navigation = useNavigation();
  const { user, updateProfile } = useUser();
  const { theme, appColors, isDark } = useTheme();
  const profile = user?.profile;

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editConditions, setEditConditions] = useState<string[]>(profile?.medical_conditions || []);

  const cardGradient = appColors.cardGradient;
  const accentColor = appColors.primary || '#4F8EF7';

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
  }, [navigation, isEditing, saving, appColors, accentColor, handleCancel, handleSave, handleEdit]);

  const conditions = profile?.medical_conditions || [];

  if (isEditing) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <Text style={[styles.cardTitle, { color: appColors.text }]}>Medical Conditions</Text>
            <Text style={[styles.cardSubtitle, { color: appColors.textMuted }]}>
              These conditions affect how we calculate your metabolism and daily targets.
            </Text>

            <View style={styles.optionsList}>
              {MEDICAL_CONDITIONS.map((condition) => {
                const isSelected = editConditions.includes(condition.id);
                const isNoneSelected = editConditions.includes('none');
                const isDisabled = condition.id !== 'none' && isNoneSelected;

                return (
                  <TouchableOpacity
                    key={condition.id}
                    style={[
                      styles.optionItem,
                      { backgroundColor: appColors.cardItem },
                      isSelected && { backgroundColor: appColors.surface, borderColor: accentColor, borderWidth: 1 },
                      isDisabled && styles.optionItemDisabled,
                    ]}
                    onPress={() => toggleCondition(condition.id)}
                    disabled={isDisabled}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { color: isSelected ? appColors.text : appColors.textMuted },
                        isDisabled && { color: appColors.textMuted, opacity: 0.5 },
                      ]}
                    >
                      {condition.label}
                    </Text>
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={20} color={accentColor} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </LinearGradient>

          {/* Disclaimer */}
          <View style={[styles.infoBox, { backgroundColor: appColors.cardItem }]}>
            <MaterialCommunityIcons name="shield-alert-outline" size={18} color={appColors.textMuted} />
            <Text style={[styles.infoBoxText, { color: appColors.textMuted }]}>
              This information is private and only used to improve the accuracy of your nutrition targets. We are not medical professionals and this app does not provide medical advice.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Medical Conditions</Text>
          <Text style={[styles.cardSubtitle, { color: appColors.textMuted }]}>
            These conditions affect how we calculate your metabolism and daily targets.
          </Text>

          {conditions.length > 0 ? (
            <View style={styles.displayChipGrid}>
              {conditions.map((conditionId) => (
                <View key={conditionId} style={[styles.displayChip, { backgroundColor: appColors.cardItem }]}>
                  <Text style={[styles.displayChipText, { color: appColors.text }]}>
                    {getConditionLabel(conditionId)}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: appColors.textMuted }]}>
              No medical conditions specified
            </Text>
          )}
        </LinearGradient>

        {/* Disclaimer */}
        <View style={[styles.infoBox, { backgroundColor: appColors.cardItem }]}>
          <MaterialCommunityIcons name="shield-alert-outline" size={18} color={appColors.textMuted} />
          <Text style={[styles.infoBoxText, { color: appColors.textMuted }]}>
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
    gap: 16,
  },
  card: {
    borderRadius: 16,
    padding: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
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
  optionItemDisabled: {
    opacity: 0.4,
  },
  optionText: {
    fontSize: 15,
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
