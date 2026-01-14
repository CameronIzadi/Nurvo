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
import { Text, Chip } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type DislikesScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Dislikes'>;
};

export default function DislikesScreen({ navigation }: DislikesScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [foodDislikes, setFoodDislikes] = useState<string[]>(data.foodDislikes);
  const [newDislike, setNewDislike] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  const addDislike = () => {
    const trimmed = newDislike.trim();
    if (trimmed && !foodDislikes.includes(trimmed)) {
      setFoodDislikes([...foodDislikes, trimmed]);
      setNewDislike('');
    }
  };

  const removeDislike = (dislike: string) => {
    setFoodDislikes(foodDislikes.filter((d) => d !== dislike));
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    setField('foodDislikes', foodDislikes);
    navigation.navigate('BeforePhoto');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={15}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Any foods you'd rather avoid?
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <RNTextInput
              placeholder="e.g., Brussels sprouts"
              placeholderTextColor={onboardingColors.placeholder}
              value={newDislike}
              onChangeText={setNewDislike}
              style={[
                styles.input,
                { backgroundColor: onboardingColors.surface, color: onboardingColors.text },
              ]}
              onSubmitEditing={addDislike}
              returnKeyType="done"
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 300);
              }}
            />
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: onboardingColors.buttonEnabled }]}
              onPress={addDislike}
              activeOpacity={0.8}
            >
              <Text style={[styles.addButtonText, { color: onboardingColors.buttonTextEnabled }]}>
                Add
              </Text>
            </TouchableOpacity>
          </View>

          {foodDislikes.length > 0 && (
            <View style={styles.chipContainer}>
              {foodDislikes.map((dislike) => (
                <Chip
                  key={dislike}
                  onClose={() => removeDislike(dislike)}
                  style={[styles.chip, { backgroundColor: onboardingColors.surface }]}
                  textStyle={[styles.chipText, { color: onboardingColors.text }]}
                  closeIcon="close"
                >
                  {dislike}
                </Chip>
              ))}
            </View>
          )}

          <View style={styles.spacer} />

          <TouchableOpacity
            style={[styles.continueButton, { backgroundColor: onboardingColors.buttonEnabled }]}
            onPress={handleContinue}
            activeOpacity={0.8}
          >
            <Text style={[styles.continueButtonText, { color: onboardingColors.buttonTextEnabled }]}>
              Next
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
  keyboardView: {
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
  inputContainer: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
  },
  addButton: {
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  addButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 24,
  },
  chip: {},
  chipText: {
    fontSize: 15,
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
});
