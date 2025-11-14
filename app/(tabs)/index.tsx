import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import GlassCard from '@/components/GlassCard';
import JobStatus from '@/components/JobStatus';
import TermsAndPrivacyModal from '@/components/TermsAndPrivacyModal';
import ScanningModal from '@/components/ScanningModal';
import { supabase, supabaseUrl, supabaseAnonKey } from '@/lib/supabase';
import { Play, Square, Check, Globe } from 'lucide-react-native';
import { useLanguage } from '@/contexts/LanguageContext';

interface ScanResult {
  id: string;
  host: string;
  port: number;
  protocol: string;
  state: string;
  service?: string;
  version?: string;
}

export default function PortScannerTab() {
  const { language, setLanguage, t } = useLanguage();
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const [target, setTarget] = useState('');
  const [profile, setProfile] = useState('quick');
  const [customPorts, setCustomPorts] = useState('');
  const [timing, setTiming] = useState('T3');
  const [respectRobots, setRespectRobots] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [scanStatus, setScanStatus] = useState<'scanning' | 'completed' | 'error'>('scanning');
  const [scanError, setScanError] = useState<string>('');
  const [showScanModal, setShowScanModal] = useState(false);

  useEffect(() => {
    if (!currentJobId) return;

    let pollingInterval: ReturnType<typeof setInterval>;

    const subscription = supabase
      .channel('scan-progress')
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
          console.log('Realtime update:', job.progress, '%');
          setProgress(job.progress || 0);

          if (job.status === 'completed' || job.status === 'failed') {
            setIsScanning(false);
            if (job.status === 'completed') {
              setScanStatus('completed');
              loadResults(currentJobId);
            } else {
              setScanStatus('error');
              setScanError(job.error_message || 'Scan failed');
            }
          }
        }
      )
      .subscribe();

    const pollProgress = async () => {
      try {
        const { data: job } = await supabase
          .from('jobs')
          .select('progress, status, error_message')
          .eq('id', currentJobId)
          .single();

        if (job) {
          console.log('Polling update:', job.progress, '%');
          setProgress(job.progress || 0);

          if (job.status === 'completed' || job.status === 'failed') {
            clearInterval(pollingInterval);
            setIsScanning(false);
            if (job.status === 'completed') {
              setScanStatus('completed');
              loadResults(currentJobId);
            } else {
              setScanStatus('error');
              setScanError(job.error_message || 'Scan failed');
            }
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    };

    pollingInterval = setInterval(pollProgress, 2000);

    pollProgress();

    return () => {
      subscription.unsubscribe();
      clearInterval(pollingInterval);
    };
  }, [currentJobId]);

  const loadResults = async (jobId: string) => {
    const { data, error } = await supabase
      .from('port_scan_results')
      .select('*')
      .eq('job_id', jobId)
      .order('port', { ascending: true });

    if (data) {
      setResults(data);
    }
  };

  const startScan = async () => {
    if (!disclaimerAccepted) {
      setShowDisclaimer(true);
      return;
    }

    if (!target.trim()) {
      Alert.alert('Error', 'Please enter a target IP or hostname');
      return;
    }

    const isPrivateIP = /^(10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|192\.168\.|127\.)/.test(target.trim());
    if (isPrivateIP && !authorized) {
      Alert.alert(
        'Authorization Required',
        'You are trying to scan a private IP address. Please check the "I am authorized" checkbox below to proceed.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsScanning(true);
    setResults([]);
    setProgress(0);
    setScanStatus('scanning');
    setScanError('');
    setShowScanModal(true);

    try {
      console.log('Starting scan...');
      console.log('Supabase URL:', supabaseUrl);
      console.log('Target:', target.trim());
      console.log('Authorized checkbox value:', authorized);
      console.log('Full request body:', {
        target: target.trim(),
        profile,
        customPorts: customPorts.trim(),
        timing,
        respectRobots,
        authorized,
      });

      const response = await fetch(
        `${supabaseUrl}/functions/v1/port-scanner`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify({
            target: target.trim(),
            profile,
            customPorts: customPorts.trim(),
            timing,
            respectRobots,
            authorized,
          }),
        }
      );

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Scan failed');
      }

      setCurrentJobId(data.jobId);
      console.log('Job ID set:', data.jobId);
    } catch (error: any) {
      console.error('Scan error:', error);
      setScanStatus('error');
      setScanError(error.message || 'Failed to start scan');
      setIsScanning(false);
    }
  };

  const stopScan = () => {
    setIsScanning(false);
    setCurrentJobId(null);
    setShowScanModal(false);
  };

  const handleViewResults = () => {
    setShowScanModal(false);
  };

  return (
    <View style={styles.container}>
      <TermsAndPrivacyModal
        visible={showDisclaimer}
        onAccept={() => {
          setDisclaimerAccepted(true);
          setShowDisclaimer(false);
          setTimeout(startScan, 100);
        }}
        onDecline={() => {
          setShowDisclaimer(false);
        }}
      />

      <ScanningModal
        visible={showScanModal}
        title="Port Scanner"
        target={target}
        progress={progress}
        status={scanStatus}
        resultsCount={results.length}
        errorMessage={scanError}
        onClose={stopScan}
        onViewResults={handleViewResults}
      />

      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.company}>{t.common.company}</Text>
              <Text style={styles.author}>{t.common.author}</Text>
            </View>
            <TouchableOpacity
              style={styles.languageButton}
              onPress={() => setShowLanguageSelector(!showLanguageSelector)}
            >
              <Globe size={20} color={colors.primary} />
              <Text style={styles.languageButtonText}>
                {language === 'en' ? 'EN' : 'ES'}
              </Text>
            </TouchableOpacity>
          </View>
          {showLanguageSelector && (
            <View style={styles.languageSelector}>
              <TouchableOpacity
                style={[
                  styles.languageOption,
                  language === 'en' && styles.languageOptionActive,
                ]}
                onPress={() => {
                  setLanguage('en');
                  setShowLanguageSelector(false);
                }}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    language === 'en' && styles.languageOptionTextActive,
                  ]}
                >
                  {t.common.english}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.languageOption,
                  language === 'es' && styles.languageOptionActive,
                ]}
                onPress={() => {
                  setLanguage('es');
                  setShowLanguageSelector(false);
                }}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    language === 'es' && styles.languageOptionTextActive,
                  ]}
                >
                  {t.common.spanish}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.title}>{t.portScanner.title}</Text>
          <Text style={styles.subtitle}>
            {t.portScanner.subtitle}
          </Text>
        </View>

        <GlassCard style={styles.section}>
          <Text style={styles.sectionTitle}>Target Configuration</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Target IP/Hostname</Text>
            <TextInput
              style={styles.input}
              value={target}
              onChangeText={setTarget}
              placeholder="e.g., 192.168.1.1 or example.com"
              placeholderTextColor={colors.textSecondary}
              editable={!isScanning}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Scan Profile</Text>
            <View style={styles.profileGrid}>
              {['quick', 'top1000', 'full'].map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.profileButton,
                    profile === p && styles.profileButtonActive,
                  ]}
                  onPress={() => setProfile(p)}
                  disabled={isScanning}
                >
                  <Text
                    style={[
                      styles.profileButtonText,
                      profile === p && styles.profileButtonTextActive,
                    ]}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Custom Ports (optional, comma-separated)
            </Text>
            <TextInput
              style={styles.input}
              value={customPorts}
              onChangeText={setCustomPorts}
              placeholder="e.g., 80,443,8080"
              placeholderTextColor={colors.textSecondary}
              editable={!isScanning}
            />
          </View>

          <View style={styles.checkboxGroup}>
            <View
              style={[
                styles.authorizationCard,
                authorized && styles.authorizationCardActive,
              ]}
            >
              <TouchableOpacity
                style={styles.checkbox}
                onPress={() => setAuthorized(!authorized)}
                disabled={isScanning}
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
                <View style={styles.checkboxTextContainer}>
                  <Text style={styles.checkboxLabel}>
                    I am authorized to scan this target
                  </Text>
                  {authorized && (
                    <Text style={styles.checkboxStatus}>✓ Authorized</Text>
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.scanButton, isScanning && styles.scanButtonActive]}
            onPress={isScanning ? stopScan : startScan}
            disabled={isScanning && progress === 0}
          >
            {isScanning ? (
              <>
                <Square size={20} color={colors.background} />
                <Text style={styles.scanButtonText}>Stop Scan</Text>
              </>
            ) : (
              <>
                <Play size={20} color={colors.background} />
                <Text style={styles.scanButtonText}>Start Scan</Text>
              </>
            )}
          </TouchableOpacity>
        </GlassCard>

        {isScanning && (
          <GlassCard style={styles.section}>
            <Text style={styles.sectionTitle}>Scan Progress</Text>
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
              Results ({results.length} open ports)
            </Text>
            <View style={styles.resultsTable}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderText, { flex: 1 }]}>Port</Text>
                <Text style={[styles.tableHeaderText, { flex: 1 }]}>
                  Protocol
                </Text>
                <Text style={[styles.tableHeaderText, { flex: 1 }]}>
                  State
                </Text>
                <Text style={[styles.tableHeaderText, { flex: 2 }]}>
                  Service
                </Text>
              </View>
              {results.map((result) => (
                <View key={result.id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 1 }]}>
                    {result.port}
                  </Text>
                  <Text style={[styles.tableCell, { flex: 1 }]}>
                    {result.protocol}
                  </Text>
                  <Text
                    style={[
                      styles.tableCell,
                      { flex: 1, color: colors.success },
                    ]}
                  >
                    {result.state}
                  </Text>
                  <Text style={[styles.tableCell, { flex: 2 }]}>
                    {result.service || '-'}
                  </Text>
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: 'rgba(0, 255, 65, 0.1)',
  },
  languageButtonText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  languageSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingTop: spacing.sm,
  },
  languageOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  languageOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  languageOptionText: {
    ...typography.body,
    color: colors.text,
    fontSize: 14,
  },
  languageOptionTextActive: {
    color: colors.background,
    fontWeight: 'bold',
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
  authorizationCard: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  authorizationCardActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(0, 255, 65, 0.1)',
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
  checkboxTextContainer: {
    flex: 1,
  },
  checkboxLabel: {
    ...typography.body,
  },
  checkboxStatus: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: 'bold',
    marginTop: spacing.xs,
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
});
