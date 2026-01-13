import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput as RNTextInput,
} from 'react-native';
import { Text, Chip, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, DietaryPreference } from '../../context/UserContext';
import { COMMON_ALLERGENS } from '../../config/constants';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getOnboardingColors } from '../../config/onboardingTheme';

type AllergiesScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Allergies'>;
};

const DIETARY_OPTIONS: { id: DietaryPreference; label: string; emoji: string; description: string }[] = [
  { id: 'none', label: 'No Restriction', emoji: '', description: 'I eat everything' },
  { id: 'vegetarian', label: 'Vegetarian', emoji: '', description: 'No meat or fish' },
  { id: 'vegan', label: 'Vegan', emoji: '', description: 'No animal products' },
];

export default function AllergiesScreen({ navigation }: AllergiesScreenProps) {
  const { updateProfile } = useUser();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>('none');
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [foodDislikes, setFoodDislikes] = useState<string[]>([]);
  const [newDislike, setNewDislike] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);
  const canGoBack = navigation.canGoBack();

  const toggleAllergen = (allergenId: string) => {
    setSelectedAllergens((prev) =>
      prev.includes(allergenId)
        ? prev.filter((id) => id !== allergenId)
        : [...prev, allergenId]
    );
  };

  const addDislike = () => {
    if (newDislike.trim() && !foodDislikes.includes(newDislike.trim())) {
      setFoodDislikes([...foodDislikes, newDislike.trim()]);
      setNewDislike('');
    }
  };

  const removeDislike = (dislike: string) => {
    setFoodDislikes(foodDislikes.filter((d) => d !== dislike));
  };

  const handleContinue = async () => {
    await updateProfile({
      dietary_preference: dietaryPreference,
      allergies: selectedAllergens,
      food_dislikes: foodDislikes,
    });
    navigation.navigate('ContactsSync');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            if (canGoBack) {
              navigation.goBack();
            }
          }}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={onboardingColors.text} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <StepIndicator currentStep={7} totalSteps={9} />

          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Refine Your Nutrition
            </Text>
            <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
              We'll make sure your targets avoid these foods
            </Text>
          </View>

          <Surface style={[styles.section, { backgroundColor: onboardingColors.surface }]} elevation={0}>
            <Text style={[styles.sectionTitle, { color: onboardingColors.text }]}>Dietary Preference</Text>
            <View style={styles.dietaryContainer}>
              {DIETARY_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => setDietaryPreference(option.id)}
                  activeOpacity={0.8}
                >
                  <Surface
                    style={[
                      styles.dietaryCard,
                      { backgroundColor: onboardingColors.surfaceAlt, borderColor: onboardingColors.border },
                      dietaryPreference === option.id && { borderColor: onboardingColors.accent },
                    ]}
                    elevation={0}
                  >
                    <View style={styles.dietaryTextContainer}>
                      <Text
                        style={[
                          styles.dietaryLabel,
                          { color: onboardingColors.text },
                          dietaryPreference === option.id && { color: onboardingColors.accent },
                        ]}
                      >
                        {option.label}
                      </Text>
                      <Text style={[styles.dietaryDescription, { color: onboardingColors.textMuted }]}>
                        {option.description}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.radioOuter,
                        { borderColor: onboardingColors.textMuted },
                        dietaryPreference === option.id && { borderColor: onboardingColors.accent },
                      ]}
                    >
                      {dietaryPreference === option.id && (
                        <View style={[styles.radioInner, { backgroundColor: onboardingColors.accent }]} />
                      )}
                    </View>
                  </Surface>
                </TouchableOpacity>
              ))}
            </View>
          </Surface>

          <Surface style={[styles.section, { backgroundColor: onboardingColors.surface }]} elevation={0}>
            <Text style={[styles.sectionTitle, { color: onboardingColors.text }]}>Allergies</Text>
            <View style={styles.chipContainer}>
              {COMMON_ALLERGENS.map((allergen) => (
                <Chip
                  key={allergen.id}
                  selected={selectedAllergens.includes(allergen.id)}
                  onPress={() => toggleAllergen(allergen.id)}
                  style={[
                    styles.chip,
                    { backgroundColor: onboardingColors.surfaceAlt, borderColor: onboardingColors.border },
                    selectedAllergens.includes(allergen.id) && {
                      backgroundColor: onboardingColors.accentSoft,
                      borderColor: onboardingColors.accent,
                    },
                  ]}
                  textStyle={[
                    styles.chipText,
                    { color: onboardingColors.text },
                    selectedAllergens.includes(allergen.id) && { color: onboardingColors.accent },
                  ]}
                  selectedColor={onboardingColors.accent}
                >
                  {allergen.label}
                </Chip>
              ))}
            </View>
          </Surface>

          <Surface style={[styles.section, { backgroundColor: onboardingColors.surface }]} elevation={0}>
            <Text style={[styles.sectionTitle, { color: onboardingColors.text }]}>Foods You Dislike</Text>
            <Text style={[styles.sectionSubtitle, { color: onboardingColors.textMuted }]}>
              Add any foods you'd prefer not to eat
            </Text>

            <View style={styles.addDislikeContainer}>
              <RNTextInput
                placeholder="e.g., Brussels sprouts"
                placeholderTextColor={onboardingColors.placeholder}
                value={newDislike}
                onChangeText={setNewDislike}
                style={[styles.dislikeInput, { backgroundColor: onboardingColors.surfaceAlt, color: onboardingColors.text }]}
                onSubmitEditing={addDislike}
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 300);
                }}
              />
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: onboardingColors.accent }]}
                onPress={addDislike}
                activeOpacity={0.8}
              >
                <Text style={[styles.addButtonText, { color: onboardingColors.buttonTextEnabled }]}>Add</Text>
              </TouchableOpacity>
            </View>

            {foodDislikes.length > 0 && (
              <View style={styles.chipContainer}>
                {foodDislikes.map((dislike) => (
                  <Chip
                    key={dislike}
                    onClose={() => removeDislike(dislike)}
                    style={[styles.dislikeChip, { backgroundColor: onboardingColors.surfaceAlt }]}
                    textStyle={[styles.dislikeChipText, { color: onboardingColors.text }]}
                    closeIcon="close"
                  >
                    {dislike}
                  </Chip>
                ))}
              </View>
            )}
          </Surface>

          <TouchableOpacity
            style={[styles.continueButton, { backgroundColor: onboardingColors.buttonEnabled }]}
            onPress={handleContinue}
            activeOpacity={0.8}
          >
            <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
              Continue
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontWeight: '700',
    marginBottom: 12,
  },
  subtitle: {
    lineHeight: 24,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 12,
  },
  dietaryContainer: {
    gap: 10,
    marginTop: 12,
  },
  dietaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
  },
  dietaryTextContainer: {
    flex: 1,
  },
  dietaryLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  dietaryDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
  },
  chipText: {},
  addDislikeContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  dislikeInput: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  addButton: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  dislikeChip: {},
  dislikeChipText: {},
  continueButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
