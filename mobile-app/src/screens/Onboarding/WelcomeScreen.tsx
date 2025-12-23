import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type WelcomeScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Welcome'>;
};

export default function WelcomeScreen({ navigation }: WelcomeScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.heroSection}>
          <Text variant="displayMedium" style={styles.title}>
            Welcome to Ophem
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            Your AI-powered fitness companion that tracks your progress without the scale
          </Text>
        </View>

        <View style={styles.featuresSection}>
          <FeatureItem
            icon="scale-balance"
            title="No More Weighing"
            description="We predict your weight loss/gain based on what you eat"
          />
          <FeatureItem
            icon="camera"
            title="Snap Your Meals"
            description="Take a photo and we'll analyze the nutrition instantly"
          />
          <FeatureItem
            icon="brain"
            title="AI That Learns You"
            description="Our algorithm adapts to your unique metabolism over time"
          />
          <FeatureItem
            icon="food-apple"
            title="Personalized Plans"
            description="Get detailed meal plans tailored to your goals and preferences"
          />
        </View>

        <View style={styles.buttonSection}>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('GoalSelection')}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Let's Get Started
          </Button>
          <Text variant="bodySmall" style={styles.timeEstimate}>
            Takes about 2 minutes to set up
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

function FeatureItem({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <View style={styles.featureItem}>
      <View style={styles.featureIcon}>
        <Text style={styles.featureIconText}>{icon === 'scale-balance' ? '⚖️' : icon === 'camera' ? '📸' : icon === 'brain' ? '🧠' : '🍎'}</Text>
      </View>
      <View style={styles.featureText}>
        <Text variant="titleMedium" style={styles.featureTitle}>{title}</Text>
        <Text variant="bodySmall" style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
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
    justifyContent: 'space-between',
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 32,
  },
  title: {
    color: '#4CAF50',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtitle: {
    color: '#757575',
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 16,
  },
  featuresSection: {
    marginVertical: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureIconText: {
    fontSize: 24,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    color: '#212121',
    fontWeight: '600',
  },
  featureDescription: {
    color: '#757575',
    marginTop: 2,
  },
  buttonSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  button: {
    width: '100%',
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  timeEstimate: {
    color: '#9E9E9E',
    marginTop: 12,
  },
});
