import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import GlassCard from '@/components/GlassCard';
import TermsAndPrivacyModal from '@/components/TermsAndPrivacyModal';
import ScanningModal from '@/components/ScanningModal';
import { supabase, supabaseUrl, supabaseAnonKey } from '@/lib/supabase';
import { Play, Square, Check, ExternalLink } from 'lucide-react-native';

interface FuzzResult {
  id: string;
  path: string;
  url: string;
  status_code: number;
  content_length?: number;
  response_time?: number;
}

export default function WebFuzzerTab() {
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const [targetUrl, setTargetUrl] = useState('');
  const [wordlist, setWordlist] = useState('small');
  const [depth, setDepth] = useState('1');
  const [concurrency, setConcurrency] = useState('5');
  const [extensions, setExtensions] = useState('php,html,txt');
  const [statusFilters, setStatusFilters] = useState('200,301,302,403');
  const [authorized, setAuthorized] = useState(false);

  const [isFuzzing, setIsFuzzing] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<FuzzResult[]>([]);
  const [fuzzStatus, setFuzzStatus] = useState<'scanning' | 'completed' | 'error'>('scanning');
  const [fuzzError, setFuzzError] = useState<string>('');
  const [showFuzzModal, setShowFuzzModal] = useState(false);

  useEffect(() => {
    if (!currentJobId) return;

    const subscription = supabase
      .channel('fuzz-progress')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'jobs',
          filter: `id=eq.${currentJobId}`,
        },
        (payload) => {
          const job = payload.new;
          setProgress(job.progress);

          if (job.status === 'completed' || job.status === 'failed') {
            setIsFuzzing(false);
            if (job.status === 'completed') {
              setFuzzStatus('completed');
              loadResults(currentJobId);
            } else {
              setFuzzStatus('error');
              setFuzzError(job.error_message || 'Fuzzing failed');
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [currentJobId]);

  const loadResults = async (jobId: string) => {
    const { data, error } = await supabase
      .from('web_fuzz_results')
      .select('*')
      .eq('job_id', jobId)
      .order('status_code', { ascending: true });

    if (data) {
      setResults(data);
    }
  };

  const startFuzz = async () => {
    if (!disclaimerAccepted) {
      setShowDisclaimer(true);
      return;
    }

    if (!targetUrl.trim()) {
      Alert.alert('Error', 'Please enter a target URL');
      return;
    }

    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      Alert.alert('Error', 'URL must start with http:// or https://');
      return;
    }

    setIsFuzzing(true);
    setResults([]);
    setProgress(0);
    setFuzzStatus('scanning');
    setFuzzError('');
    setShowFuzzModal(true);

    try {
      console.log('Starting fuzzing...');
      console.log('Supabase URL:', supabaseUrl);
      console.log('Target URL:', targetUrl.trim());

      const extensionsArray = extensions
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e);

      const statusFiltersArray = statusFilters
        .split(',')
        .map((s) => parseInt(s.trim()))
        .filter((s) => !isNaN(s));

      const response = await fetch(`${supabaseUrl}/functions/v1/web-fuzzer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({
          targetUrl: targetUrl.trim(),
          wordlist,
          depth: parseInt(depth),
          concurrency: parseInt(concurrency),
          extensions: extensionsArray,
          statusFilters: statusFiltersArray,
          authorized,
        }),
      });

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Fuzzing failed');
      }

      setCurrentJobId(data.jobId);
      console.log('Job ID set:', data.jobId);
    } catch (error: any) {
      console.error('Fuzzing error:', error);
      setFuzzStatus('error');
      setFuzzError(error.message || 'Failed to start fuzzing');
      setIsFuzzing(false);
    }
  };

  const stopFuzz = () => {
    setIsFuzzing(false);
    setCurrentJobId(null);
    setShowFuzzModal(false);
  };

  const handleViewResults = () => {
    setShowFuzzModal(false);
  };

  const getStatusColor = (statusCode: number) => {
    if (statusCode >= 200 && statusCode < 300) return colors.success;
    if (statusCode >= 300 && statusCode < 400) return colors.warning;
    if (statusCode >= 400 && statusCode < 500) return colors.error;
    return colors.textSecondary;
  };

  const getStatusDescription = (statusCode: number): string => {
    if (statusCode >= 200 && statusCode < 300) {
      const descriptions: Record<number, string> = {
        200: 'OK - Solicitud exitosa',
        201: 'Created - Recurso creado',
        202: 'Accepted - Solicitud aceptada',
        204: 'No Content - Sin contenido',
      };
      return descriptions[statusCode] || 'Éxito';
    } else if (statusCode >= 300 && statusCode < 400) {
      const descriptions: Record<number, string> = {
        301: 'Moved Permanently',
        302: 'Found - Redirección temporal',
        304: 'Not Modified',
      };
      return descriptions[statusCode] || 'Redirección';
    } else if (statusCode >= 400 && statusCode < 500) {
      const descriptions: Record<number, string> = {
        400: 'Bad Request',
        401: 'Unauthorized',
        403: 'Forbidden',
        404: 'Not Found',
        405: 'Method Not Allowed',
        429: 'Too Many Requests',
      };
      return descriptions[statusCode] || 'Error del Cliente';
    } else if (statusCode >= 500) {
      const descriptions: Record<number, string> = {
        500: 'Internal Server Error',
        502: 'Bad Gateway',
        503: 'Service Unavailable',
        504: 'Gateway Timeout',
      };
      return descriptions[statusCode] || 'Error del Servidor';
    }
    return 'Código no estándar';
  };

  const openUrl = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'No se puede abrir la URL');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo abrir la URL');
    }
  };

  return (
    <View style={styles.container}>
      <TermsAndPrivacyModal
        visible={showDisclaimer}
        onAccept={() => {
          setDisclaimerAccepted(true);
          setShowDisclaimer(false);
          setTimeout(startFuzz, 100);
        }}
        onDecline={() => {
          setShowDisclaimer(false);
        }}
      />

      <ScanningModal
        visible={showFuzzModal}
        title="Web Fuzzer"
        target={targetUrl}
        progress={progress}
        status={fuzzStatus}
        resultsCount={results.length}
        errorMessage={fuzzError}
        onClose={stopFuzz}
        onViewResults={handleViewResults}
      />

      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.company}>Menárguez_IA_Solutions</Text>
          <Text style={styles.author}>by Ignacio Menarguez</Text>
          <Text style={styles.title}>WEB FUZZER</Text>
          <Text style={styles.subtitle}>
            Directory and file discovery enumeration
          </Text>
        </View>

        <GlassCard style={styles.section}>
          <Text style={styles.sectionTitle}>Target Configuration</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Target URL</Text>
            <TextInput
              style={styles.input}
              value={targetUrl}
              onChangeText={setTargetUrl}
              placeholder="https://example.com"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              editable={!isFuzzing}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Wordlist Size</Text>
            <View style={styles.profileGrid}>
              {['small', 'medium', 'large'].map((w) => (
                <TouchableOpacity
                  key={w}
                  style={[
                    styles.profileButton,
                    wordlist === w && styles.profileButtonActive,
                  ]}
                  onPress={() => setWordlist(w)}
                  disabled={isFuzzing}
                >
                  <Text
                    style={[
                      styles.profileButtonText,
                      wordlist === w && styles.profileButtonTextActive,
                    ]}
                  >
                    {w.charAt(0).toUpperCase() + w.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Depth</Text>
              <TextInput
                style={styles.input}
                value={depth}
                onChangeText={setDepth}
                keyboardType="number-pad"
                editable={!isFuzzing}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Concurrency</Text>
              <TextInput
                style={styles.input}
                value={concurrency}
                onChangeText={setConcurrency}
                keyboardType="number-pad"
                editable={!isFuzzing}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              File Extensions (comma-separated)
            </Text>
            <TextInput
              style={styles.input}
              value={extensions}
              onChangeText={setExtensions}
              placeholder="php,html,txt"
              placeholderTextColor={colors.textSecondary}
              editable={!isFuzzing}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Status Code Filters</Text>
            <TextInput
              style={styles.input}
              value={statusFilters}
              onChangeText={setStatusFilters}
              placeholder="200,301,302,403"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              editable={!isFuzzing}
            />
          </View>

          <View style={styles.checkboxGroup}>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => setAuthorized(!authorized)}
              disabled={isFuzzing}
            >
              <View
                style={[
                  styles.checkboxBox,
                  authorized && styles.checkboxBoxChecked,
                ]}
              >
                {authorized && (
                  <Check size={16} color={colors.background} strokeWidth={3} />
                )}
              </View>
              <Text style={styles.checkboxLabel}>
                I am authorized to fuzz this target
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.scanButton, isFuzzing && styles.scanButtonActive]}
            onPress={isFuzzing ? stopFuzz : startFuzz}
            disabled={isFuzzing && progress === 0}
          >
            {isFuzzing ? (
              <>
                <Square size={20} color={colors.background} />
                <Text style={styles.scanButtonText}>Stop Fuzzing</Text>
              </>
            ) : (
              <>
                <Play size={20} color={colors.background} />
                <Text style={styles.scanButtonText}>Start Fuzzing</Text>
              </>
            )}
          </TouchableOpacity>
        </GlassCard>

        {isFuzzing && (
          <GlassCard style={styles.section}>
            <Text style={styles.sectionTitle}>Fuzzing Progress</Text>
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[styles.progressFill, { width: `${progress}%` }]}
                />
              </View>
              <Text style={styles.progressText}>{progress}%</Text>
            </View>
          </GlassCard>
        )}

        {results.length > 0 && (
          <GlassCard style={styles.section}>
            <Text style={styles.sectionTitle}>
              Results ({results.length} found)
            </Text>
            <View style={styles.resultsTable}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderText, { flex: 2 }]}>Ruta</Text>
                <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>
                  Código HTTP
                </Text>
                <Text style={[styles.tableHeaderText, { flex: 1 }]}>Tamaño</Text>
                <Text style={[styles.tableHeaderText, { flex: 1 }]}>Tiempo</Text>
                <Text style={[styles.tableHeaderText, { flex: 0.8 }]}>URL</Text>
              </View>
              {results.map((result) => (
                <View key={result.id} style={styles.tableRow}>
                  <View style={{ flex: 2 }}>
                    <Text style={styles.tableCell}>/{result.path}</Text>
                  </View>
                  <View style={{ flex: 1.5 }}>
                    <Text
                      style={[
                        styles.tableCell,
                        { color: getStatusColor(result.status_code), fontWeight: 'bold' },
                      ]}
                    >
                      {result.status_code}
                    </Text>
                    <Text style={styles.statusDescription}>
                      {getStatusDescription(result.status_code)}
                    </Text>
                  </View>
                  <Text style={[styles.tableCell, { flex: 1 }]}>
                    {result.content_length
                      ? `${(result.content_length / 1024).toFixed(2)} KB`
                      : '-'}
                  </Text>
                  <Text style={[styles.tableCell, { flex: 1 }]}>
                    {result.response_time ? `${result.response_time} ms` : '-'}
                  </Text>
                  <View style={{ flex: 0.8, alignItems: 'center', justifyContent: 'center' }}>
                    <TouchableOpacity onPress={() => openUrl(result.url)}>
                      <ExternalLink size={16} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </GlassCard>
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
  section: {
    margin: spacing.lg,
    marginTop: 0,
  },
  sectionTitle: {
    ...typography.heading,
    marginBottom: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.body,
    marginBottom: spacing.sm,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    ...typography.body,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  profileGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  profileButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  profileButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  profileButtonText: {
    ...typography.body,
    color: colors.text,
  },
  profileButtonTextActive: {
    color: colors.background,
    fontWeight: 'bold',
  },
  checkboxGroup: {
    marginBottom: spacing.md,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxBoxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxLabel: {
    ...typography.body,
  },
  scanButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  scanButtonActive: {
    backgroundColor: colors.error,
  },
  scanButtonText: {
    color: colors.background,
    fontWeight: 'bold',
    fontSize: 16,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  progressText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
    minWidth: 45,
  },
  resultsTable: {
    marginTop: spacing.sm,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableHeaderText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableCell: {
    ...typography.body,
    fontSize: 12,
  },
  statusDescription: {
    ...typography.caption,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    fontStyle: 'italic',
  },
});
