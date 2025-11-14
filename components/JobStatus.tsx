import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors, spacing, typography } from '@/constants/theme';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
} from 'lucide-react-native';

interface JobStatusProps {
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress?: number;
}

export default function JobStatus({ status, progress = 0 }: JobStatusProps) {
  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 color={colors.success} size={20} />;
      case 'failed':
        return <XCircle color={colors.error} size={20} />;
      case 'running':
        return <ActivityIndicator color={colors.primary} size={20} />;
      case 'cancelled':
        return <XCircle color={colors.textSecondary} size={20} />;
      default:
        return <Clock color={colors.textSecondary} size={20} />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'running':
        return `Running (${progress}%)`;
      case 'cancelled':
        return 'Cancelled';
      default:
        return 'Pending';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return colors.success;
      case 'failed':
        return colors.error;
      case 'running':
        return colors.primary;
      default:
        return colors.textSecondary;
    }
  };

  return (
    <View style={styles.container}>
      {getStatusIcon()}
      <Text style={[styles.text, { color: getStatusColor() }]}>
        {getStatusText()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  text: {
    ...typography.body,
    fontWeight: '600',
  },
});
