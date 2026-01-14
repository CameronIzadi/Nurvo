import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput as RNTextInput,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

type NameScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Name'>;
};

export default function NameScreen({ navigation }: NameScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const { data, setField } = useOnboarding();
  const [name, setName] = useState(data.name || '');

  const isFormValid = name.trim().length > 0;

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    if (!isFormValid) return;
    setField('name', name.trim());
    navigation.navigate('Motivation');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={3}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
              Pick a name that{'\n'}suits you best
            </Text>
          </View>

          <View style={styles.nameDisplayContainer}>
            <RNTextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={onboardingColors.placeholder}
              autoCapitalize="words"
              autoComplete="name"
              autoFocus
              style={[styles.nameInput, { color: onboardingColors.text }]}
              textAlign="center"
            />
            <View style={[styles.underline, { backgroundColor: onboardingColors.border }]} />
          </View>

          <View style={styles.spacer} />

          <TouchableOpacity
            style={[
              styles.continueButton,
              { backgroundColor: onboardingColors.buttonDisabled },
              isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
            ]}
            onPress={handleContinue}
            disabled={!isFormValid}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.continueButtonText,
                { color: onboardingColors.buttonTextDisabled },
                isFormValid && { color: onboardingColors.buttonTextEnabled },
              ]}
            >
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 48,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  nameDisplayContainer: {
    alignItems: 'center',
  },
  nameInput: {
    fontSize: 48,
    fontWeight: '700',
    width: '100%',
    paddingVertical: 8,
  },
  underline: {
    height: 3,
    width: '70%',
    borderRadius: 2,
    marginTop: 8,
  },
  spacer: {
    flex: 1,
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
