import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput as RNTextInput,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type AllergiesScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Allergies'>;
};

const allergens = [
  { id: 'peanuts', label: 'Peanuts', emoji: '🥜' },
  { id: 'tree_nuts', label: 'Tree nuts', emoji: '🌰' },
  { id: 'milk', label: 'Milk', emoji: '🥛' },
  { id: 'eggs', label: 'Eggs', emoji: '🥚' },
  { id: 'fish', label: 'Fish', emoji: '🐟' },
  { id: 'shellfish', label: 'Shellfish', emoji: '🦐' },
  { id: 'wheat', label: 'Wheat', emoji: '🌾' },
  { id: 'soy', label: 'Soy', emoji: '🫘' },
  { id: 'sesame', label: 'Sesame', emoji: '🔸' },
  { id: 'corn', label: 'Corn', emoji: '🌽' },
  { id: 'sulfites', label: 'Sulfites', emoji: '🍷' },
  { id: 'mustard', label: 'Mustard', emoji: '🟡' },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface AllergenButtonProps {
  label: string;
  emoji: string;
  isSelected: boolean;
  onPress: () => void;
  onboardingColors: ReturnType<typeof getOnboardingColors>;
}

function AllergenButton({ label, emoji, isSelected, onPress, onboardingColors }: AllergenButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <AnimatedPressable
      style={[
        styles.allergenButton,
        { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
        isSelected && { backgroundColor: onboardingColors.accent, borderColor: onboardingColors.accent },
        animatedStyle,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Text style={styles.allergenEmoji}>{emoji}</Text>
      <Text
        style={[
          styles.allergenLabel,
          { color: onboardingColors.text },
          isSelected && { color: '#FFFFFF' },
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

export default function AllergiesScreen({ navigation }: AllergiesScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>(data.allergies);
  const [showOtherModal, setShowOtherModal] = useState(false);
  const [otherAllergen, setOtherAllergen] = useState('');
  const [customAllergens, setCustomAllergens] = useState<string[]>([]);

  const buttonScale = useSharedValue(1);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const toggleAllergen = (allergenId: string) => {
    setSelectedAllergens((prev) =>
      prev.includes(allergenId)
        ? prev.filter((id) => id !== allergenId)
        : [...prev, allergenId]
    );
  };

  const handleAddOther = () => {
    const trimmed = otherAllergen.trim();
    if (trimmed && !customAllergens.includes(trimmed)) {
      setCustomAllergens((prev) => [...prev, trimmed]);
      setSelectedAllergens((prev) => [...prev, `custom_${trimmed}`]);
    }
    setOtherAllergen('');
    setShowOtherModal(false);
  };

  const removeCustomAllergen = (allergen: string) => {
    setCustomAllergens((prev) => prev.filter((a) => a !== allergen));
    setSelectedAllergens((prev) => prev.filter((id) => id !== `custom_${allergen}`));
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    // Combine regular and custom allergens
    const allAllergens = [
      ...selectedAllergens.filter((id) => !id.startsWith('custom_')),
      ...customAllergens,
    ];
    setField('allergies', allAllergens);
    navigation.navigate('Dislikes');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={14}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Any food allergies?
          </Text>
        </View>

        <View style={styles.allergensGrid}>
          {allergens.map((allergen) => (
            <AllergenButton
              key={allergen.id}
              label={allergen.label}
              emoji={allergen.emoji}
              isSelected={selectedAllergens.includes(allergen.id)}
              onPress={() => toggleAllergen(allergen.id)}
              onboardingColors={onboardingColors}
            />
          ))}

          {/* Other button */}
          <AnimatedPressable
            style={[
              styles.allergenButton,
              styles.otherButton,
              { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
            ]}
            onPress={() => setShowOtherModal(true)}
          >
            <MaterialCommunityIcons name="plus" size={20} color={onboardingColors.textMuted} />
            <Text style={[styles.allergenLabel, { color: onboardingColors.textMuted }]}>
              Other
            </Text>
          </AnimatedPressable>
        </View>

        {/* Custom allergens chips */}
        {customAllergens.length > 0 && (
          <View style={styles.customChipsContainer}>
            {customAllergens.map((allergen) => (
              <View
                key={allergen}
                style={[styles.customChip, { backgroundColor: onboardingColors.accent }]}
              >
                <Text style={styles.customChipText}>{allergen}</Text>
                <TouchableOpacity onPress={() => removeCustomAllergen(allergen)}>
                  <MaterialCommunityIcons name="close" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <View style={styles.spacer} />

        <AnimatedPressable
          style={[
            styles.continueButton,
            { backgroundColor: onboardingColors.buttonEnabled },
            buttonAnimatedStyle,
          ]}
          onPress={handleContinue}
          onPressIn={() => {
            buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
          }}
          onPressOut={() => {
            buttonScale.value = withSpring(1, { damping: 15, stiffness: 400 });
          }}
        >
          <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
            Next
          </Text>
        </AnimatedPressable>
      </ScrollView>

      {/* Other allergen modal */}
      <Modal
        visible={showOtherModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOtherModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowOtherModal(false)}
        >
          <View
            style={[styles.modalContent, { backgroundColor: onboardingColors.surface }]}
            onStartShouldSetResponder={() => true}
          >
            <Text style={[styles.modalTitle, { color: onboardingColors.text }]}>
              Add allergy
            </Text>
            <RNTextInput
              value={otherAllergen}
              onChangeText={setOtherAllergen}
              placeholder="Enter allergy..."
              placeholderTextColor={onboardingColors.placeholder}
              autoFocus
              style={[
                styles.modalInput,
                { backgroundColor: onboardingColors.surfaceAlt || onboardingColors.background, color: onboardingColors.text },
              ]}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: onboardingColors.border }]}
                onPress={() => setShowOtherModal(false)}
              >
                <Text style={[styles.modalButtonText, { color: onboardingColors.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: onboardingColors.accent }]}
                onPress={handleAddOther}
              >
                <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>
                  Add
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontWeight: '700',
  },
  allergensGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  allergenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  otherButton: {
    borderStyle: 'dashed',
  },
  allergenEmoji: {
    fontSize: 18,
  },
  allergenLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  customChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  customChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 20,
  },
  customChipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  continueButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInput: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
