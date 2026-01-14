import React from 'react';
import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const accentColor = '#C4A484';

export default function PrivacyPolicyScreen() {
  const { theme, appColors } = useTheme();
  const cardGradient = appColors.cardGradient;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
        {title}
      </Text>
      {children}
    </View>
  );

  const Paragraph = ({ children }: { children: React.ReactNode }) => (
    <Text style={[styles.sectionContent, { color: appColors.textSoft }]}>
      {children}
    </Text>
  );

  const BulletItem = ({ children }: { children: React.ReactNode }) => (
    <View style={styles.bulletRow}>
      <Text style={[styles.bullet, { color: appColors.textSoft }]}>•</Text>
      <Text style={[styles.bulletText, { color: appColors.textSoft }]}>{children}</Text>
    </View>
  );

  const SubSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.subSection}>
      <Text style={[styles.subSectionTitle, { color: appColors.cardText }]}>{title}</Text>
      {children}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.lastUpdated, { color: appColors.textMuted }]}>
          Effective Date: January 14, 2026
        </Text>

        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.contentCard}
        >
          {/* Introduction */}
          <Section title="Introduction">
            <Paragraph>
              Nurvo ("we," "us," or "our") operates the Nurvo mobile application (the "Service"). This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our Service.
            </Paragraph>
            <Paragraph>
              {'\n'}By using Nurvo, you consent to the data practices described in this policy. If you do not agree with this policy, please do not use the Service.
            </Paragraph>
          </Section>

          {/* Information We Collect */}
          <Section title="1. Information We Collect">
            <SubSection title="Personal Information">
              <BulletItem>Account information: email address, name, password</BulletItem>
              <BulletItem>Profile information: age, date of birth, sex, height, weight</BulletItem>
              <BulletItem>Health goals: target weight, dietary goals, activity level</BulletItem>
              <BulletItem>Dietary preferences: allergies, medical conditions, food dislikes</BulletItem>
            </SubSection>

            <SubSection title="Health & Nutrition Data">
              <BulletItem>Meal logs and food entries</BulletItem>
              <BulletItem>Photos of meals (processed for nutrition analysis)</BulletItem>
              <BulletItem>Weight measurements and body metrics</BulletItem>
              <BulletItem>Calorie and macronutrient tracking data</BulletItem>
              <BulletItem>Water intake records</BulletItem>
            </SubSection>

            <SubSection title="Location Data">
              <BulletItem>Approximate location (when using Foody Finds restaurant recommendations)</BulletItem>
              <BulletItem>We only access location when you explicitly use location-based features</BulletItem>
            </SubSection>

            <SubSection title="Device & Usage Information">
              <BulletItem>Device type, operating system, and unique device identifiers</BulletItem>
              <BulletItem>App usage patterns and feature interactions</BulletItem>
              <BulletItem>Crash reports and performance data</BulletItem>
              <BulletItem>IP address and general location (country/region)</BulletItem>
            </SubSection>

            <SubSection title="Contacts (Optional)">
              <BulletItem>Contact list access (only with explicit permission for social features)</BulletItem>
              <BulletItem>Used solely to find friends already using Nurvo</BulletItem>
            </SubSection>
          </Section>

          {/* How We Use Your Information */}
          <Section title="2. How We Use Your Information">
            <Paragraph>We use your information to:</Paragraph>
            <BulletItem>Provide personalized nutrition targets and recommendations</BulletItem>
            <BulletItem>Analyze meal photos using AI to estimate nutritional content</BulletItem>
            <BulletItem>Generate weekly recap summaries and progress insights</BulletItem>
            <BulletItem>Power Foody Finds restaurant recommendations based on your dietary needs</BulletItem>
            <BulletItem>Track your progress toward health and fitness goals</BulletItem>
            <BulletItem>Process subscription payments and manage your account</BulletItem>
            <BulletItem>Send important service updates and notifications</BulletItem>
            <BulletItem>Improve our Service through aggregated, anonymized analytics</BulletItem>
            <BulletItem>Detect and prevent fraud, abuse, and security threats</BulletItem>
            <BulletItem>Comply with legal obligations</BulletItem>
          </Section>

          {/* AI Processing */}
          <Section title="3. AI and Automated Processing">
            <Paragraph>
              Nurvo uses artificial intelligence (AI) to provide core features:
            </Paragraph>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Meal Photo Analysis:</Text> Your meal photos are processed by Google's Gemini AI to estimate nutritional content. Photos are not stored permanently by the AI service after processing.
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Restaurant Recommendations:</Text> AI analyzes restaurant menus against your dietary preferences to suggest suitable options.
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Weekly Insights:</Text> AI generates personalized summaries based on your logged meals and progress.
            </BulletItem>
            <Paragraph>
              {'\n'}You have the right to request human review of AI-generated decisions that significantly affect you. Contact us at privacy@nurvo.com for such requests.
            </Paragraph>
          </Section>

          {/* Third-Party Services */}
          <Section title="4. Third-Party Services">
            <Paragraph>We share information with the following third-party service providers who process data on our behalf:</Paragraph>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Google Cloud/Vertex AI:</Text> AI processing for meal photo analysis and recommendations
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Google Maps Platform:</Text> Restaurant discovery and location services
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Amazon Web Services (AWS):</Text> Cloud infrastructure, data storage, and computing
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>RevenueCat:</Text> Subscription management and payment processing
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Apple App Store / Google Play:</Text> App distribution and in-app purchases
            </BulletItem>
            <Paragraph>
              {'\n'}These providers are contractually obligated to protect your data and use it only for providing their services to us. We do not sell your personal information to third parties.
            </Paragraph>
          </Section>

          {/* Data Retention */}
          <Section title="5. Data Retention">
            <Paragraph>
              We retain your personal information for as long as your account is active or as needed to provide you services. Specifically:
            </Paragraph>
            <BulletItem>Account and profile data: retained while your account is active</BulletItem>
            <BulletItem>Meal logs and nutrition data: retained to provide historical tracking and insights</BulletItem>
            <BulletItem>Meal photos: processed for nutrition analysis, then deleted within 24 hours</BulletItem>
            <BulletItem>Usage analytics: retained in aggregated form for up to 2 years</BulletItem>
            <Paragraph>
              {'\n'}Upon account deletion, we will delete or anonymize your personal information within 30 days, except where we are required to retain it for legal, accounting, or fraud prevention purposes.
            </Paragraph>
          </Section>

          {/* Data Security */}
          <Section title="6. Data Security">
            <Paragraph>
              We implement industry-standard security measures to protect your information:
            </Paragraph>
            <BulletItem>Encryption in transit (TLS/SSL) and at rest (AES-256)</BulletItem>
            <BulletItem>Secure authentication with hashed passwords</BulletItem>
            <BulletItem>Regular security assessments and monitoring</BulletItem>
            <BulletItem>Access controls limiting employee access to personal data</BulletItem>
            <BulletItem>Secure cloud infrastructure with AWS</BulletItem>
            <Paragraph>
              {'\n'}While we strive to protect your information, no method of transmission over the Internet or electronic storage is 100% secure. We cannot guarantee absolute security.
            </Paragraph>
          </Section>

          {/* Your Rights - General */}
          <Section title="7. Your Privacy Rights">
            <Paragraph>
              Depending on your location, you may have the following rights regarding your personal information:
            </Paragraph>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Access:</Text> Request a copy of your personal data
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Correction:</Text> Update or correct inaccurate information
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Deletion:</Text> Request deletion of your personal data
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Portability:</Text> Receive your data in a portable format
            </BulletItem>
            <BulletItem>
              <Text style={{ fontWeight: '600' }}>Withdraw Consent:</Text> Withdraw consent for optional data processing
            </BulletItem>
            <Paragraph>
              {'\n'}To exercise these rights, contact us at privacy@nurvo.com. We will respond within 30 days.
            </Paragraph>
          </Section>

          {/* GDPR Rights */}
          <Section title="8. Information for European Users (GDPR)">
            <Paragraph>
              If you are located in the European Economic Area (EEA), United Kingdom, or Switzerland, you have additional rights under the General Data Protection Regulation (GDPR):
            </Paragraph>
            <SubSection title="Legal Basis for Processing">
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Contract:</Text> Processing necessary to provide the Service you requested
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Consent:</Text> Processing based on your explicit consent (e.g., location access, contacts)
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Legitimate Interest:</Text> Processing for fraud prevention, security, and service improvement
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Legal Obligation:</Text> Processing required by applicable law
              </BulletItem>
            </SubSection>

            <SubSection title="Additional GDPR Rights">
              <BulletItem>Right to restrict processing of your data</BulletItem>
              <BulletItem>Right to object to processing based on legitimate interests</BulletItem>
              <BulletItem>Right not to be subject to automated decision-making</BulletItem>
              <BulletItem>Right to lodge a complaint with your local data protection authority</BulletItem>
            </SubSection>

            <SubSection title="International Transfers">
              <Paragraph>
                Your data may be transferred to and processed in the United States, where our servers are located. We ensure appropriate safeguards through Standard Contractual Clauses approved by the European Commission.
              </Paragraph>
            </SubSection>
          </Section>

          {/* CCPA Rights */}
          <Section title="9. Information for California Residents (CCPA)">
            <Paragraph>
              If you are a California resident, the California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA) provide you with additional rights:
            </Paragraph>
            <SubSection title="Your California Rights">
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Right to Know:</Text> Request disclosure of categories and specific pieces of personal information collected
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Right to Delete:</Text> Request deletion of your personal information
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Right to Correct:</Text> Request correction of inaccurate personal information
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Right to Opt-Out:</Text> Opt out of the "sale" or "sharing" of personal information
              </BulletItem>
              <BulletItem>
                <Text style={{ fontWeight: '600' }}>Right to Non-Discrimination:</Text> We will not discriminate against you for exercising your rights
              </BulletItem>
            </SubSection>

            <SubSection title="Categories of Information Collected">
              <BulletItem>Identifiers (name, email, device ID)</BulletItem>
              <BulletItem>Personal information under Cal. Civ. Code § 1798.80(e)</BulletItem>
              <BulletItem>Protected classification characteristics (age, sex)</BulletItem>
              <BulletItem>Commercial information (subscription history)</BulletItem>
              <BulletItem>Biometric information (photos for meal analysis)</BulletItem>
              <BulletItem>Internet/network activity (app usage)</BulletItem>
              <BulletItem>Geolocation data (approximate location)</BulletItem>
              <BulletItem>Inferences (health goals, dietary preferences)</BulletItem>
              <BulletItem>Sensitive personal information (health data)</BulletItem>
            </SubSection>

            <Paragraph>
              {'\n'}We do not sell your personal information. To exercise your rights, contact privacy@nurvo.com or use our in-app account deletion feature.
            </Paragraph>
          </Section>

          {/* Children's Privacy */}
          <Section title="10. Children's Privacy">
            <Paragraph>
              Nurvo is not intended for children under 13 years of age (or 16 in the EEA). We do not knowingly collect personal information from children under these ages.
            </Paragraph>
            <Paragraph>
              {'\n'}If you are a parent or guardian and believe your child has provided us with personal information, please contact us at privacy@nurvo.com. If we discover we have collected information from a child under the applicable age, we will promptly delete it.
            </Paragraph>
          </Section>

          {/* Changes to Policy */}
          <Section title="11. Changes to This Privacy Policy">
            <Paragraph>
              We may update this Privacy Policy from time to time. We will notify you of any material changes by:
            </Paragraph>
            <BulletItem>Posting the new Privacy Policy in the app</BulletItem>
            <BulletItem>Updating the "Effective Date" at the top</BulletItem>
            <BulletItem>Sending you a notification for significant changes</BulletItem>
            <Paragraph>
              {'\n'}We encourage you to review this Privacy Policy periodically. Your continued use of the Service after changes constitutes acceptance of the updated policy.
            </Paragraph>
          </Section>

          {/* Contact */}
          <View style={[styles.section, { marginBottom: 0 }]}>
            <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
              12. Contact Us
            </Text>
            <Paragraph>
              If you have questions about this Privacy Policy or wish to exercise your privacy rights, please contact us:
            </Paragraph>
            <View style={styles.contactInfo}>
              <Text style={[styles.sectionContent, { color: appColors.textSoft }]}>
                Email:{' '}
                <Text
                  style={{ color: accentColor }}
                  onPress={() => Linking.openURL('mailto:privacy@nurvo.com')}
                >
                  privacy@nurvo.com
                </Text>
              </Text>
            </View>
            <Paragraph>
              {'\n'}For GDPR inquiries, you may also contact your local data protection authority if you believe we have not adequately addressed your concerns.
            </Paragraph>
          </View>
        </LinearGradient>

        <View style={[styles.infoNote, { backgroundColor: 'rgba(100, 181, 246, 0.1)' }]}>
          <MaterialCommunityIcons name="shield-check" size={18} color="#64B5F6" />
          <Text style={[styles.infoNoteText, { color: appColors.textSoft }]}>
            We are committed to protecting your privacy and giving you control over your personal information.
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
  lastUpdated: {
    fontSize: 13,
    marginBottom: 16,
  },
  contentCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionContent: {
    fontSize: 14,
    lineHeight: 22,
  },
  subSection: {
    marginTop: 12,
    marginBottom: 8,
  },
  subSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
    paddingRight: 16,
  },
  bullet: {
    fontSize: 14,
    lineHeight: 22,
    marginRight: 8,
    marginTop: 0,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  contactInfo: {
    marginTop: 12,
  },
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
