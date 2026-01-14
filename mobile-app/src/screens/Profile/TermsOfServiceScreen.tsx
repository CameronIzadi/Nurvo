import React from 'react';
import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const accentColor = '#C4A484';

export default function TermsOfServiceScreen() {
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
          <Section title="Agreement to Terms">
            <Paragraph>
              These Terms of Service ("Terms") constitute a legally binding agreement between you ("User," "you," or "your") and Nurvo ("Company," "we," "us," or "our") governing your use of the Nurvo mobile application and related services (collectively, the "Service").
            </Paragraph>
            <Paragraph>
              {'\n'}By creating an account, accessing, or using the Service, you acknowledge that you have read, understood, and agree to be bound by these Terms and our Privacy Policy. If you do not agree to these Terms, you must not use the Service.
            </Paragraph>
          </Section>

          {/* Eligibility */}
          <Section title="1. Eligibility">
            <Paragraph>To use Nurvo, you must:</Paragraph>
            <BulletItem>Be at least 13 years of age (or 16 in the European Economic Area)</BulletItem>
            <BulletItem>Have the legal capacity to enter into a binding agreement</BulletItem>
            <BulletItem>Not be prohibited from using the Service under applicable law</BulletItem>
            <Paragraph>
              {'\n'}If you are between 13-18 years old, you represent that your parent or legal guardian has reviewed and agreed to these Terms on your behalf.
            </Paragraph>
          </Section>

          {/* Service Description */}
          <Section title="2. Service Description">
            <Paragraph>
              Nurvo is an AI-powered nutrition tracking application that provides:
            </Paragraph>
            <BulletItem>Meal logging through photos and manual entry</BulletItem>
            <BulletItem>AI-powered nutritional analysis of meals</BulletItem>
            <BulletItem>Personalized daily calorie and macronutrient targets</BulletItem>
            <BulletItem>Weight tracking and progress monitoring</BulletItem>
            <BulletItem>Restaurant recommendations based on dietary preferences ("Foody Finds")</BulletItem>
            <BulletItem>Weekly recap summaries and AI-generated insights</BulletItem>
            <BulletItem>Social features including friends and leaderboards</BulletItem>
            <Paragraph>
              {'\n'}The Service may be updated, modified, or discontinued at any time at our sole discretion.
            </Paragraph>
          </Section>

          {/* Account Registration */}
          <Section title="3. Account Registration and Security">
            <SubSection title="Account Creation">
              <Paragraph>
                You must create an account to use Nurvo. You agree to provide accurate, current, and complete information during registration and to update such information as necessary.
              </Paragraph>
            </SubSection>

            <SubSection title="Account Security">
              <Paragraph>
                You are responsible for:
              </Paragraph>
              <BulletItem>Maintaining the confidentiality of your login credentials</BulletItem>
              <BulletItem>All activities that occur under your account</BulletItem>
              <BulletItem>Notifying us immediately of any unauthorized access</BulletItem>
            </SubSection>

            <SubSection title="Account Restrictions">
              <Paragraph>
                You may not:
              </Paragraph>
              <BulletItem>Create multiple accounts or share your account</BulletItem>
              <BulletItem>Use another person's account without permission</BulletItem>
              <BulletItem>Transfer your account to another person</BulletItem>
            </SubSection>
          </Section>

          {/* Subscriptions */}
          <Section title="4. Subscriptions and Payments">
            <SubSection title="Free and Pro Tiers">
              <Paragraph>
                Nurvo offers both free and premium ("Pro") subscription tiers. Pro features include unlimited meal scans, Foody Finds restaurant recommendations, detailed analytics, and weekly AI insights.
              </Paragraph>
            </SubSection>

            <SubSection title="Billing">
              <BulletItem>Subscriptions are billed through Apple App Store or Google Play Store</BulletItem>
              <BulletItem>Payment is charged to your app store account at confirmation of purchase</BulletItem>
              <BulletItem>Subscriptions automatically renew unless canceled at least 24 hours before the end of the current period</BulletItem>
              <BulletItem>Your account will be charged for renewal within 24 hours prior to the end of the current period</BulletItem>
            </SubSection>

            <SubSection title="Free Trials">
              <Paragraph>
                We may offer free trial periods. If you do not cancel before the trial ends, you will be automatically charged for the subscription. Unused portions of free trials are forfeited upon subscribing.
              </Paragraph>
            </SubSection>

            <SubSection title="Cancellation and Refunds">
              <BulletItem>You may cancel your subscription at any time in your app store settings</BulletItem>
              <BulletItem>Cancellation takes effect at the end of the current billing period</BulletItem>
              <BulletItem>Refunds are subject to Apple App Store or Google Play Store policies</BulletItem>
              <BulletItem>We do not provide prorated refunds for partial subscription periods</BulletItem>
            </SubSection>

            <SubSection title="Price Changes">
              <Paragraph>
                We may change subscription prices with advance notice. Price changes take effect at the start of the next subscription period following notice.
              </Paragraph>
            </SubSection>
          </Section>

          {/* User Content */}
          <Section title="5. User Content">
            <SubSection title="Your Content">
              <Paragraph>
                You retain ownership of content you submit, including meal photos, food logs, and profile information ("User Content"). By submitting User Content, you grant us a worldwide, non-exclusive, royalty-free license to use, process, store, and display your User Content solely to provide and improve the Service.
              </Paragraph>
            </SubSection>

            <SubSection title="Content Responsibilities">
              <Paragraph>You are solely responsible for your User Content and represent that:</Paragraph>
              <BulletItem>You own or have rights to submit the content</BulletItem>
              <BulletItem>Your content does not violate any third-party rights</BulletItem>
              <BulletItem>Your content complies with applicable laws</BulletItem>
            </SubSection>

            <SubSection title="Content Removal">
              <Paragraph>
                We may remove User Content that violates these Terms or that we deem inappropriate, without prior notice or liability.
              </Paragraph>
            </SubSection>
          </Section>

          {/* Prohibited Conduct */}
          <Section title="6. Prohibited Conduct">
            <Paragraph>You agree not to:</Paragraph>
            <BulletItem>Violate any applicable law, regulation, or these Terms</BulletItem>
            <BulletItem>Use the Service for any illegal or unauthorized purpose</BulletItem>
            <BulletItem>Interfere with or disrupt the Service or servers</BulletItem>
            <BulletItem>Attempt to gain unauthorized access to any part of the Service</BulletItem>
            <BulletItem>Reverse engineer, decompile, or disassemble the Service</BulletItem>
            <BulletItem>Use automated systems (bots, scrapers) to access the Service</BulletItem>
            <BulletItem>Collect information about other users without consent</BulletItem>
            <BulletItem>Impersonate any person or entity</BulletItem>
            <BulletItem>Upload malicious code, viruses, or harmful content</BulletItem>
            <BulletItem>Circumvent any rate limiting or access controls</BulletItem>
            <BulletItem>Use the Service to harass, abuse, or harm others</BulletItem>
            <BulletItem>Resell, redistribute, or commercially exploit the Service</BulletItem>
          </Section>

          {/* Intellectual Property */}
          <Section title="7. Intellectual Property">
            <SubSection title="Our Property">
              <Paragraph>
                The Service, including its design, features, content, software, trademarks, logos, and all intellectual property rights therein, are owned by or licensed to Nurvo. These Terms do not grant you any right, title, or interest in the Service except for the limited license to use it as provided herein.
              </Paragraph>
            </SubSection>

            <SubSection title="Limited License">
              <Paragraph>
                Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license to access and use the Service for your personal, non-commercial purposes.
              </Paragraph>
            </SubSection>

            <SubSection title="Feedback">
              <Paragraph>
                If you provide feedback, suggestions, or ideas about the Service, you grant us the right to use such feedback without restriction or compensation to you.
              </Paragraph>
            </SubSection>
          </Section>

          {/* Medical Disclaimer */}
          <Section title="8. Health and Medical Disclaimer">
            <Paragraph style={{ fontWeight: '600' }}>
              IMPORTANT: NURVO IS NOT A MEDICAL DEVICE OR SERVICE.
            </Paragraph>
            <Paragraph>
              {'\n'}The Service provides general nutrition information and estimates for educational and informational purposes only. Nurvo is not intended to diagnose, treat, cure, or prevent any disease or medical condition.
            </Paragraph>
            <BulletItem>Nutritional estimates are approximations and may not be accurate</BulletItem>
            <BulletItem>AI-generated recommendations are not medical advice</BulletItem>
            <BulletItem>Always consult qualified healthcare professionals before making dietary changes</BulletItem>
            <BulletItem>Seek professional advice if you have medical conditions, eating disorders, or take medications</BulletItem>
            <BulletItem>Do not disregard professional medical advice based on information from Nurvo</BulletItem>
            <Paragraph>
              {'\n'}If you experience any adverse health effects, discontinue use immediately and consult a healthcare provider.
            </Paragraph>
          </Section>

          {/* Disclaimers */}
          <Section title="9. Disclaimers">
            <Paragraph>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
            </Paragraph>
            <BulletItem>Implied warranties of merchantability and fitness for a particular purpose</BulletItem>
            <BulletItem>Warranties of accuracy, reliability, or completeness of information</BulletItem>
            <BulletItem>Warranties that the Service will be uninterrupted, error-free, or secure</BulletItem>
            <BulletItem>Warranties regarding third-party services, products, or content</BulletItem>
            <Paragraph>
              {'\n'}Nutritional information provided by AI analysis is estimated and may not reflect actual nutritional values. Restaurant recommendations are based on publicly available information and may not be current or accurate.
            </Paragraph>
          </Section>

          {/* Limitation of Liability */}
          <Section title="10. Limitation of Liability">
            <Paragraph>
              TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW:
            </Paragraph>
            <Paragraph>
              {'\n'}NURVO AND ITS AFFILIATES, OFFICERS, DIRECTORS, EMPLOYEES, AND AGENTS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO:
            </Paragraph>
            <BulletItem>Loss of profits, data, or goodwill</BulletItem>
            <BulletItem>Personal injury or property damage</BulletItem>
            <BulletItem>Unauthorized access to or alteration of your data</BulletItem>
            <BulletItem>Actions or content of third parties</BulletItem>
            <BulletItem>Any matter relating to the Service</BulletItem>
            <Paragraph>
              {'\n'}IN NO EVENT SHALL OUR TOTAL LIABILITY EXCEED THE GREATER OF (A) THE AMOUNT YOU PAID US IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM, OR (B) ONE HUNDRED DOLLARS ($100).
            </Paragraph>
            <Paragraph>
              {'\n'}Some jurisdictions do not allow the exclusion of certain warranties or limitation of liability, so some of the above limitations may not apply to you.
            </Paragraph>
          </Section>

          {/* Indemnification */}
          <Section title="11. Indemnification">
            <Paragraph>
              You agree to indemnify, defend, and hold harmless Nurvo and its affiliates, officers, directors, employees, and agents from and against any claims, liabilities, damages, losses, costs, or expenses (including reasonable attorneys' fees) arising from:
            </Paragraph>
            <BulletItem>Your use of the Service</BulletItem>
            <BulletItem>Your violation of these Terms</BulletItem>
            <BulletItem>Your violation of any third-party rights</BulletItem>
            <BulletItem>Your User Content</BulletItem>
          </Section>

          {/* Dispute Resolution */}
          <Section title="12. Dispute Resolution">
            <SubSection title="Informal Resolution">
              <Paragraph>
                Before filing any legal claim, you agree to first contact us at legal@nurvo.com and attempt to resolve the dispute informally for at least 30 days.
              </Paragraph>
            </SubSection>

            <SubSection title="Binding Arbitration">
              <Paragraph>
                If informal resolution fails, any dispute arising from these Terms or the Service shall be resolved by binding arbitration administered by the American Arbitration Association ("AAA") under its Consumer Arbitration Rules. Arbitration shall be conducted in English, and the arbitrator's decision shall be final and binding.
              </Paragraph>
            </SubSection>

            <SubSection title="Class Action Waiver">
              <Paragraph>
                YOU AND NURVO AGREE THAT EACH MAY BRING CLAIMS AGAINST THE OTHER ONLY IN YOUR OR ITS INDIVIDUAL CAPACITY, AND NOT AS A PLAINTIFF OR CLASS MEMBER IN ANY PURPORTED CLASS OR REPRESENTATIVE PROCEEDING.
              </Paragraph>
            </SubSection>

            <SubSection title="Exceptions">
              <Paragraph>
                Notwithstanding the above, either party may seek injunctive or equitable relief in any court of competent jurisdiction to prevent infringement of intellectual property rights.
              </Paragraph>
            </SubSection>
          </Section>

          {/* Governing Law */}
          <Section title="13. Governing Law">
            <Paragraph>
              These Terms shall be governed by and construed in accordance with the laws of the State of Delaware, United States, without regard to its conflict of law provisions.
            </Paragraph>
            <Paragraph>
              {'\n'}For users outside the United States, these Terms and any dispute shall be governed by Delaware law, except where local consumer protection laws provide otherwise.
            </Paragraph>
          </Section>

          {/* Termination */}
          <Section title="14. Termination">
            <SubSection title="Termination by You">
              <Paragraph>
                You may terminate your account at any time by deleting your account through the app settings or contacting us at support@nurvo.com. Active subscriptions must be canceled separately through your app store.
              </Paragraph>
            </SubSection>

            <SubSection title="Termination by Us">
              <Paragraph>
                We may suspend or terminate your account and access to the Service at any time, with or without cause or notice, including for:
              </Paragraph>
              <BulletItem>Violation of these Terms</BulletItem>
              <BulletItem>Fraudulent, abusive, or illegal activity</BulletItem>
              <BulletItem>Extended periods of inactivity</BulletItem>
              <BulletItem>Upon request by law enforcement or government agencies</BulletItem>
            </SubSection>

            <SubSection title="Effect of Termination">
              <Paragraph>
                Upon termination, your right to use the Service will immediately cease. Sections 5-13 and any other provisions that by their nature should survive termination will continue to apply.
              </Paragraph>
            </SubSection>
          </Section>

          {/* General */}
          <Section title="15. General Provisions">
            <SubSection title="Entire Agreement">
              <Paragraph>
                These Terms, together with our Privacy Policy, constitute the entire agreement between you and Nurvo regarding the Service and supersede all prior agreements.
              </Paragraph>
            </SubSection>

            <SubSection title="Severability">
              <Paragraph>
                If any provision of these Terms is found to be unenforceable, the remaining provisions will continue in full force and effect.
              </Paragraph>
            </SubSection>

            <SubSection title="Waiver">
              <Paragraph>
                Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights.
              </Paragraph>
            </SubSection>

            <SubSection title="Assignment">
              <Paragraph>
                You may not assign or transfer these Terms without our prior written consent. We may assign our rights and obligations without restriction.
              </Paragraph>
            </SubSection>

            <SubSection title="Force Majeure">
              <Paragraph>
                We shall not be liable for any failure or delay in performance due to causes beyond our reasonable control, including natural disasters, war, terrorism, or internet service provider failures.
              </Paragraph>
            </SubSection>
          </Section>

          {/* Changes */}
          <Section title="16. Changes to These Terms">
            <Paragraph>
              We reserve the right to modify these Terms at any time. We will notify you of material changes by:
            </Paragraph>
            <BulletItem>Posting the updated Terms in the app</BulletItem>
            <BulletItem>Updating the "Effective Date" at the top</BulletItem>
            <BulletItem>Sending you a notification for significant changes</BulletItem>
            <Paragraph>
              {'\n'}Your continued use of the Service after changes become effective constitutes your acceptance of the revised Terms. If you do not agree to the new Terms, you must stop using the Service.
            </Paragraph>
          </Section>

          {/* Contact */}
          <View style={[styles.section, { marginBottom: 0 }]}>
            <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
              17. Contact Information
            </Text>
            <Paragraph>
              If you have questions about these Terms, please contact us:
            </Paragraph>
            <View style={styles.contactInfo}>
              <Text style={[styles.sectionContent, { color: appColors.textSoft }]}>
                Email:{' '}
                <Text
                  style={{ color: accentColor }}
                  onPress={() => Linking.openURL('mailto:legal@nurvo.com')}
                >
                  legal@nurvo.com
                </Text>
              </Text>
              <Text style={[styles.sectionContent, { color: appColors.textSoft, marginTop: 4 }]}>
                Support:{' '}
                <Text
                  style={{ color: accentColor }}
                  onPress={() => Linking.openURL('mailto:support@nurvo.com')}
                >
                  support@nurvo.com
                </Text>
              </Text>
            </View>
          </View>
        </LinearGradient>

        <View style={[styles.warningNote, { backgroundColor: 'rgba(255, 171, 145, 0.1)' }]}>
          <MaterialCommunityIcons name="alert-outline" size={18} color="#FFAB91" />
          <Text style={[styles.warningNoteText, { color: appColors.textSoft }]}>
            By using Nurvo, you acknowledge that you have read, understood, and agree to be bound by these Terms and our Privacy Policy.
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
