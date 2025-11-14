import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import { Loader2, CheckCircle2, XCircle, Terminal } from 'lucide-react-native';

interface ScanningModalProps {
  visible: boolean;
  title: string;
  target: string;
  progress: number;
  status: 'scanning' | 'completed' | 'error';
  resultsCount?: number;
  errorMessage?: string;
  onClose: () => void;
  onViewResults?: () => void;
  logs?: string[];
}

export default function ScanningModal({
  visible,
  title,
  target,
  progress,
  status,
  resultsCount = 0,
  errorMessage,
  onClose,
  onViewResults,
  logs = [],
}: ScanningModalProps) {
  const [spinValue] = useState(new Animated.Value(0));

  useEffect(() => {
    if (status === 'scanning') {
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();
    }
  }, [status]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 color={colors.success} size={48} />;
      case 'error':
        return <XCircle color={colors.error} size={48} />;
      default:
        return (
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Loader2 color={colors.primary} size={48} />
          </Animated.View>
        );
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'completed':
        return 'Scan Completed Successfully!';
      case 'error':
        return 'Scan Failed';
      default:
        return 'Scanning in Progress...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return colors.success;
      case 'error':
        return colors.error;
      default:
        return colors.primary;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={status !== 'scanning' ? onClose : undefined}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            {getStatusIcon()}
            <Text style={[styles.statusText, { color: getStatusColor() }]}>
              {getStatusText()}
            </Text>
          </View>

          <View style={styles.content}>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Type:</Text>
              <Text style={styles.value}>{title}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Target:</Text>
              <Text style={styles.value} numberOfLines={1}>
                {target}
              </Text>
            </View>

            {status === 'scanning' && (
              <>
                <View style={styles.progressSection}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.progressLabel}>Progress</Text>
                    <Text style={styles.progressValue}>{progress}%</Text>
                  </View>
                  <View style={styles.progressBar}>
                    <Animated.View
                      style={[
                        styles.progressFill,
                        {
                          width: `${progress}%`,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.logsSection}>
                  <View style={styles.logsHeader}>
                    <Terminal size={16} color={colors.primary} />
                    <Text style={styles.logsTitle}>Activity Log</Text>
                  </View>
                  <View style={styles.logsContent}>
                    <Text style={styles.logText}>
                      {progress === 0 && '⏳ Initializing scan...'}
                      {progress > 0 && progress < 25 && '🔍 Starting scan...'}
                      {progress >= 25 && progress < 50 && '📡 Probing target...'}
                      {progress >= 50 && progress < 75 &&
                        '🔎 Analyzing responses...'}
                      {progress >= 75 && progress < 100 &&
                        '📊 Gathering results...'}
                    </Text>
                    {logs.map((log, index) => (
                      <Text key={index} style={styles.logText}>
                        • {log}
                      </Text>
                    ))}
                  </View>
                </View>
              </>
            )}

            {status === 'completed' && (
              <View style={styles.resultsSection}>
                <Text style={styles.resultsText}>
                  Found {resultsCount} result{resultsCount !== 1 ? 's' : ''}
                </Text>
                <Text style={styles.resultsSubtext}>
                  Scan completed in a few seconds
                </Text>
              </View>
            )}

            {status === 'error' && errorMessage && (
              <View style={styles.errorSection}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}
          </View>

          <View style={styles.actions}>
            {status === 'scanning' ? (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onClose}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.button, styles.secondaryButton]}
                  onPress={onClose}
                >
                  <Text style={styles.secondaryButtonText}>Close</Text>
                </TouchableOpacity>
                {status === 'completed' && onViewResults && (
                  <TouchableOpacity
                    style={[styles.button, styles.primaryButton]}
                    onPress={onViewResults}
                  >
                    <Text style={styles.primaryButtonText}>View Results</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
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
    borderWidth: 2,
    borderColor: colors.primary,
    width: '100%',
    maxWidth: 500,
  },
  header: {
    alignItems: 'center',
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statusText: {
    ...typography.heading,
    marginTop: spacing.md,
    fontSize: 20,
  },
  content: {
    padding: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  label: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
    minWidth: 70,
  },
  value: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  progressSection: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressLabel: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  progressValue: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 16,
  },
  progressBar: {
    height: 12,
    backgroundColor: colors.background,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  logsSection: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  logsTitle: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  logsContent: {
    maxHeight: 120,
  },
  logText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontFamily: 'monospace',
  },
  resultsSection: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  resultsText: {
    ...typography.heading,
    color: colors.success,
    fontSize: 24,
  },
  resultsSubtext: {
    ...typography.caption,
    marginTop: spacing.sm,
  },
  errorSection: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    padding: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.error,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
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
  cancelButton: {
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    borderWidth: 1,
    borderColor: colors.error,
  },
  cancelButtonText: {
    color: colors.error,
    fontWeight: 'bold',
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 16,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    color: colors.background,
    fontWeight: 'bold',
    fontSize: 16,
  },
});
