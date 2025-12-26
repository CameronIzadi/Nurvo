import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function PrivacyPolicyScreen() {
  const { theme } = useTheme();

  const Section = ({ title, content }: { title: string; content: string }) => (
    <View style={styles.section}>
      <Text variant="titleMedium" style={styles.sectionTitle}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={styles.sectionContent}>
        {content}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="shield-account" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={styles.headerTitle}>
            Privacy Policy
          </Text>
          <Text variant="bodyMedium" style={styles.headerSubtitle}>
            Last updated: December 2024
          </Text>
        </LinearGradient>

        {/* Content Card */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.contentCard}
        >
          <Section
            title="Information We Collect"
            content="We collect information you provide directly to us, including your email, profile information (age, gender, height, weight), dietary preferences, allergies, medical conditions, and food tracking data. We also collect usage information to improve our services."
          />

          <Section
            title="How We Use Your Information"
            content="We use your information to provide personalized nutrition recommendations, calculate your metabolic rate, generate meal plans, and track your progress. Your data helps us improve our AI models and app functionality."
          />

          <Section
            title="Data Security"
            content="We implement industry-standard security measures to protect your personal information. Your data is encrypted both in transit and at rest. We never sell your personal information to third parties."
          />

          <Section
            title="Third-Party Services"
            content="We use third-party services like RevenueCat for subscription management and analytics providers to improve our app. These services have their own privacy policies and data practices."
          />

          <Section
            title="Your Rights"
            content="You have the right to access, update, or delete your personal information at any time. You can also request a copy of your data or opt out of certain data collection practices by contacting our support team."
          />

          <Section
            title="Contact Us"
            content="If you have questions about this Privacy Policy or how we handle your data, please contact us at privacy@ophem.com"
          />
        </LinearGradient>

        {/* Info Card */}
        <LinearGradient
          colors={['#1E3A5F', '#2A4A6F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color="#64B5F6" />
            <Text variant="labelMedium" style={styles.infoCardBadge}>
              YOUR PRIVACY MATTERS
            </Text>
          </View>
          <Text variant="bodyMedium" style={styles.infoCardText}>
            We are committed to protecting your privacy and being transparent about how we use your data.
          </Text>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },

  // Header Card
  headerCard: {
    padding: 32,
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#90A4AE',
  },

  // Content Card
  contentCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionContent: {
    color: '#B0BEC5',
    lineHeight: 22,
  },

  // Info Card
  infoCard: {
    padding: 20,
    borderRadius: 20,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoCardBadge: {
    color: '#64B5F6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoCardText: {
    color: '#90CAF9',
    lineHeight: 20,
  },
});
