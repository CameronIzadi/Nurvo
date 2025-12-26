import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function TermsOfServiceScreen() {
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
          <MaterialCommunityIcons name="file-document" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={styles.headerTitle}>
            Terms of Service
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
            title="Acceptance of Terms"
            content="By accessing and using Ophem, you accept and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service."
          />

          <Section
            title="Service Description"
            content="Ophem provides AI-powered nutrition tracking and meal planning services. Our recommendations are based on general nutritional guidelines and should not replace professional medical advice."
          />

          <Section
            title="User Responsibilities"
            content="You are responsible for maintaining the confidentiality of your account, providing accurate information, and using the service in compliance with all applicable laws. You agree not to misuse the service or interfere with its operation."
          />

          <Section
            title="Subscription & Billing"
            content="Subscriptions are billed through your app store account. You can cancel at any time through your app store settings. Refunds are handled according to app store policies."
          />

          <Section
            title="Medical Disclaimer"
            content="Ophem is not a medical service and does not provide medical advice. Always consult with qualified healthcare professionals before making changes to your diet, especially if you have medical conditions or are taking medications."
          />

          <Section
            title="Limitation of Liability"
            content="We provide the service 'as is' without warranties of any kind. We are not liable for any damages resulting from your use of the service, including but not limited to health outcomes or data loss."
          />

          <Section
            title="Changes to Terms"
            content="We reserve the right to modify these terms at any time. We will notify you of significant changes. Continued use of the service after changes constitutes acceptance of the new terms."
          />

          <Section
            title="Contact"
            content="For questions about these Terms of Service, contact us at legal@ophem.com"
          />
        </LinearGradient>

        {/* Warning Card */}
        <LinearGradient
          colors={['#3E2723', '#4E342E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.warningCard}
        >
          <View style={styles.warningCardHeader}>
            <MaterialCommunityIcons name="alert-outline" size={20} color="#FFAB91" />
            <Text variant="labelMedium" style={styles.warningCardBadge}>
              IMPORTANT
            </Text>
          </View>
          <Text variant="bodyMedium" style={styles.warningCardText}>
            Please read these terms carefully. Using Ophem means you agree to these terms and our Privacy Policy.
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
