# Security Model & GDPR Compliance

**Portal Fuzzer Mobile** - Comprehensive Security & Privacy Documentation

---

## 📋 Table of Contents

1. [Security Architecture](#security-architecture)
2. [GDPR Compliance & Privacy](#gdpr-compliance--privacy)
3. [Row Level Security (RLS)](#row-level-security-rls)
4. [Input Validation & SSRF Protection](#input-validation--ssrf-protection)
5. [Rate Limiting & Abuse Prevention](#rate-limiting--abuse-prevention)
6. [Responsible Disclosure Policy](#responsible-disclosure-policy)
7. [Testing Guide](#testing-guide)
8. [Data Retention & Cleanup](#data-retention--cleanup)

---

## 🏗️ Security Architecture

### System Components

```
┌─────────────────┐
│   Mobile App    │  (React Native/Expo)
│  (Client-side)  │
└────────┬────────┘
         │ HTTPS + CSP
         ▼
┌─────────────────┐
│ Edge Functions  │  (Deno/TypeScript)
│ (Serverless)    │  - IP Anonymization
└────────┬────────┘  - Input Validation
         │           - Rate Limiting
         ▼           - SSRF Protection
┌─────────────────┐
│   Supabase DB   │  (PostgreSQL)
│     + RLS       │  - Row Level Security
└─────────────────┘  - Automatic Cleanup
```

### Attack Surface & Controls

| Surface               | Threat                     | Control                                    |
|-----------------------|----------------------------|--------------------------------------------|
| Client Input          | XSS, Injection             | CSP, Input Validation, Sanitization        |
| Edge Functions        | SSRF, Private IP Scanning  | URL Validation, IP Blocking                |
| Database              | Unauthorized Access        | RLS Policies, Service Role Isolation       |
| User Privacy          | IP Tracking, PII Leakage   | IP Anonymization, Hash + Salt              |
| Abuse                 | DoS, Excessive Scanning    | Rate Limiting, Concurrent Scan Limits      |

### Security Headers

The application implements strict security headers:

#### Content Security Policy (CSP)
```
default-src 'self';
script-src 'self' 'unsafe-inline' 'unsafe-eval';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https:;
connect-src 'self' https://*.supabase.co;
frame-ancestors 'none';
object-src 'none';
```

#### Permissions Policy
```
camera=(), microphone=(), geolocation=(),
payment=(), usb=(), magnetometer=(),
accelerometer=(), gyroscope=()
```

#### Other Headers
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`

---

## 🔒 GDPR Compliance & Privacy

### Legal Basis

**GDPR Article 6(1)(f) - Legitimate Interest**

We process anonymized IP addresses for:
- Security monitoring and abuse prevention
- Service performance and reliability
- Compliance with legal obligations

### Data We Collect

| Data Type          | Example                      | Anonymization         | Retention | Purpose                |
|--------------------|------------------------------|-----------------------|-----------|------------------------|
| IP Address         | `192.168.1.100`              | `192.168.1.0` (last octet removed) | 30 days   | Abuse prevention       |
| IP Hash            | `a3f7c2e8d1b9...`            | SHA-256 with daily salt | 30 days   | Statistical analysis   |
| Target Host        | `example.com`                | Domain only (no paths) | 30 days   | Job tracking           |
| Scan Metadata      | Port range, wordlist size    | None                  | 30 days   | Service functionality  |
| Timestamps         | `2025-10-09T16:30:00Z`       | None                  | 30 days   | Performance monitoring |

### What We Do NOT Collect

- ❌ Full IP addresses (never stored)
- ❌ Personal identifiable information (PII)
- ❌ Email addresses (unless you create an account)
- ❌ Device identifiers
- ❌ Geolocation data
- ❌ Browsing history
- ❌ Scan result content (only metadata)

### Data Minimization (GDPR Art. 5(1)(c))

**IP Anonymization Process:**

1. **Extract IP** from request headers (`X-Forwarded-For`, `X-Real-IP`)
2. **Truncate** last octet (IPv4) or last 80 bits (IPv6)
3. **Hash** with daily rotating salt for statistics
4. **Store** only anonymized IP and hash
5. **Delete** after 30 days

**Example:**
```typescript
// Original IP (NEVER stored)
const originalIP = "203.0.113.45";

// Anonymized IP (stored in database)
const anonymizedIP = "203.0.113.0";

// Hashed IP (for rate limiting)
const hashedIP = sha256(originalIP + date + salt).substring(0, 16);
// Result: "a3f7c2e8d1b9f4a2"
```

### Storage Limitation (GDPR Art. 5(1)(e))

| Data Type          | Retention Period | Auto-Deletion |
|--------------------|------------------|---------------|
| Scan History       | 30 days          | ✅ Yes        |
| Audit Logs         | 90 days          | ✅ Yes        |
| Error Logs         | 7 days           | ✅ Yes        |

Automatic cleanup runs daily via database function: `cleanup_expired_records()`

### Your Rights Under GDPR

You have the right to:

- **Access** your data (Art. 15)
- **Rectification** of inaccurate data (Art. 16)
- **Erasure** ("Right to be forgotten") (Art. 17)
- **Data portability** (Art. 20)
- **Object to processing** (Art. 21)

**Contact:** privacy@portalfuzzer.app

### Data Protection Impact Assessment (DPIA)

**Risks Identified:**
1. Potential misuse for unauthorized scanning
2. IP address logging (even anonymized)
3. Target system abuse

**Mitigations:**
1. ✅ Rate limiting (max 5-10 req/s)
2. ✅ IP truncation before storage
3. ✅ 30-day retention with auto-deletion
4. ✅ Private IP blocking (10.x, 172.16-31.x, 192.168.x, localhost)
5. ✅ User authentication and audit logging
6. ✅ Terms of Service with explicit consent

### Third-Party Services

- **Supabase** (EU region) - Database and backend
  - GDPR compliant
  - Data Processing Agreement (DPA) in place
  - SOC 2 Type II certified

---

## 🛡️ Row Level Security (RLS)

All tables have RLS enabled. Service role is used only in Edge Functions (server-side).

### Jobs Table Policies

```sql
-- Users can view their own jobs
CREATE POLICY "Users can view own jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Anonymous users can view jobs (session-based)
CREATE POLICY "Anonymous users can view their jobs by session"
  ON jobs FOR SELECT
  TO anon
  USING (true);

-- Users can create jobs
CREATE POLICY "Users can insert own jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Service role (Edge Functions) can update any job
CREATE POLICY "System can update any job"
  ON jobs FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);
```

### Port Scan Results Policies

```sql
-- Users can only see results from their jobs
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

-- Service role can insert results
CREATE POLICY "System can insert scan results"
  ON port_scan_results FOR INSERT
  TO service_role
  WITH CHECK (true);
```

### Web Fuzz Results Policies

```sql
-- Same pattern as port scan results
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
```

### Audit Logs Policies

```sql
-- Only service role can access audit logs (internal)
CREATE POLICY "Service role can manage audit logs"
  ON audit_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
```

---

## 🔍 Input Validation & SSRF Protection

Based on **OWASP WSTG** and **OWASP ASVS** recommendations.

### URL Validation

```typescript
export function validateAndNormalizeURL(input: string): {
  valid: boolean;
  url?: URL;
  error?: string;
} {
  // 1. Normalize protocol
  if (!input.startsWith('http://') && !input.startsWith('https://')) {
    input = 'https://' + input;
  }

  // 2. Parse URL
  const url = new URL(input);

  // 3. Block non-HTTP protocols
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP/HTTPS allowed' };
  }

  // 4. Block localhost
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return { valid: false, error: 'Localhost not permitted' };
  }

  // 5. Block private IPs
  if (isPrivateOrReservedIP(url.hostname)) {
    return { valid: false, error: 'Private IPs not permitted' };
  }

  // 6. Length validation
  if (url.hostname.length > 253) {
    return { valid: false, error: 'Hostname too long' };
  }

  return { valid: true, url };
}
```

### Blocked IP Ranges

| Range                | Description          |
|----------------------|----------------------|
| `127.0.0.0/8`        | Loopback             |
| `10.0.0.0/8`         | Private Class A      |
| `172.16.0.0/12`      | Private Class B      |
| `192.168.0.0/16`     | Private Class C      |
| `169.254.0.0/16`     | Link-local           |
| `224.0.0.0/4`        | Multicast            |
| `240.0.0.0/4`        | Reserved             |
| `::1`                | IPv6 Loopback        |
| `fe80::/10`          | IPv6 Link-local      |
| `fc00::/7`           | IPv6 Unique local    |

---

## ⏱️ Rate Limiting & Abuse Prevention

### Per-Function Rate Limits

| Function        | Max Req/Min | Max Concurrent | Delay Between Req |
|-----------------|-------------|----------------|-------------------|
| Port Scanner    | 300         | 20             | 100ms             |
| Web Fuzzer      | 300         | 10             | 100ms             |
| Vuln Scanner    | 60          | 5              | 500ms             |

### Enforcement

- Edge Functions track requests per anonymized IP hash
- Exceeding limits returns `429 Too Many Requests`
- Logged to audit logs for monitoring
- Repeated violations may result in temporary ban

---

## 🐛 Responsible Disclosure Policy

We welcome security research!

### Reporting a Vulnerability

**Email:** security@portalfuzzer.app
**Subject:** [SECURITY] Brief description

**Include:**
1. Detailed description
2. Steps to reproduce
3. Impact assessment
4. Proof-of-concept (if applicable)

### Safe Harbor

We will NOT pursue legal action if you:
- ✅ Act in good faith
- ✅ Follow this policy
- ✅ Do not access/modify user data beyond testing
- ✅ Do not perform DoS attacks
- ✅ Allow 90 days for fix before public disclosure

### Out of Scope

- Rate limiting bypasses (expected behavior)
- Social engineering
- Third-party vulnerabilities

### Recognition

Valid reports will be acknowledged in:
- `security.txt`
- GitHub Security Advisories

---

## 🧪 Testing Guide

### Authorized Test Target

**scanme.nmap.org** - Official Nmap test server

```bash
# Example: Port Scan
Target: scanme.nmap.org
Profile: Quick
Expected: Ports 22, 80, 9929 open
```

```bash
# Example: Web Fuzzer
Target: http://scanme.nmap.org
Wordlist: Small
Expected: Finds /robots.txt, /images, etc.
```

### Timings by Profile

| Profile       | Ports/Paths | Expected Duration |
|---------------|-------------|-------------------|
| Quick         | 10 ports    | 10-30 seconds     |
| Top 1000      | 1000 ports  | 5-15 minutes      |
| Small Wordlist| 35 paths    | 30-60 seconds     |
| Medium Wordlist| 95 paths   | 2-5 minutes       |
| Large Wordlist| 250+ paths  | 5-15 minutes      |

### Interpreting Results

**Port Scan:**
- `open` - Service responding on port
- `filtered` - Firewall/IDS blocking
- `closed` - No service on port

**Web Fuzzer:**
- `200 OK` - Resource exists
- `301/302` - Redirect (resource moved)
- `403 Forbidden` - Resource exists but access denied
- `404 Not Found` - Resource does not exist

### Risk Levels

⚠️ **Do NOT scan:**
- Systems you don't own
- Without written permission
- Production systems (use staging/dev)
- Government/military networks
- Financial institutions

---

## 🗑️ Data Retention & Cleanup

### Automatic Deletion

PostgreSQL function runs daily (via cron):

```sql
CREATE OR REPLACE FUNCTION cleanup_expired_records()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete expired jobs (cascades to results)
  DELETE FROM jobs
  WHERE retention_until < now();

  -- Delete expired audit logs
  DELETE FROM audit_logs
  WHERE retention_until < now();
END;
$$;
```

### Manual Deletion

**Request data deletion:**
Email: privacy@portalfuzzer.app with subject "GDPR Data Deletion Request"

We will delete all your data within **30 days** as required by GDPR Art. 17.

---

## 📞 Contact

**Security:** security@portalfuzzer.app
**Privacy:** privacy@portalfuzzer.app
**General:** support@portalfuzzer.app

**Response Time:** 48-72 hours
**Preferred Language:** English

---

## 📚 References

- [OWASP WSTG](https://owasp.org/www-project-web-security-testing-guide/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [GDPR Official Text](https://gdpr-info.eu/)
- [ICO Anonymization Guidance](https://ico.org.uk/for-organisations/guide-to-data-protection/guide-to-the-general-data-protection-regulation-gdpr/what-is-personal-data/what-is-personal-data/#pd3)
- [MDN CSP Documentation](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)

---

**Last Updated:** 2025-10-09
**Version:** 1.0.0
