import React, { useState, useRef } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Text, Button, Chip, TextInput, Surface, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useUser, DietaryPreference } from '../../context/UserContext';
import { COMMON_ALLERGENS } from '../../config/constants';
import StepIndicator from '../../components/StepIndicator';

type AllergiesScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Allergies'>;
};

const DIETARY_OPTIONS: { id: DietaryPreference; label: string; emoji: string; description: string }[] = [
  { id: 'none', label: 'No Restriction', emoji: '🍽️', description: 'I eat everything' },
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥗', description: 'No meat or fish' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱', description: 'No animal products' },
];

export default function AllergiesScreen({ navigation }: AllergiesScreenProps) {
  const { updateProfile, completeOnboarding } = useUser();
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>('none');
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [foodDislikes, setFoodDislikes] = useState<string[]>([]);
  const [newDislike, setNewDislike] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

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
    completeOnboarding();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => navigation.goBack()}
          iconColor="#212121"
        />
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
          <StepIndicator currentStep={5} totalSteps={5} />
          <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepIndicator}>Step 5 of 5</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Refine Your Nutrition
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            We'll make sure your targets avoid these foods
          </Text>
        </View>

        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Dietary Preference
          </Text>
          <View style={styles.dietaryContainer}>
            {DIETARY_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.id}
                onPress={() => setDietaryPreference(option.id)}
                activeOpacity={0.7}
              >
                <Surface
                  style={[
                    styles.dietaryCard,
                    dietaryPreference === option.id && styles.dietaryCardSelected,
                  ]}
                  elevation={dietaryPreference === option.id ? 2 : 1}
                >
                  <Text style={styles.dietaryEmoji}>{option.emoji}</Text>
                  <View style={styles.dietaryTextContainer}>
                    <Text
                      variant="titleSmall"
                      style={[
                        styles.dietaryLabel,
                        dietaryPreference === option.id && styles.dietaryLabelSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                    <Text
                      variant="bodySmall"
                      style={[
                        styles.dietaryDescription,
                        dietaryPreference === option.id && styles.dietaryDescriptionSelected,
                      ]}
                    >
                      {option.description}
                    </Text>
                  </View>
                </Surface>
              </TouchableOpacity>
            ))}
          </View>
        </Surface>

        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Allergies
          </Text>
          <View style={styles.chipContainer}>
            {COMMON_ALLERGENS.map((allergen) => (
              <Chip
                key={allergen.id}
                selected={selectedAllergens.includes(allergen.id)}
                onPress={() => toggleAllergen(allergen.id)}
                style={styles.chip}
                selectedColor="#4CAF50"
              >
                {allergen.label}
              </Chip>
            ))}
          </View>
        </Surface>

        <Surface style={styles.section} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Foods You Dislike
          </Text>
          <Text variant="bodySmall" style={styles.sectionSubtitle}>
            Add any foods you'd prefer not to eat
          </Text>

          <View style={styles.addDislikeContainer}>
            <TextInput
              placeholder="e.g., Brussels sprouts"
              value={newDislike}
              onChangeText={setNewDislike}
              mode="outlined"
              style={styles.dislikeInput}
              onSubmitEditing={addDislike}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 300);
              }}
            />
            <Button mode="contained" onPress={addDislike} compact>
              Add
            </Button>
          </View>

          <View style={styles.chipContainer}>
            {foodDislikes.map((dislike) => (
              <Chip
                key={dislike}
                onClose={() => removeDislike(dislike)}
                style={styles.chip}
              >
                {dislike}
              </Chip>
            ))}
          </View>
        </Surface>

        <Button
          mode="contained"
          onPress={handleContinue}
          style={styles.continueButton}
          contentStyle={styles.buttonContent}
          icon="arrow-right"
          contentStyle={{ flexDirection: 'row-reverse' }}
        >
          Finalize Profile
        </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  topBar: {
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 8,
  },
  header: {
    marginBottom: 24,
  },
  stepIndicator: {
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    color: '#212121',
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#757575',
    marginTop: 8,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#212121',
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: '#757575',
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
    backgroundColor: '#37474F',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dietaryCardSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },
  dietaryEmoji: {
    fontSize: 28,
    marginRight: 12,
  },
  dietaryTextContainer: {
    flex: 1,
  },
  dietaryLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  dietaryLabelSelected: {
    color: '#4CAF50',
  },
  dietaryDescription: {
    color: '#E0E0E0',
    marginTop: 2,
  },
  dietaryDescriptionSelected: {
    color: '#757575',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    marginBottom: 4,
  },
  addDislikeContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  dislikeInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  continueButton: {
    borderRadius: 12,
    backgroundColor: '#13c8ec',
    marginTop: 24,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
