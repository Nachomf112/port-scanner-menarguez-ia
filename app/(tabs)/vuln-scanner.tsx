import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import GlassCard from '@/components/GlassCard';
import TermsAndPrivacyModal from '@/components/TermsAndPrivacyModal';
import ScanningModal from '@/components/ScanningModal';
import { supabase, supabaseUrl, supabaseAnonKey } from '@/lib/supabase';
import { Play, Shield, Check, X, AlertTriangle, Info } from 'lucide-react-native';

interface VulnerabilityResult {
  id: string;
  vulnerability_type: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  cvss_score?: number;
  cve_id?: string;
  affected_url?: string;
  evidence?: string;
  remediation?: string;
  owasp_category?: string;
}

export default function VulnScannerTab() {
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const [target, setTarget] = useState('');
  const [checksSecurityHeaders, setChecksSecurityHeaders] = useState(true);
  const [checksSslTls, setChecksSslTls] = useState(true);
  const [checksInfoDisclosure, setChecksInfoDisclosure] = useState(true);
  const [checksInjection, setChecksInjection] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<VulnerabilityResult[]>([]);
  const [scanStatus, setScanStatus] = useState<'scanning' | 'completed' | 'error'>('scanning');
  const [scanError, setScanError] = useState<string>('');
  const [showScanModal, setShowScanModal] = useState(false);

  const [stats, setStats] = useState({
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  });

  useEffect(() => {
    if (!currentJobId) return;

    let pollingInterval: ReturnType<typeof setInterval>;

    const subscription = supabase
      .channel('vuln-scan-progress')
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
          .maybeSingle();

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
    try {
      const { data, error } = await supabase
        .from('vulnerability_scan_results')
        .select('*')
        .eq('job_id', jobId)
        .order('severity', { ascending: true });

      if (error) throw error;

      setResults(data || []);

      const newStats = {
        critical: data?.filter((v) => v.severity === 'critical').length || 0,
        high: data?.filter((v) => v.severity === 'high').length || 0,
        medium: data?.filter((v) => v.severity === 'medium').length || 0,
        low: data?.filter((v) => v.severity === 'low').length || 0,
        info: data?.filter((v) => v.severity === 'info').length || 0,
      };

      setStats(newStats);
    } catch (error) {
      console.error('Error loading results:', error);
    }
  };

  const startScan = async () => {
    if (!target.trim()) {
      setScanError('Please enter a target URL or hostname');
      return;
    }

    if (!authorized) {
      setShowDisclaimer(true);
      return;
    }

    try {
      setIsScanning(true);
      setScanStatus('scanning');
      setProgress(0);
      setResults([]);
      setStats({ critical: 0, high: 0, medium: 0, low: 0, info: 0 });
      setShowScanModal(true);

      const { data: job, error: jobError } = await supabase
        .from('jobs')
        .insert({
          job_type: 'vuln_scan',
          target: target.trim(),
          status: 'pending',
          config: {
            checks: {
              securityHeaders: checksSecurityHeaders,
              sslTls: checksSslTls,
              infoDisclosure: checksInfoDisclosure,
              injection: checksInjection,
            },
            authorized,
          },
        })
        .select()
        .single();

      if (jobError) throw jobError;

      setCurrentJobId(job.id);

      const apiUrl = `${supabaseUrl}/functions/v1/vuln-scanner`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jobId: job.id,
          config: {
            target: target.trim(),
            checks: {
              securityHeaders: checksSecurityHeaders,
              sslTls: checksSslTls,
              infoDisclosure: checksInfoDisclosure,
              injection: checksInjection,
            },
            authorized,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Scan completed:', result);
    } catch (error) {
      console.error('Scan error:', error);
      setScanStatus('error');
      setScanError(error instanceof Error ? error.message : 'Unknown error');
      setIsScanning(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '#ff0000';
      case 'high':
        return '#ff6b00';
      case 'medium':
        return '#ffa500';
      case 'low':
        return '#ffeb3b';
      case 'info':
        return '#2196f3';
      default:
        return colors.textSecondary;
    }
  };

  const getSeverityIcon = (severity: string) => {
    const color = getSeverityColor(severity);
    const size = 20;

    switch (severity) {
      case 'critical':
      case 'high':
        return <X color={color} size={size} />;
      case 'medium':
        return <AlertTriangle color={color} size={size} />;
      case 'low':
      case 'info':
        return <Info color={color} size={size} />;
      default:
        return null;
    }
  };

  const getSeverityDescription = (severity: string): string => {
    switch (severity) {
      case 'critical':
        return 'Riesgo Crítico - Requiere acción inmediata. Puede ser explotado fácilmente y causar daño severo.';
      case 'high':
        return 'Riesgo Alto - Debe ser resuelto pronto. Vulnerabilidad seria que puede comprometer la seguridad.';
      case 'medium':
        return 'Riesgo Medio - Se recomienda resolver. Puede ser explotado bajo ciertas condiciones.';
      case 'low':
        return 'Riesgo Bajo - Considerar resolver. Impacto limitado pero mejora la seguridad general.';
      case 'info':
        return 'Informativo - No es una vulnerabilidad crítica. Información útil para mejorar la configuración.';
      default:
        return '';
    }
  };

  const handleDisclaimerAccept = () => {
    setDisclaimerAccepted(true);
    setShowDisclaimer(false);
    setAuthorized(true);
    setTimeout(() => startScan(), 100);
  };

  const closeScanModal = () => {
    setShowScanModal(false);
    setCurrentJobId(null);
    setProgress(0);
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Shield color={colors.accent} size={32} />
          <Text style={styles.title}>VULNERABILITY SCANNER</Text>
          <Text style={styles.subtitle}>Comprehensive Security Assessment</Text>
        </View>

        <GlassCard>
          <Text style={styles.sectionTitle}>Target Configuration</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Target URL or Hostname</Text>
            <TextInput
              style={styles.input}
              value={target}
              onChangeText={setTarget}
              placeholder="example.com or https://example.com"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={styles.sectionTitle}>Security Checks</Text>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setChecksSecurityHeaders(!checksSecurityHeaders)}
          >
            <View style={[styles.checkbox, checksSecurityHeaders && styles.checkboxChecked]}>
              {checksSecurityHeaders && <Check color={colors.background} size={16} />}
            </View>
            <View style={styles.checkboxLabel}>
              <Text style={styles.checkboxText}>Security Headers</Text>
              <Text style={styles.checkboxSubtext}>CSP, HSTS, X-Frame-Options, etc.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setChecksSslTls(!checksSslTls)}
          >
            <View style={[styles.checkbox, checksSslTls && styles.checkboxChecked]}>
              {checksSslTls && <Check color={colors.background} size={16} />}
            </View>
            <View style={styles.checkboxLabel}>
              <Text style={styles.checkboxText}>SSL/TLS Configuration</Text>
              <Text style={styles.checkboxSubtext}>Certificate validity, HTTPS enforcement</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setChecksInfoDisclosure(!checksInfoDisclosure)}
          >
            <View style={[styles.checkbox, checksInfoDisclosure && styles.checkboxChecked]}>
              {checksInfoDisclosure && <Check color={colors.background} size={16} />}
            </View>
            <View style={styles.checkboxLabel}>
              <Text style={styles.checkboxText}>Information Disclosure</Text>
              <Text style={styles.checkboxSubtext}>.git, .env, backups, directory listing</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setChecksInjection(!checksInjection)}
          >
            <View style={[styles.checkbox, checksInjection && styles.checkboxChecked]}>
              {checksInjection && <Check color={colors.background} size={16} />}
            </View>
            <View style={styles.checkboxLabel}>
              <Text style={styles.checkboxText}>Basic Injection Tests</Text>
              <Text style={styles.checkboxSubtext}>SQL errors, XSS patterns, unsafe JS</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.authSection}>
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setAuthorized(!authorized)}
            >
              <View style={[styles.checkbox, authorized && styles.checkboxChecked]}>
                {authorized && <Check color={colors.background} size={16} />}
              </View>
              <View style={styles.checkboxLabel}>
                <Text style={styles.checkboxText}>I have authorization</Text>
                <Text style={styles.warningText}>
                  Only scan systems you own or have explicit permission to test
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.scanButton, isScanning && styles.scanButtonDisabled]}
            onPress={startScan}
            disabled={isScanning}
          >
            <Play color={colors.background} size={20} />
            <Text style={styles.scanButtonText}>
              {isScanning ? 'Scanning...' : 'Start Vulnerability Scan'}
            </Text>
          </TouchableOpacity>
        </GlassCard>

        {results.length > 0 && (
          <GlassCard>
            <Text style={styles.sectionTitle}>Scan Results</Text>

            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#ff0000' }]}>{stats.critical}</Text>
                <Text style={styles.statLabel}>CRÍTICAS</Text>
                <Text style={styles.statDescription}>Acción inmediata</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#ff6b00' }]}>{stats.high}</Text>
                <Text style={styles.statLabel}>ALTAS</Text>
                <Text style={styles.statDescription}>Resolver pronto</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#ffa500' }]}>{stats.medium}</Text>
                <Text style={styles.statLabel}>MEDIAS</Text>
                <Text style={styles.statDescription}>Recomendado</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#ffeb3b' }]}>{stats.low}</Text>
                <Text style={styles.statLabel}>BAJAS</Text>
                <Text style={styles.statDescription}>Considerar</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#2196f3' }]}>{stats.info}</Text>
                <Text style={styles.statLabel}>INFO</Text>
                <Text style={styles.statDescription}>Informativo</Text>
              </View>
            </View>

            <View style={styles.vulnerabilitiesList}>
              {results.map((vuln) => (
                <View key={vuln.id} style={styles.vulnerabilityCard}>
                  <View style={styles.vulnHeader}>
                    {getSeverityIcon(vuln.severity)}
                    <View style={styles.vulnHeaderText}>
                      <Text style={styles.vulnTitle}>{vuln.title}</Text>
                      <View style={styles.vulnMeta}>
                        <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(vuln.severity) + '20', borderColor: getSeverityColor(vuln.severity) }]}>
                          <Text style={[styles.severityBadgeText, { color: getSeverityColor(vuln.severity) }]}>
                            {vuln.severity.toUpperCase()}
                          </Text>
                        </View>
                        {vuln.cvss_score && (
                          <View style={styles.cvssBadge}>
                            <Text style={styles.cvssBadgeText}>CVSS: {vuln.cvss_score}</Text>
                          </View>
                        )}
                        {vuln.owasp_category && (
                          <Text style={styles.vulnOwasp}>{vuln.owasp_category}</Text>
                        )}
                      </View>
                    </View>
                  </View>

                  <View style={styles.severityInfoBox}>
                    <Text style={styles.severityInfoText}>
                      {getSeverityDescription(vuln.severity)}
                    </Text>
                  </View>

                  <Text style={styles.vulnDescription}>{vuln.description}</Text>

                  {vuln.evidence && (
                    <View style={styles.vulnSection}>
                      <Text style={styles.vulnSectionTitle}>Evidence:</Text>
                      <Text style={styles.vulnEvidence}>{vuln.evidence}</Text>
                    </View>
                  )}

                  {vuln.affected_url && (
                    <View style={styles.vulnSection}>
                      <Text style={styles.vulnSectionTitle}>Affected URL:</Text>
                      <Text style={styles.vulnUrl}>{vuln.affected_url}</Text>
                    </View>
                  )}

                  {vuln.remediation && (
                    <View style={styles.vulnSection}>
                      <Text style={styles.vulnSectionTitle}>Remediation:</Text>
                      <Text style={styles.vulnRemediation}>{vuln.remediation}</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </GlassCard>
        )}
      </ScrollView>

      <TermsAndPrivacyModal
        visible={showDisclaimer}
        onAccept={handleDisclaimerAccept}
        onDecline={() => setShowDisclaimer(false)}
      />

      <ScanningModal
        visible={showScanModal}
        title="Vulnerability Scan"
        target={target}
        progress={progress}
        status={scanStatus}
        resultsCount={results.length}
        errorMessage={scanError}
        onClose={closeScanModal}
      />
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
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingTop: spacing.md,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.md,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
    letterSpacing: 1,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: typography.sizes.md,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    paddingVertical: spacing.xs,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkboxLabel: {
    flex: 1,
  },
  checkboxText: {
    fontSize: typography.sizes.md,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  checkboxSubtext: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  authSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  warningText: {
    fontSize: typography.sizes.sm,
    color: colors.error,
    fontStyle: 'italic',
  },
  scanButton: {
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  scanButtonDisabled: {
    opacity: 0.5,
  },
  scanButtonText: {
    color: colors.background,
    fontSize: typography.sizes.md,
    fontWeight: '600',
    letterSpacing: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: typography.sizes.xxl,
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  statDescription: {
    fontSize: 10,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  vulnerabilitiesList: {
    gap: spacing.md,
  },
  vulnerabilityCard: {
    backgroundColor: colors.surfaceLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
  },
  vulnHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  vulnHeaderText: {
    flex: 1,
  },
  vulnTitle: {
    fontSize: typography.sizes.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  vulnMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  severityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    borderWidth: 1.5,
  },
  severityBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 1,
  },
  cvssBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  cvssBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
    color: colors.text,
  },
  vulnSeverity: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
    letterSpacing: 1,
  },
  vulnCvss: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  vulnOwasp: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  severityInfoBox: {
    backgroundColor: 'rgba(0, 255, 65, 0.05)',
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginVertical: spacing.sm,
  },
  severityInfoText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  vulnDescription: {
    fontSize: typography.sizes.sm,
    color: colors.text,
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  vulnSection: {
    marginTop: spacing.sm,
  },
  vulnSectionTitle: {
    fontSize: typography.sizes.xs,
    color: colors.accent,
    fontWeight: '600',
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  vulnEvidence: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontFamily: 'monospace',
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  vulnUrl: {
    fontSize: typography.sizes.sm,
    color: colors.accent,
    fontFamily: 'monospace',
  },
  vulnRemediation: {
    fontSize: typography.sizes.sm,
    color: colors.text,
    lineHeight: 20,
  },
});
