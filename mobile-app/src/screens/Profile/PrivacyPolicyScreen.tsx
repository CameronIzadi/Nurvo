import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const accentColor = '#C4A484';

export default function PrivacyPolicyScreen() {
  const { theme, appColors } = useTheme();
  const cardGradient = appColors.cardGradient;

  const Section = ({ title, content }: { title: string; content: string }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
        {title}
      </Text>
      <Text style={[styles.sectionContent, { color: appColors.textSoft }]}>
        {content}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Last Updated */}
        <Text style={[styles.lastUpdated, { color: appColors.textMuted }]}>
          Last updated: March 2025
        </Text>

        {/* Content Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.contentCard}
        >
          <Section
            title="Information We Collect"
            content="We collect information you provide directly, such as your email, name, profile details (age, height, weight, goals), dietary preferences, allergies, and meal logs. If you use photo logging, we process meal images to estimate nutrition. We also collect basic usage and device data to keep the app secure and reliable."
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

          <View style={[styles.section, { marginBottom: 0 }]}>
            <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Contact Us
            </Text>
            <Text style={[styles.sectionContent, { color: appColors.textSoft }]}>
              If you have questions about this Privacy Policy, please contact us at{' '}
              <Text style={{ color: accentColor }}>privacy@ophem.com</Text>
            </Text>
          </View>
        </LinearGradient>

        {/* Info Note */}
        <View style={[styles.infoNote, { backgroundColor: 'rgba(100, 181, 246, 0.1)' }]}>
          <MaterialCommunityIcons name="shield-check" size={18} color="#64B5F6" />
          <Text style={[styles.infoNoteText, { color: appColors.textSoft }]}>
            We are committed to transparent data practices and giving you control over your information.
          </Text>
        </View>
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
    paddingBottom: 40,
  },

  // Last updated
  lastUpdated: {
    fontSize: 13,
    marginBottom: 16,
  },

  // Content Card
  contentCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  sectionContent: {
    fontSize: 14,
    lineHeight: 22,
  },

  // Info note
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
