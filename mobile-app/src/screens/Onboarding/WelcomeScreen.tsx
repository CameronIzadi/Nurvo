import React from 'react';
import { View, StyleSheet, Image, ScrollView } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type WelcomeScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Welcome'>;
};

const features = [
  {
    icon: 'camera',
    title: 'Photo Logging',
    description: 'Just snap it eat',
  },
  {
    icon: 'scale-off',
    title: 'No Weigh-ins',
    description: 'Focus on fuel',
  },
  {
    icon: 'brain',
    title: 'Adaptive AI',
    description: 'Evolving targets',
  },
  {
    icon: 'account',
    title: 'Personalized',
    description: 'Made for you',
  },
];

export default function WelcomeScreen({ navigation }: WelcomeScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero Image */}
        <View style={styles.imageContainer}>
          <View style={styles.imagePlaceholder}>
            <Text style={styles.heroEmoji}>🍎🥗🍌</Text>
          </View>
        </View>

        {/* Main Heading */}
        <Text variant="displaySmall" style={styles.mainTitle}>
          Eat Smarter,{'\n'}Not Less.
        </Text>

        {/* Feature Cards Grid */}
        <View style={styles.featuresGrid}>
          {features.map((feature, index) => (
            <Surface key={index} style={styles.featureCard} elevation={2}>
              <View style={styles.featureIconContainer}>
                <MaterialCommunityIcons
                  name={feature.icon as any}
                  size={28}
                  color="#13c8ec"
                />
              </View>
              <Text variant="titleMedium" style={styles.featureTitle}>
                {feature.title}
              </Text>
              <Text variant="bodySmall" style={styles.featureDescription}>
                {feature.description}
              </Text>
            </Surface>
          ))}
        </View>

        {/* CTA Button */}
        <Button
          mode="contained"
          onPress={() => navigation.navigate('GoalSelection')}
          style={styles.ctaButton}
          contentStyle={styles.ctaButtonContent}
          icon="arrow-right"
          contentStyle={{ flexDirection: 'row-reverse' }}
        >
          Set My Targets
        </Button>

        {/* Time Estimate Badge */}
        <View style={styles.timeBadge}>
          <MaterialCommunityIcons name="clock-outline" size={16} color="#13c8ec" />
          <Text variant="bodySmall" style={styles.timeText}>
            Takes 3-4 mins
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 16,
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  imagePlaceholder: {
    width: 280,
    height: 200,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 80,
  },
  mainTitle: {
    color: '#212121',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 48,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  featureCard: {
    width: '48%',
    backgroundColor: '#2C3E50',
    borderRadius: 16,
    padding: 16,
    alignItems: 'flex-start',
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(19, 200, 236, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureTitle: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 4,
  },
  featureDescription: {
    color: '#B0BEC5',
    fontSize: 12,
  },
  ctaButton: {
    borderRadius: 12,
    backgroundColor: '#13c8ec',
  },
  ctaButtonContent: {
    paddingVertical: 12,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    alignSelf: 'center',
  },
  timeText: {
    color: '#13c8ec',
    fontWeight: '500',
  },
});
