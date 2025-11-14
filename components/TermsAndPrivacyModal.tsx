import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import { AlertTriangle, Shield, Eye, FileText } from 'lucide-react-native';

interface TermsAndPrivacyModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export default function TermsAndPrivacyModal({
  visible,
  onAccept,
  onDecline,
}: TermsAndPrivacyModalProps) {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy' | 'vdp'>('terms');

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDecline}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <AlertTriangle color={colors.warning} size={32} />
            <Text style={styles.title}>LEGAL & COMPLIANCE NOTICE</Text>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'terms' && styles.activeTab]}
              onPress={() => setActiveTab('terms')}
            >
              <FileText size={16} color={activeTab === 'terms' ? colors.primary : colors.textSecondary} />
              <Text style={[styles.tabText, activeTab === 'terms' && styles.activeTabText]}>
                Terms of Use
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'privacy' && styles.activeTab]}
              onPress={() => setActiveTab('privacy')}
            >
              <Shield size={16} color={activeTab === 'privacy' ? colors.primary : colors.textSecondary} />
              <Text style={[styles.tabText, activeTab === 'privacy' && styles.activeTabText]}>
                Privacy & GDPR
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'vdp' && styles.activeTab]}
              onPress={() => setActiveTab('vdp')}
            >
              <Eye size={16} color={activeTab === 'vdp' ? colors.primary : colors.textSecondary} />
              <Text style={[styles.tabText, activeTab === 'vdp' && styles.activeTabText]}>
                Disclosure Policy
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {activeTab === 'terms' && (
              <>
                <Text style={styles.sectionTitle}>Acceptable Use Policy</Text>

                <Text style={styles.warningText}>
                  ⚠️ IMPORTANT: This tool is for authorized security testing only.
                </Text>

                <Text style={styles.bodyText}>
                  By using this application, you explicitly agree to:
                </Text>

                <Text style={styles.listItem}>
                  • ONLY scan systems you own or have explicit written permission to test
                </Text>

                <Text style={styles.listItem}>
                  • Comply with all applicable laws including Computer Fraud and Abuse Act (CFAA),
                  Computer Misuse Act, and similar legislation worldwide
                </Text>

                <Text style={styles.listItem}>
                  • Accept full responsibility for your scanning activities
                </Text>

                <Text style={styles.listItem}>
                  • Use rate-limited scanning (max 5-10 requests/second) to avoid service disruption
                </Text>

                <Text style={styles.sectionTitle}>Permitted Targets</Text>

                <Text style={styles.bodyText}>
                  For testing purposes, you may use: scanme.nmap.org (official test host)
                </Text>

                <Text style={styles.bodyText}>
                  DO NOT scan: localhost, 127.0.0.1, private IP ranges (10.x, 172.16-31.x, 192.168.x),
                  link-local addresses, or any system without authorization.
                </Text>

                <Text style={styles.sectionTitle}>Prohibited Activities</Text>

                <Text style={styles.listItem}>
                  • Scanning systems without explicit authorization
                </Text>

                <Text style={styles.listItem}>
                  • Attempting to exploit discovered vulnerabilities
                </Text>

                <Text style={styles.listItem}>
                  • Using the tool for malicious purposes
                </Text>

                <Text style={styles.listItem}>
                  • Circumventing rate limits or security controls
                </Text>

                <Text style={styles.listItem}>
                  • Sharing access credentials with unauthorized parties
                </Text>

                <Text style={styles.sectionTitle}>Consequences of Misuse</Text>

                <Text style={styles.bodyText}>
                  Violation of these terms may result in: immediate service termination,
                  legal action, and reporting to relevant authorities.
                </Text>

                <Text style={styles.sectionTitle}>Liability Disclaimer</Text>

                <Text style={styles.bodyText}>
                  This tool is provided "AS IS" without warranties. The developers assume
                  NO LIABILITY for misuse, damages, or legal consequences arising from your use.
                </Text>
              </>
            )}

            {activeTab === 'privacy' && (
              <>
                <Text style={styles.sectionTitle}>Privacy Policy & GDPR Compliance</Text>

                <Text style={styles.bodyText}>
                  Effective Date: {new Date().toISOString().split('T')[0]}
                </Text>

                <Text style={styles.sectionTitle}>Data Collection</Text>

                <Text style={styles.bodyText}>
                  We collect the following data to ensure service security and prevent abuse:
                </Text>

                <Text style={styles.listItem}>
                  • Anonymized IP address (last octet removed, e.g., 192.168.1.xxx)
                </Text>

                <Text style={styles.listItem}>
                  • Scan timestamps and target hosts (domains only, no paths)
                </Text>

                <Text style={styles.listItem}>
                  • Scan type and configuration (port range, wordlist size)
                </Text>

                <Text style={styles.listItem}>
                  • Result metadata (number of findings, scan duration)
                </Text>

                <Text style={styles.sectionTitle}>Legal Basis (GDPR Art. 6)</Text>

                <Text style={styles.bodyText}>
                  Processing is based on legitimate interest (Art. 6(1)(f)) for:
                </Text>

                <Text style={styles.listItem}>
                  • Security monitoring and abuse prevention
                </Text>

                <Text style={styles.listItem}>
                  • Service performance and reliability
                </Text>

                <Text style={styles.listItem}>
                  • Compliance with legal obligations
                </Text>

                <Text style={styles.sectionTitle}>Data Minimization</Text>

                <Text style={styles.bodyText}>
                  IP addresses are truncated/anonymized BEFORE storage. Full IPs are
                  never stored in our database.
                </Text>

                <Text style={styles.sectionTitle}>Data Retention</Text>

                <Text style={styles.listItem}>
                  • Scan history: 30 days (automatically deleted)
                </Text>

                <Text style={styles.listItem}>
                  • Anonymized logs: 90 days (for abuse detection)
                </Text>

                <Text style={styles.listItem}>
                  • Error logs: 7 days
                </Text>

                <Text style={styles.sectionTitle}>Your Rights (GDPR)</Text>

                <Text style={styles.bodyText}>
                  Under GDPR, you have the right to:
                </Text>

                <Text style={styles.listItem}>
                  • Access your personal data (Art. 15)
                </Text>

                <Text style={styles.listItem}>
                  • Request deletion (Art. 17, "Right to be forgotten")
                </Text>

                <Text style={styles.listItem}>
                  • Data portability (Art. 20)
                </Text>

                <Text style={styles.listItem}>
                  • Object to processing (Art. 21)
                </Text>

                <Text style={styles.bodyText}>
                  To exercise your rights, contact: privacy@portalfuzzer.app
                </Text>

                <Text style={styles.sectionTitle}>Data Protection Impact Assessment (DPIA)</Text>

                <Text style={styles.bodyText}>
                  Risks identified: potential misuse for unauthorized scanning,
                  IP logging. Mitigations: rate limiting, IP truncation, 30-day retention,
                  private IP blocking, user authentication.
                </Text>

                <Text style={styles.sectionTitle}>Third-Party Services</Text>

                <Text style={styles.bodyText}>
                  We use Supabase (EU region) for data storage, compliant with GDPR.
                </Text>
              </>
            )}

            {activeTab === 'vdp' && (
              <>
                <Text style={styles.sectionTitle}>Vulnerability Disclosure Policy (VDP)</Text>

                <Text style={styles.bodyText}>
                  We welcome responsible security research. If you discover a vulnerability
                  in this application:
                </Text>

                <Text style={styles.sectionTitle}>Reporting Guidelines</Text>

                <Text style={styles.listItem}>
                  1. Email: security@portalfuzzer.app with [SECURITY] in subject
                </Text>

                <Text style={styles.listItem}>
                  2. Include: detailed description, steps to reproduce, impact assessment
                </Text>

                <Text style={styles.listItem}>
                  3. Allow us 90 days to respond and fix before public disclosure
                </Text>

                <Text style={styles.listItem}>
                  4. Do NOT exploit the vulnerability beyond proof-of-concept
                </Text>

                <Text style={styles.sectionTitle}>Safe Harbor</Text>

                <Text style={styles.bodyText}>
                  We will NOT pursue legal action against researchers who:
                </Text>

                <Text style={styles.listItem}>
                  • Act in good faith
                </Text>

                <Text style={styles.listItem}>
                  • Follow this disclosure policy
                </Text>

                <Text style={styles.listItem}>
                  • Do not access/modify user data beyond testing
                </Text>

                <Text style={styles.listItem}>
                  • Do not perform DoS attacks
                </Text>

                <Text style={styles.sectionTitle}>Out of Scope</Text>

                <Text style={styles.bodyText}>
                  The following are NOT considered vulnerabilities:
                </Text>

                <Text style={styles.listItem}>
                  • Rate limiting bypasses (expected behavior)
                </Text>

                <Text style={styles.listItem}>
                  • Social engineering attacks
                </Text>

                <Text style={styles.listItem}>
                  • Third-party service vulnerabilities
                </Text>

                <Text style={styles.sectionTitle}>Recognition</Text>

                <Text style={styles.bodyText}>
                  Valid reports will be acknowledged in our security.txt and GitHub.
                </Text>

                <Text style={styles.sectionTitle}>Contact & PGP Key</Text>

                <Text style={styles.bodyText}>
                  Email: security@portalfuzzer.app
                  {'\n'}Response time: 48-72 hours
                  {'\n'}Preferred language: English
                </Text>
              </>
            )}

            <Text style={styles.consentText}>
              I have read and agree to the Terms of Use, Privacy Policy, and
              Vulnerability Disclosure Policy. I confirm that I have authorization
              to test the target systems.
            </Text>
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.declineButton]}
              onPress={onDecline}
            >
              <Text style={styles.declineText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.acceptButton]}
              onPress={onAccept}
            >
              <Text style={styles.acceptText}>I Accept & Understand</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  container: {
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 700,
    width: '100%',
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: 20,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  content: {
    padding: spacing.lg,
    maxHeight: 400,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    color: colors.primary,
  },
  warningText: {
    ...typography.body,
    color: colors.warning,
    fontWeight: 'bold',
    marginBottom: spacing.md,
    fontSize: 14,
  },
  bodyText: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.md,
    fontSize: 13,
  },
  listItem: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.sm,
    paddingLeft: spacing.sm,
    fontSize: 13,
  },
  consentText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
    marginTop: spacing.lg,
    lineHeight: 20,
    fontSize: 14,
    padding: spacing.md,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: borderRadius.sm,
  },
  actions: {
    flexDirection: 'row',
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  declineButton: {
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    borderWidth: 1,
    borderColor: colors.error,
  },
  acceptButton: {
    backgroundColor: colors.primary,
  },
  declineText: {
    color: colors.error,
    fontWeight: 'bold',
    fontSize: 16,
  },
  acceptText: {
    color: colors.background,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
