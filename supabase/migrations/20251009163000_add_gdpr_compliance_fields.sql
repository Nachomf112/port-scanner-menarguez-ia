/*
  # GDPR Compliance Enhancement

  ## Overview
  Adds GDPR-compliant fields for IP anonymization and data retention.
  Implements proper data protection by design and by default (GDPR Art. 25).

  ## Changes

  ### 1. Jobs Table Updates
  - Add `requester_ip_hash` (text) - Hashed IP for statistical analysis
  - Modify `requester_ip` to store anonymized IP only (last octet removed)
  - Add `retention_until` (timestamptz) - Automatic deletion date (30 days)
  - Add index on `retention_until` for cleanup jobs

  ### 2. Audit Log Table
  - Create `audit_logs` table for security monitoring
  - Stores anonymized access logs
  - Automatic 90-day retention

  ## Security & Privacy

  ### Data Minimization (GDPR Art. 5(1)(c))
  - IPs are anonymized before storage
  - Only essential data is collected
  - Automatic deletion after retention period

  ### Purpose Limitation (GDPR Art. 5(1)(b))
  - Data used only for: security monitoring, abuse prevention, service reliability
  - Legal basis: Legitimate interest (GDPR Art. 6(1)(f))

  ### Storage Limitation (GDPR Art. 5(1)(e))
  - Scan history: 30 days
  - Audit logs: 90 days
  - Error logs: 7 days

  ## Notes
  - Full IPs are NEVER stored in the database
  - IP truncation happens in Edge Functions before insert
  - Hash uses daily rotating salt for additional privacy
*/

-- Add GDPR compliance fields to jobs table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'jobs' AND column_name = 'requester_ip_hash'
  ) THEN
    ALTER TABLE jobs ADD COLUMN requester_ip_hash text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'jobs' AND column_name = 'retention_until'
  ) THEN
    ALTER TABLE jobs ADD COLUMN retention_until timestamptz DEFAULT (now() + interval '30 days');
  END IF;
END $$;

-- Update existing rows to set retention_until
UPDATE jobs
SET retention_until = created_at + interval '30 days'
WHERE retention_until IS NULL;

-- Create index for efficient cleanup
CREATE INDEX IF NOT EXISTS idx_jobs_retention_until ON jobs(retention_until);

-- Comment on requester_ip to clarify it stores anonymized data
COMMENT ON COLUMN jobs.requester_ip IS 'Anonymized IP address (last octet removed for IPv4, last 80 bits for IPv6). Full IPs are never stored per GDPR.';
COMMENT ON COLUMN jobs.requester_ip_hash IS 'Daily-salted hash of IP for statistical analysis without storing actual IP.';
COMMENT ON COLUMN jobs.retention_until IS 'Automatic deletion date (30 days from creation). Part of GDPR storage limitation.';

-- Create audit_logs table for security monitoring
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN ('scan_initiated', 'scan_completed', 'scan_failed', 'rate_limit_exceeded', 'blocked_target', 'error')),
  anonymized_ip text NOT NULL,
  ip_hash text NOT NULL,
  target_host text,
  job_type text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  retention_until timestamptz DEFAULT (now() + interval '90 days')
);

-- Create indexes for audit_logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_retention_until ON audit_logs(retention_until);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ip_hash ON audit_logs(ip_hash);

-- Enable RLS on audit_logs
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Only service_role can read/write audit logs (internal use only)
CREATE POLICY "Service role can manage audit logs"
  ON audit_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Function to automatically delete expired records
CREATE OR REPLACE FUNCTION cleanup_expired_records()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete expired jobs and cascade to results
  DELETE FROM jobs
  WHERE retention_until < now();

  -- Delete expired audit logs
  DELETE FROM audit_logs
  WHERE retention_until < now();
END;
$$;

-- Comment on function
COMMENT ON FUNCTION cleanup_expired_records IS 'GDPR compliance: Automatically deletes records past their retention period. Should be called daily via cron.';

-- Create a trigger function to log scan events to audit_logs
CREATE OR REPLACE FUNCTION log_scan_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Log when a job is completed or failed
  IF (TG_OP = 'UPDATE' AND OLD.status != NEW.status) THEN
    IF NEW.status = 'completed' THEN
      INSERT INTO audit_logs (event_type, anonymized_ip, ip_hash, target_host, job_type, metadata)
      VALUES (
        'scan_completed',
        NEW.requester_ip,
        NEW.requester_ip_hash,
        NEW.target,
        NEW.job_type,
        jsonb_build_object('job_id', NEW.id, 'duration_seconds', EXTRACT(EPOCH FROM (NEW.completed_at - NEW.started_at)))
      );
    ELSIF NEW.status = 'failed' THEN
      INSERT INTO audit_logs (event_type, anonymized_ip, ip_hash, target_host, job_type, metadata)
      VALUES (
        'scan_failed',
        NEW.requester_ip,
        NEW.requester_ip_hash,
        NEW.target,
        NEW.job_type,
        jsonb_build_object('job_id', NEW.id, 'error', NEW.error_message)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for audit logging
DROP TRIGGER IF EXISTS trigger_log_scan_events ON jobs;
CREATE TRIGGER trigger_log_scan_events
  AFTER UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION log_scan_event();

-- Add helpful comments
COMMENT ON TABLE audit_logs IS 'GDPR-compliant audit log. Stores anonymized security events for 90 days. Used for abuse prevention and security monitoring under legitimate interest (GDPR Art. 6(1)(f)).';
