import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Button, Surface, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import StepIndicator from '../../components/StepIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type ProgramOptionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ProgramOption'>;
};

export default function ProgramOptionScreen({ navigation }: ProgramOptionScreenProps) {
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
      <View style={styles.content}>
        <StepIndicator currentStep={6} totalSteps={6} />
        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.stepIndicator}>Step 6 of 6</Text>
          <Text variant="headlineMedium" style={styles.title}>
            How would you like to proceed?
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            We can create a personalized plan or analyze your existing one
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          <TouchableOpacity
            onPress={() => navigation.navigate('ProgramGeneration')}
            activeOpacity={0.7}
          >
            <Surface style={[styles.optionCard, styles.optionCardPrimary]} elevation={2}>
              <MaterialCommunityIcons name="brain" size={56} color="#4CAF50" />
              <Text variant="titleLarge" style={[styles.optionTitle, styles.optionTitlePrimary]}>
                Create My Program
              </Text>
              <Text variant="bodyMedium" style={[styles.optionDescription, styles.optionDescriptionPrimary]}>
                Let our AI create a personalized diet and exercise plan based on your goals
              </Text>
              <View style={styles.recommendedBadge}>
                <Text style={styles.recommendedText}>Recommended</Text>
              </View>
            </Surface>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('ProgramUpload')}
            activeOpacity={0.7}
          >
            <Surface style={styles.optionCard} elevation={2}>
              <MaterialCommunityIcons name="file-upload" size={56} color="#FFFFFF" />
              <Text variant="titleLarge" style={styles.optionTitle}>
                Upload My Program
              </Text>
              <Text variant="bodyMedium" style={styles.optionDescription}>
                Already have a diet or workout plan? Upload it and we'll analyze and track it
              </Text>
            </Surface>
          </TouchableOpacity>
        </View>
      </View>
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
  content: {
    flex: 1,
    padding: 24,
    paddingTop: 8,
  },
  header: {
    marginBottom: 32,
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
  optionsContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
  },
  optionCard: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#37474F',
    alignItems: 'center',
  },
  optionCardPrimary: {
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  optionEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  optionTitle: {
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
  },
  optionTitlePrimary: {
    color: '#212121',
  },
  optionDescription: {
    color: '#E0E0E0',
    textAlign: 'center',
    marginTop: 8,
  },
  optionDescriptionPrimary: {
    color: '#757575',
  },
  recommendedBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 12,
  },
  recommendedText: {
    color: '#4CAF50',
    fontWeight: '600',
    fontSize: 12,
  },
});
