import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import { AlertTriangle } from 'lucide-react-native';

interface DisclaimerModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export default function DisclaimerModal({
  visible,
  onAccept,
  onDecline,
}: DisclaimerModalProps) {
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
            <Text style={styles.title}>LEGAL & ETHICS NOTICE</Text>
          </View>

          <ScrollView style={styles.content}>
            <Text style={styles.warningText}>
              ⚠️ IMPORTANT: This tool is for authorized security testing only.
            </Text>

            <Text style={styles.bodyText}>
              By using this application, you agree to the following terms:
            </Text>

            <Text style={styles.listItem}>
              • You will ONLY scan systems you own or have explicit written
              permission to test
            </Text>

            <Text style={styles.listItem}>
              • Unauthorized port scanning and web fuzzing may be illegal in
              your jurisdiction
            </Text>

            <Text style={styles.listItem}>
              • You are solely responsible for ensuring compliance with all
              applicable laws
            </Text>

            <Text style={styles.listItem}>
              • The developers of this tool assume no liability for misuse
            </Text>

            <Text style={styles.listItem}>
              • All activities are logged including your IP address and
              timestamps
            </Text>

            <Text style={styles.listItem}>
              • Excessive or abusive scanning may result in service termination
            </Text>

            <Text style={styles.bodyText}>
              Unauthorized access to computer systems is illegal under laws such
              as the Computer Fraud and Abuse Act (CFAA) in the United States
              and similar legislation worldwide.
            </Text>

            <Text style={styles.consentText}>
              Do you acknowledge that you have authorization to test the target
              systems and agree to use this tool responsibly?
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
    maxWidth: 600,
    width: '100%',
    maxHeight: '80%',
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
  content: {
    padding: spacing.lg,
  },
  warningText: {
    ...typography.body,
    color: colors.warning,
    fontWeight: 'bold',
    marginBottom: spacing.md,
    fontSize: 16,
  },
  bodyText: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  listItem: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.sm,
    paddingLeft: spacing.sm,
  },
  consentText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
    marginTop: spacing.md,
    lineHeight: 20,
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
