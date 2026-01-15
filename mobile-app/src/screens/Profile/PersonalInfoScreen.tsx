import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput as RNTextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { INTENSITY_LEVELS, ACTIVITY_LEVELS, DIETARY_PREFERENCES } from '../../config/constants';

type HeightUnit = 'cm' | 'ft';
type WeightUnit = 'kg' | 'lbs';

const formatNumber = (value: number, decimals = 1) => {
  const fixed = value.toFixed(decimals);
  return fixed.replace(/\.0$/, '');
};

const convertCmToFeetInches = (cm: number) => {
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return { feet: String(feet), inches: String(inches) };
};

export default function PersonalInfoScreen() {
  const navigation = useNavigation();
  const { user, updateProfile } = useUser();
  const { theme, appColors, isDark } = useTheme();
  const profile = user?.profile;

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit form state
  const [age, setAge] = useState(String(profile?.age || ''));
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('ft');
  const [heightCm, setHeightCm] = useState(String(profile?.height_cm || ''));
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('lbs');
  const [weightValue, setWeightValue] = useState(
    profile?.weight_kg ? formatNumber(profile.weight_kg * 2.20462) : ''
  );

  // Initialize feet/inches from cm
  React.useEffect(() => {
    if (profile?.height_cm) {
      const converted = convertCmToFeetInches(profile.height_cm);
      setHeightFeet(converted.feet);
      setHeightInches(converted.inches);
    }
  }, [profile?.height_cm]);

  const accentColor = appColors.primary || '#4F8EF7';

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
      case 'lose_weight': return 'Lose weight';
      case 'gain_weight': return 'Gain weight';
      case 'maintain': return 'Maintain weight';
      default: return '-';
    }
  };

  const formatIntensity = (intensity: string | undefined) => {
    if (!intensity) return '-';
    const level = INTENSITY_LEVELS[intensity as keyof typeof INTENSITY_LEVELS];
    return level?.label || intensity;
  };

  const formatActivityLevel = (activityLevel: string | undefined) => {
    if (!activityLevel) return 'Moderate';
    const level = ACTIVITY_LEVELS[activityLevel as keyof typeof ACTIVITY_LEVELS];
    return level?.label || activityLevel;
  };

  const formatDietaryPreference = (pref: string | undefined) => {
    if (!pref || pref === 'none') return 'No restrictions';
    const preference = DIETARY_PREFERENCES.find(p => p.id === pref);
    return preference?.label || pref.charAt(0).toUpperCase() + pref.slice(1);
  };

  const handleEdit = () => {
    Haptics.selectionAsync().catch(() => {});
    setIsEditing(true);
  };

  const handleCancel = () => {
    Haptics.selectionAsync().catch(() => {});
    // Reset form values
    setAge(String(profile?.age || ''));
    if (profile?.height_cm) {
      const converted = convertCmToFeetInches(profile.height_cm);
      setHeightFeet(converted.feet);
      setHeightInches(converted.inches);
      setHeightCm(String(profile.height_cm));
    }
    setWeightValue(profile?.weight_kg ? formatNumber(profile.weight_kg * 2.20462) : '');
    setIsEditing(false);
  };

  const handleSave = async () => {
    try {
      const ageNum = parseInt(age, 10);
      if (!Number.isFinite(ageNum) || ageNum < 13 || ageNum > 120) {
        Alert.alert('Invalid Age', 'Please enter a valid age between 13 and 120.');
        return;
      }

      let height_cm = 0;
      if (heightUnit === 'cm') {
        height_cm = parseFloat(heightCm);
      } else {
        const feet = parseInt(heightFeet, 10);
        const inches = parseInt(heightInches || '0', 10);
        height_cm = (feet * 12 + inches) * 2.54;
      }

      if (!Number.isFinite(height_cm) || height_cm < 90 || height_cm > 250) {
        Alert.alert('Invalid Height', 'Please enter a valid height.');
        return;
      }

      const weightNum = parseFloat(weightValue);
      if (!Number.isFinite(weightNum)) {
        Alert.alert('Invalid Weight', 'Please enter a valid weight.');
        return;
      }

      const weight_kg = weightUnit === 'kg' ? weightNum : weightNum * 0.453592;
      if (weight_kg < 23 || weight_kg > 320) {
        Alert.alert('Invalid Weight', 'Please enter a valid weight.');
        return;
      }

      setSaving(true);
      await updateProfile({ age: ageNum, height_cm, weight_kg });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setIsEditing(false);
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleHeightUnitChange = (unit: HeightUnit) => {
    if (unit === heightUnit) return;
    Haptics.selectionAsync().catch(() => {});
    if (unit === 'cm') {
      const feet = parseInt(heightFeet, 10);
      const inches = parseInt(heightInches || '0', 10);
      if (Number.isFinite(feet) && Number.isFinite(inches)) {
        setHeightCm(formatNumber((feet * 12 + inches) * 2.54, 1));
      }
    } else {
      const cm = parseFloat(heightCm);
      if (Number.isFinite(cm)) {
        const converted = convertCmToFeetInches(cm);
        setHeightFeet(converted.feet);
        setHeightInches(converted.inches);
      }
    }
    setHeightUnit(unit);
  };

  const handleWeightUnitChange = (unit: WeightUnit) => {
    if (unit === weightUnit) return;
    Haptics.selectionAsync().catch(() => {});
    const parsed = parseFloat(weightValue);
    if (Number.isFinite(parsed)) {
      const kg = weightUnit === 'kg' ? parsed : parsed * 0.453592;
      const newValue = unit === 'kg' ? kg : kg / 0.453592;
      setWeightValue(formatNumber(newValue));
    }
    setWeightUnit(unit);
  };

  const InfoRow = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: appColors.textMuted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: appColors.text }]}>{value}</Text>
    </View>
  );

  // Header right button
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        isEditing ? (
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={handleCancel} style={styles.headerButton}>
              <Text style={[styles.headerButtonText, { color: appColors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.headerButton}>
              {saving ? (
                <ActivityIndicator size={16} color={accentColor} />
              ) : (
                <Text style={[styles.headerButtonText, { color: accentColor }]}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={handleEdit} style={styles.headerButton}>
            <Text style={[styles.headerButtonText, { color: accentColor }]}>Edit</Text>
          </TouchableOpacity>
        ),
    });
  }, [navigation, isEditing, saving, appColors, accentColor]);

  const cardGradient = appColors.cardGradient;

  if (isEditing) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
            >
              <Text style={[styles.cardTitle, { color: appColors.text }]}>Edit Profile</Text>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: appColors.textMuted }]}>Age</Text>
                <RNTextInput
                  value={age}
                  onChangeText={setAge}
                  keyboardType="number-pad"
                  style={[styles.input, { backgroundColor: appColors.cardItem, color: appColors.text }]}
                  placeholder="25"
                  placeholderTextColor={appColors.textMuted}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: appColors.textMuted }]}>Height</Text>
                <View style={styles.inputRow}>
                  {heightUnit === 'cm' ? (
                    <RNTextInput
                      value={heightCm}
                      onChangeText={setHeightCm}
                      keyboardType="decimal-pad"
                      style={[styles.input, styles.flexInput, { backgroundColor: appColors.cardItem, color: appColors.text }]}
                      placeholder="175"
                      placeholderTextColor={appColors.textMuted}
                    />
                  ) : (
                    <View style={styles.feetInchesRow}>
                      <RNTextInput
                        value={heightFeet}
                        onChangeText={setHeightFeet}
                        keyboardType="number-pad"
                        style={[styles.input, styles.flexInput, { backgroundColor: appColors.cardItem, color: appColors.text }]}
                        placeholder="5"
                        placeholderTextColor={appColors.textMuted}
                      />
                      <Text style={[styles.unitLabel, { color: appColors.textMuted }]}>ft</Text>
                      <RNTextInput
                        value={heightInches}
                        onChangeText={setHeightInches}
                        keyboardType="number-pad"
                        style={[styles.input, styles.flexInput, { backgroundColor: appColors.cardItem, color: appColors.text }]}
                        placeholder="8"
                        placeholderTextColor={appColors.textMuted}
                      />
                      <Text style={[styles.unitLabel, { color: appColors.textMuted }]}>in</Text>
                    </View>
                  )}
                  <View style={[styles.unitToggle, { backgroundColor: appColors.cardItem }]}>
                    {(['ft', 'cm'] as HeightUnit[]).map((unit) => (
                      <TouchableOpacity key={unit} onPress={() => handleHeightUnitChange(unit)}>
                        <View style={[styles.unitPill, heightUnit === unit && { backgroundColor: appColors.surface }]}>
                          <Text style={[styles.unitPillText, { color: heightUnit === unit ? appColors.text : appColors.textMuted }]}>
                            {unit.toUpperCase()}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: appColors.textMuted }]}>Weight</Text>
                <View style={styles.inputRow}>
                  <RNTextInput
                    value={weightValue}
                    onChangeText={setWeightValue}
                    keyboardType="decimal-pad"
                    style={[styles.input, styles.flexInput, { backgroundColor: appColors.cardItem, color: appColors.text }]}
                    placeholder={weightUnit === 'kg' ? '70' : '155'}
                    placeholderTextColor={appColors.textMuted}
                  />
                  <View style={[styles.unitToggle, { backgroundColor: appColors.cardItem }]}>
                    {(['lbs', 'kg'] as WeightUnit[]).map((unit) => (
                      <TouchableOpacity key={unit} onPress={() => handleWeightUnitChange(unit)}>
                        <View style={[styles.unitPill, weightUnit === unit && { backgroundColor: appColors.surface }]}>
                          <Text style={[styles.unitPillText, { color: weightUnit === unit ? appColors.text : appColors.textMuted }]}>
                            {unit.toUpperCase()}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            </LinearGradient>

            <View style={[styles.infoBox, { backgroundColor: appColors.cardItem }]}>
              <MaterialCommunityIcons name="information-outline" size={18} color={appColors.textMuted} />
              <Text style={[styles.infoBoxText, { color: appColors.textMuted }]}>
                To change your gender, goals, or dietary preferences, please contact support.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Body */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Body</Text>
          <InfoRow label="Gender" value={formatGender(profile?.gender)} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Age" value={profile?.age ? `${profile.age} years` : '-'} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Height" value={formatHeight(profile?.height_cm)} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Current weight" value={formatWeight(profile?.weight_kg)} />
        </LinearGradient>

        {/* Goals */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Goals</Text>
          <InfoRow label="Goal" value={formatGoal(profile?.goal)} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Weekly target" value={profile?.target_weight_change_per_week ? `${profile.target_weight_change_per_week > 0 ? '+' : ''}${profile.target_weight_change_per_week} lbs/week` : '-'} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Intensity" value={formatIntensity(profile?.intensity)} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Activity level" value={formatActivityLevel(profile?.activity_level)} />
        </LinearGradient>

        {/* Nutrition Targets */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Daily Targets</Text>
          <InfoRow label="Calories" value={profile?.daily_calories ? `${Math.round(profile.daily_calories)} cal` : '-'} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Protein" value={profile?.daily_protein_g ? `${Math.round(profile.daily_protein_g)}g` : '-'} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Carbs" value={profile?.daily_carbs_g ? `${Math.round(profile.daily_carbs_g)}g` : '-'} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow label="Fat" value={profile?.daily_fat_g ? `${Math.round(profile.daily_fat_g)}g` : '-'} />
        </LinearGradient>

        {/* Diet */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
        >
          <Text style={[styles.cardTitle, { color: appColors.text }]}>Diet</Text>
          <InfoRow label="Dietary preference" value={formatDietaryPreference(profile?.dietary_preference)} />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow
            label="Allergies"
            value={profile?.allergies?.length ? profile.allergies.join(', ') : 'None'}
          />
          <View style={[styles.divider, { backgroundColor: appColors.cardItem }]} />
          <InfoRow
            label="Food dislikes"
            value={profile?.food_dislikes?.length ? profile.food_dislikes.join(', ') : 'None'}
          />
        </LinearGradient>

        {/* Medical */}
        {profile?.medical_conditions && profile.medical_conditions.length > 0 && (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <Text style={[styles.cardTitle, { color: appColors.text }]}>Health</Text>
            <InfoRow
              label="Medical conditions"
              value={profile.medical_conditions.join(', ')}
            />
          </LinearGradient>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 15,
    flex: 1,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
    maxWidth: '60%',
  },
  divider: {
    height: 1,
    opacity: 0.5,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  headerButton: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  headerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  flexInput: {
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  feetInchesRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  unitToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  unitPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  unitPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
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
