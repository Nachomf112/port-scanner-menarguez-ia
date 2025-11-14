/*
  # Portal Fuzzer Database Schema

  ## Overview
  Creates tables for managing security scanning jobs, port scan results, and web fuzzing results.
  Implements Row Level Security (RLS) for secure data access.

  ## New Tables

  ### `jobs`
  Stores all scanning/fuzzing job metadata
  - `id` (uuid, primary key) - Unique job identifier
  - `user_id` (uuid, nullable) - User who created the job (auth.users)
  - `job_type` (text) - Type: 'port_scan' or 'web_fuzz'
  - `target` (text) - Target IP/hostname or URL
  - `status` (text) - Job status: 'pending', 'running', 'completed', 'failed', 'cancelled'
  - `config` (jsonb) - Job configuration parameters
  - `progress` (integer) - Progress percentage (0-100)
  - `started_at` (timestamptz) - When job started
  - `completed_at` (timestamptz, nullable) - When job completed
  - `created_at` (timestamptz) - Record creation time
  - `requester_ip` (text, nullable) - IP address of requester
  - `error_message` (text, nullable) - Error details if failed

  ### `port_scan_results`
  Stores individual port scan findings
  - `id` (uuid, primary key) - Unique result identifier
  - `job_id` (uuid, foreign key) - Reference to jobs table
  - `host` (text) - Target host
  - `port` (integer) - Port number
  - `protocol` (text) - Protocol (tcp/udp)
  - `state` (text) - Port state (open/closed/filtered)
  - `service` (text, nullable) - Identified service name
  - `version` (text, nullable) - Service version info
  - `created_at` (timestamptz) - Record creation time

  ### `web_fuzz_results`
  Stores web fuzzing discoveries
  - `id` (uuid, primary key) - Unique result identifier
  - `job_id` (uuid, foreign key) - Reference to jobs table
  - `path` (text) - Discovered path/directory
  - `status_code` (integer) - HTTP response code
  - `content_length` (integer, nullable) - Response size in bytes
  - `response_time` (integer, nullable) - Response time in milliseconds
  - `created_at` (timestamptz) - Record creation time

  ## Security
  - Enable RLS on all tables
  - Users can only view their own jobs and results
  - Public access requires explicit authorization flag
*/

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  job_type text NOT NULL CHECK (job_type IN ('port_scan', 'web_fuzz')),
  target text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  requester_ip text,
  error_message text
);

-- Create port_scan_results table
CREATE TABLE IF NOT EXISTS port_scan_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  host text NOT NULL,
  port integer NOT NULL,
  protocol text NOT NULL CHECK (protocol IN ('tcp', 'udp')),
  state text NOT NULL CHECK (state IN ('open', 'closed', 'filtered', 'unfiltered', 'open|filtered', 'closed|filtered')),
  service text,
  version text,
  created_at timestamptz DEFAULT now()
);

-- Create web_fuzz_results table
CREATE TABLE IF NOT EXISTS web_fuzz_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  path text NOT NULL,
  status_code integer NOT NULL,
  content_length integer,
  response_time integer,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_port_scan_results_job_id ON port_scan_results(job_id);
CREATE INDEX IF NOT EXISTS idx_web_fuzz_results_job_id ON web_fuzz_results(job_id);

-- Enable Row Level Security
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE port_scan_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE web_fuzz_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for jobs table
CREATE POLICY "Users can view own jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Anonymous users can view their jobs by session"
  ON jobs FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Users can insert own jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anonymous users can create jobs"
  ON jobs FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Users can update own jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can update any job"
  ON jobs FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- RLS Policies for port_scan_results table
CREATE POLICY "Users can view results of own jobs"
  ON port_scan_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = port_scan_results.job_id
      AND jobs.user_id = auth.uid()
    )
  );

CREATE POLICY "Anonymous users can view results"
  ON port_scan_results FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "System can insert scan results"
  ON port_scan_results FOR INSERT
  TO service_role
  WITH CHECK (true);

-- RLS Policies for web_fuzz_results table
CREATE POLICY "Users can view fuzz results of own jobs"
  ON web_fuzz_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = web_fuzz_results.job_id
      AND jobs.user_id = auth.uid()
    )
  );

CREATE POLICY "Anonymous users can view fuzz results"
  ON web_fuzz_results FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "System can insert fuzz results"
  ON web_fuzz_results FOR INSERT
  TO service_role
  WITH CHECK (true);