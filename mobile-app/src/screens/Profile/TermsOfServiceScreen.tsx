import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function TermsOfServiceScreen() {
  const { theme, isDark } = useTheme();
  const cardGradient = isDark ? ['#263238', '#2C3942'] : ['#ffffff', '#f1f7f8'];
  const warningGradient = isDark ? ['#3E2723', '#4E342E'] : ['#fff1e6', '#ffe8d6'];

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
          <MaterialCommunityIcons name="file-document" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Terms of Service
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
            title="Acceptance of Terms"
            content="By creating an account or using Ophem, you agree to these Terms. If you do not agree, do not use the service."
          />

          <Section
            title="Service Description"
            content="Ophem provides AI-powered nutrition tracking, meal insights, photo analysis, and restaurant recommendations. Information provided by Ophem is for general wellness and does not replace professional medical advice."
          />

          <Section
            title="User Responsibilities"
            content="You are responsible for your account, keeping your credentials secure, and providing accurate information. You agree not to misuse the service, attempt to access it improperly, or disrupt other users."
          />

          <Section
            title="Subscription & Billing"
            content="Subscriptions are billed through your app store account. You can cancel at any time in your app store settings. Refunds follow the app store's policies."
          />

          <Section
            title="Medical Disclaimer"
            content="Ophem is not a medical service. Consult a qualified healthcare professional before making changes to diet or exercise, especially if you have medical conditions or take medications."
          />

          <Section
            title="Limitation of Liability"
            content="The service is provided 'as is' without warranties. To the fullest extent permitted by law, Ophem is not liable for damages arising from your use of the service."
          />

          <Section
            title="Changes to Terms"
            content="We may update these Terms over time. Continued use of the service after changes means you accept the updated Terms."
          />

          <Section
            title="Contact"
            content="For questions about these Terms, contact us at legal@ophem.com"
          />
        </LinearGradient>

        {/* Warning Card */}
        <LinearGradient
          colors={warningGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.warningCard}
        >
          <View style={styles.warningCardHeader}>
            <MaterialCommunityIcons name="alert-outline" size={20} color="#FFAB91" />
            <Text variant="labelMedium" style={[styles.warningCardBadge, { color: theme.colors.primary }]}>
              IMPORTANT
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.warningCardText, { color: theme.colors.onSurfaceVariant }]}>
            Please read these terms carefully. Using Ophem means you agree to these Terms and our Privacy Policy.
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

  // Warning Card
  warningCard: {
    padding: 20,
    borderRadius: 20,
  },
  warningCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  warningCardBadge: {
    color: '#FFAB91',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  warningCardText: {
    color: '#FFCCBC',
    lineHeight: 20,
  },
});
