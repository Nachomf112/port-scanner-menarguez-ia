import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import GlassCard from '@/components/GlassCard';
import JobStatus from '@/components/JobStatus';
import { supabase } from '@/lib/supabase';
import { FileDown, Trash2, RefreshCw } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { generateHTMLReport } from '@/lib/reportGenerator';

const fileSystemCacheDirectory = (FileSystem as any).cacheDirectory as string;

interface Job {
  id: string;
  job_type: 'port_scan' | 'web_fuzz' | 'vuln_scan';
  target: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  created_at: string;
  completed_at?: string;
}

export default function HistoryTab() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      if (data) {
        setJobs(data);
      }
    } catch (error) {
      console.error('Error loading jobs:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadJobs();
  };

  const exportJobResults = async (job: Job) => {
    try {
      console.log('Starting export for job:', job.id);

      let results: any[] = [];
      const table =
        job.job_type === 'port_scan'
          ? 'port_scan_results'
          : job.job_type === 'web_fuzz'
          ? 'web_fuzz_results'
          : 'vulnerability_scan_results';

      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('job_id', job.id);

      console.log('Query results:', { data, error });

      if (error) throw error;

      results = data || [];

      if (results.length === 0) {
        Alert.alert('No Results', 'This job has no results to export');
        return;
      }

      console.log('Generating HTML report with', results.length, 'results');

      const htmlContent = generateHTMLReport(
        {
          id: job.id,
          type: job.job_type,
          target: job.target,
          status: job.status,
          created_at: job.created_at,
          completed_at: job.completed_at,
        },
        results
      );

      const fileName = `Reporte_${job.job_type === 'port_scan' ? 'Puertos' : 'Fuzzing'}_${job.target.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.html`;

      console.log('File name:', fileName);

      if (typeof document !== 'undefined') {
        console.log('Using web download method');
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        Alert.alert(
          'Reporte Descargado',
          'El reporte HTML se ha descargado. Ábrelo en tu navegador para verlo o imprimirlo como PDF.'
        );
      } else {
        console.log('Using mobile file system method');
        const fileUri = `${fileSystemCacheDirectory}${fileName}`;
        await FileSystem.writeAsStringAsync(fileUri, htmlContent);

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/html',
            dialogTitle: 'Exportar Reporte Profesional',
            UTI: 'public.html',
          });
        } else {
          Alert.alert(
            'Reporte Generado',
            `El reporte se guardó en:\n${fileUri}`
          );
        }
      }
    } catch (error: any) {
      console.error('Export error:', error);
      Alert.alert(
        'Error al Exportar',
        error.message || 'No se pudo generar el reporte'
      );
    }
  };

  const deleteJob = async (jobId: string) => {
    Alert.alert(
      'Delete Job',
      'Are you sure you want to delete this job and all its results?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('jobs')
                .delete()
                .eq('id', jobId);

              if (error) throw error;

              setJobs((prev) => prev.filter((job) => job.id !== jobId));
              Alert.alert('Success', 'Job deleted successfully');
            } catch (error: any) {
              Alert.alert(
                'Delete Failed',
                error.message || 'Failed to delete job'
              );
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getJobTypeLabel = (type: string) => {
    return type === 'port_scan' ? 'Port Scan' : 'Web Fuzzer';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>JOB HISTORY</Text>
        </View>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.company}>Menárguez_IA_Solutions</Text>
          <Text style={styles.author}>by Ignacio Menarguez</Text>
          <Text style={styles.title}>JOB HISTORY</Text>
          <Text style={styles.subtitle}>
            View and manage past security scans
          </Text>
        </View>

        {jobs.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={styles.emptyText}>No jobs yet</Text>
            <Text style={styles.emptySubtext}>
              Start a scan to see results here
            </Text>
          </View>
        ) : (
          jobs.map((job) => (
            <GlassCard key={job.id} style={styles.jobCard}>
              <View style={styles.jobHeader}>
                <View style={styles.jobInfo}>
                  <Text style={styles.jobType}>
                    {getJobTypeLabel(job.job_type)}
                  </Text>
                  <Text style={styles.jobTarget}>{job.target}</Text>
                  <Text style={styles.jobDate}>{formatDate(job.created_at)}</Text>
                </View>
                <JobStatus status={job.status} progress={job.progress} />
              </View>

              {job.status === 'completed' && (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => exportJobResults(job)}
                  >
                    <FileDown size={18} color={colors.primary} />
                    <Text style={styles.actionButtonText}>Export</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => deleteJob(job.id)}
                  >
                    <Trash2 size={18} color={colors.error} />
                    <Text style={[styles.actionButtonText, styles.deleteText]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </GlassCard>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    paddingTop: spacing.xl * 2,
  },
  company: {
    ...typography.title,
    fontSize: 18,
    marginBottom: spacing.xs,
  },
  author: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: 28,
  },
  subtitle: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    ...typography.heading,
    color: colors.textSecondary,
  },
  emptySubtext: {
    ...typography.caption,
    marginTop: spacing.sm,
  },
  jobCard: {
    margin: spacing.lg,
    marginTop: 0,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  jobInfo: {
    flex: 1,
  },
  jobType: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  jobTarget: {
    ...typography.body,
    marginBottom: spacing.xs,
  },
  jobDate: {
    ...typography.caption,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deleteButton: {
    borderColor: colors.error,
  },
  actionButtonText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  deleteText: {
    color: colors.error,
  },
});
