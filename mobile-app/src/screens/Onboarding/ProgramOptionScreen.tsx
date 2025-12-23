import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type ProgramOptionScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ProgramOption'>;
};

export default function ProgramOptionScreen({ navigation }: ProgramOptionScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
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
            <Surface style={styles.optionCard} elevation={2}>
              <Text style={styles.optionEmoji}>🤖</Text>
              <Text variant="titleLarge" style={styles.optionTitle}>
                Create My Program
              </Text>
              <Text variant="bodyMedium" style={styles.optionDescription}>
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
              <Text style={styles.optionEmoji}>📄</Text>
              <Text variant="titleLarge" style={styles.optionTitle}>
                Upload My Program
              </Text>
              <Text variant="bodyMedium" style={styles.optionDescription}>
                Already have a diet or workout plan? Upload it and we'll analyze and track it
              </Text>
            </Surface>
          </TouchableOpacity>
        </View>

        <Button
          mode="outlined"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          contentStyle={styles.buttonContent}
        >
          Back
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  content: {
    flex: 1,
    padding: 24,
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
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  optionEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  optionTitle: {
    color: '#212121',
    fontWeight: '600',
    textAlign: 'center',
  },
  optionDescription: {
    color: '#757575',
    textAlign: 'center',
    marginTop: 8,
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
  backButton: {
    borderRadius: 12,
    marginTop: 24,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
