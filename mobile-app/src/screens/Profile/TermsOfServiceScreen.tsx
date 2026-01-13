import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const accentColor = '#C4A484';

export default function TermsOfServiceScreen() {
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

          <View style={[styles.section, { marginBottom: 0 }]}>
            <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
              Contact
            </Text>
            <Text style={[styles.sectionContent, { color: appColors.textSoft }]}>
              For questions about these Terms, contact us at{' '}
              <Text style={{ color: accentColor }}>legal@ophem.com</Text>
            </Text>
          </View>
        </LinearGradient>

        {/* Warning Note */}
        <View style={[styles.warningNote, { backgroundColor: 'rgba(255, 171, 145, 0.1)' }]}>
          <MaterialCommunityIcons name="alert-outline" size={18} color="#FFAB91" />
          <Text style={[styles.warningNoteText, { color: appColors.textSoft }]}>
            Please read these terms carefully. Using Ophem means you agree to these Terms and our Privacy Policy.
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

  // Warning note
  warningNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  warningNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
