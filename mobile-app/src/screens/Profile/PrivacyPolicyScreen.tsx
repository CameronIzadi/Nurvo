import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function PrivacyPolicyScreen() {
  const { theme, isDark } = useTheme();
  const cardGradient = isDark ? ['#263238', '#2C3942'] : ['#ffffff', '#f1f7f8'];
  const infoGradient = isDark ? ['#1E3A5F', '#2A4A6F'] : ['#e3f2fd', '#f1f8ff'];

  const Section = ({ title, content }: { title: string; content: string }) => (
    <View style={styles.section}>
      <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={[styles.sectionContent, { color: theme.colors.onSurfaceVariant }]}>
        {content}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="shield-account" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Privacy Policy
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            Last updated: March 2025
          </Text>
        </LinearGradient>

        {/* Content Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.contentCard}
        >
          <Section
            title="Information We Collect"
            content="We collect information you provide directly, such as your email, username, profile details (age, height, weight, goals), dietary preferences, allergies, and meal logs. If you use photo logging, we process meal images to estimate nutrition. We also collect basic usage and device data to keep the app secure and reliable."
          />

          <Section
            title="How We Use Your Information"
            content="We use your information to personalize your targets, estimate nutrition from photos, provide Foody Finds recommendations, and track your progress over time. We also use aggregated usage data to improve performance, safety, and product decisions."
          />

          <Section
            title="AI & Third-Party Services"
            content="We use third-party services to deliver key features, such as AI analysis, restaurant discovery, and subscriptions. These providers process data on our behalf under their own terms. We do not sell your personal information."
          />

          <Section
            title="Data Retention"
            content="We retain your data while your account is active to provide the service. You can request deletion of your account and associated data at any time."
          />

          <Section
            title="Your Rights"
            content="You can access and update your information in the app. You may also request a copy of your data or account deletion by contacting support."
          />

          <Section
            title="Contact Us"
            content="If you have questions about this Privacy Policy, please contact us at privacy@ophem.com"
          />
        </LinearGradient>

        {/* Info Card */}
        <LinearGradient
          colors={infoGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <View style={styles.infoCardHeader}>
            <MaterialCommunityIcons name="information-outline" size={20} color="#64B5F6" />
            <Text variant="labelMedium" style={[styles.infoCardBadge, { color: theme.colors.primary }]}>
              YOUR PRIVACY MATTERS
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.infoCardText, { color: theme.colors.onSurfaceVariant }]}>
            We are committed to transparent data practices and giving you control over your information.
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
