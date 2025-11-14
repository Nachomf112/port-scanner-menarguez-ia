import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface VulnerabilityScanConfig {
  target: string;
  checks: {
    securityHeaders: boolean;
    sslTls: boolean;
    infoDisclosure: boolean;
    injection: boolean;
  };
  authorized: boolean;
}

interface Vulnerability {
  vulnerability_type: string;
  title: string;
  description: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  cvss_score?: number;
  cve_id?: string;
  affected_url?: string;
  evidence?: string;
  remediation?: string;
  owasp_category?: string;
  metadata?: Record<string, unknown>;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { jobId, config } = (await req.json()) as {
      jobId: string;
      config: VulnerabilityScanConfig;
    };

    console.log(`[${jobId}] Starting vulnerability scan for ${config.target}`);

    await supabase
      .from("jobs")
      .update({ status: "running", started_at: new Date().toISOString(), progress: 0 })
      .eq("id", jobId);

    const vulnerabilities: Vulnerability[] = [];

    let targetUrl = config.target;
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      targetUrl = `https://${targetUrl}`;
    }

    const updateProgress = async (newProgress: number, message?: string) => {
      console.log(`[${jobId}] Progress: ${newProgress}% ${message || ''}`);
      const { error } = await supabase
        .from("jobs")
        .update({ progress: newProgress })
        .eq("id", jobId);

      if (error) {
        console.error(`[${jobId}] Error updating progress:`, error);
      }

      await new Promise(resolve => setTimeout(resolve, 300));
    };

    await updateProgress(5, "Initializing scan...");

    const totalChecks = Object.values(config.checks).filter(Boolean).length;
    let completedChecks = 0;
    const progressPerCheck = 80 / totalChecks;

    if (config.checks.securityHeaders) {
      await updateProgress(10 + (completedChecks * progressPerCheck), "Checking security headers...");
      const headerVulns = await checkSecurityHeaders(targetUrl);
      vulnerabilities.push(...headerVulns);
      completedChecks++;
      await updateProgress(10 + (completedChecks * progressPerCheck), `Found ${headerVulns.length} header issues`);
    }

    if (config.checks.sslTls) {
      await updateProgress(10 + (completedChecks * progressPerCheck), "Analyzing SSL/TLS configuration...");
      const sslVulns = await checkSSL(targetUrl);
      vulnerabilities.push(...sslVulns);
      completedChecks++;
      await updateProgress(10 + (completedChecks * progressPerCheck), `Found ${sslVulns.length} SSL/TLS issues`);
    }

    if (config.checks.infoDisclosure) {
      await updateProgress(10 + (completedChecks * progressPerCheck), "Scanning for information disclosure...");
      const infoVulns = await checkInformationDisclosure(targetUrl);
      vulnerabilities.push(...infoVulns);
      completedChecks++;
      await updateProgress(10 + (completedChecks * progressPerCheck), `Found ${infoVulns.length} disclosure issues`);
    }

    if (config.checks.injection) {
      await updateProgress(10 + (completedChecks * progressPerCheck), "Testing for injection vulnerabilities...");
      const injectionVulns = await checkBasicInjections(targetUrl);
      vulnerabilities.push(...injectionVulns);
      completedChecks++;
      await updateProgress(10 + (completedChecks * progressPerCheck), `Found ${injectionVulns.length} injection issues`);
    }

    await updateProgress(92, "Storing results...");

    for (const vuln of vulnerabilities) {
      await supabase.from("vulnerability_scan_results").insert({
        job_id: jobId,
        ...vuln,
      });
    }

    await updateProgress(98, "Finalizing report...");

    await supabase
      .from("jobs")
      .update({
        status: "completed",
        progress: 100,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);

    console.log(`[${jobId}] Scan completed. Found ${vulnerabilities.length} vulnerabilities.`);

    return new Response(
      JSON.stringify({
        success: true,
        vulnerabilities: vulnerabilities.length,
        critical: vulnerabilities.filter((v) => v.severity === "critical").length,
        high: vulnerabilities.filter((v) => v.severity === "high").length,
        medium: vulnerabilities.filter((v) => v.severity === "medium").length,
        low: vulnerabilities.filter((v) => v.severity === "low").length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Vulnerability scan error:", error);

    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function checkSecurityHeaders(url: string): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];

  try {
    const response = await fetch(url, { method: "HEAD" });
    const headers = response.headers;

    if (!headers.get("content-security-policy")) {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "Missing Content-Security-Policy Header",
        description:
          "The Content-Security-Policy (CSP) header is not set. This header helps prevent XSS attacks by controlling which resources can be loaded.",
        severity: "medium",
        cvss_score: 5.3,
        affected_url: url,
        evidence: "CSP header not found in response",
        remediation:
          "Add a Content-Security-Policy header with appropriate directives. Example: Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline';",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    if (!headers.get("strict-transport-security") && url.startsWith("https://")) {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "Missing Strict-Transport-Security Header",
        description:
          "The HSTS header is not set. This header forces browsers to use HTTPS connections, preventing protocol downgrade attacks.",
        severity: "medium",
        cvss_score: 5.0,
        affected_url: url,
        evidence: "HSTS header not found in HTTPS response",
        remediation:
          "Add Strict-Transport-Security header. Example: Strict-Transport-Security: max-age=31536000; includeSubDomains",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    if (!headers.get("x-frame-options")) {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "Missing X-Frame-Options Header",
        description:
          "The X-Frame-Options header is not set. This makes the site vulnerable to clickjacking attacks.",
        severity: "medium",
        cvss_score: 4.3,
        affected_url: url,
        evidence: "X-Frame-Options header not found",
        remediation: "Add X-Frame-Options header. Example: X-Frame-Options: DENY or SAMEORIGIN",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    if (!headers.get("x-content-type-options")) {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "Missing X-Content-Type-Options Header",
        description:
          "The X-Content-Type-Options header is not set. This can allow MIME-sniffing attacks.",
        severity: "low",
        cvss_score: 3.7,
        affected_url: url,
        evidence: "X-Content-Type-Options header not found",
        remediation: "Add X-Content-Type-Options header. Example: X-Content-Type-Options: nosniff",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    const xssProtection = headers.get("x-xss-protection");
    if (!xssProtection || xssProtection === "0") {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "X-XSS-Protection Disabled or Missing",
        description:
          "The X-XSS-Protection header is not set or is disabled. While deprecated in favor of CSP, it still provides protection in older browsers.",
        severity: "low",
        cvss_score: 3.1,
        affected_url: url,
        evidence: xssProtection ? `X-XSS-Protection: ${xssProtection}` : "Header not found",
        remediation: "Add X-XSS-Protection header. Example: X-XSS-Protection: 1; mode=block",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    if (!headers.get("referrer-policy")) {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "Missing Referrer-Policy Header",
        description:
          "The Referrer-Policy header is not set. This may leak sensitive information in the Referer header.",
        severity: "low",
        cvss_score: 2.6,
        affected_url: url,
        evidence: "Referrer-Policy header not found",
        remediation:
          "Add Referrer-Policy header. Example: Referrer-Policy: strict-origin-when-cross-origin",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    if (!headers.get("permissions-policy") && !headers.get("feature-policy")) {
      vulnerabilities.push({
        vulnerability_type: "security_header",
        title: "Missing Permissions-Policy Header",
        description:
          "The Permissions-Policy header is not set. This header controls which browser features can be used.",
        severity: "info",
        affected_url: url,
        evidence: "Permissions-Policy header not found",
        remediation:
          "Add Permissions-Policy header. Example: Permissions-Policy: geolocation=(), microphone=(), camera=()",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }
  } catch (error) {
    console.error("Error checking security headers:", error);
  }

  return vulnerabilities;
}

async function checkSSL(url: string): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];

  try {
    if (!url.startsWith("https://")) {
      vulnerabilities.push({
        vulnerability_type: "ssl_tls",
        title: "HTTPS Not Enforced",
        description:
          "The target is accessible over HTTP without HTTPS. This exposes data to interception and tampering.",
        severity: "high",
        cvss_score: 7.5,
        affected_url: url,
        evidence: "URL uses HTTP protocol",
        remediation:
          "Enforce HTTPS by redirecting all HTTP traffic to HTTPS and implementing HSTS.",
        owasp_category: "A02:2021 - Cryptographic Failures",
      });
      return vulnerabilities;
    }

    try {
      const response = await fetch(url, { method: "HEAD" });

      const securityHeaders = response.headers.get("strict-transport-security");
      if (!securityHeaders) {
        vulnerabilities.push({
          vulnerability_type: "ssl_tls",
          title: "HSTS Not Implemented",
          description:
            "HTTP Strict Transport Security (HSTS) is not implemented. This leaves the site vulnerable to SSL stripping attacks.",
          severity: "medium",
          cvss_score: 5.0,
          affected_url: url,
          evidence: "Strict-Transport-Security header missing",
          remediation:
            "Implement HSTS with a long max-age. Example: Strict-Transport-Security: max-age=31536000; includeSubDomains; preload",
          owasp_category: "A02:2021 - Cryptographic Failures",
        });
      }
    } catch (sslError) {
      vulnerabilities.push({
        vulnerability_type: "ssl_tls",
        title: "SSL/TLS Certificate Error",
        description:
          "The SSL/TLS certificate has issues (expired, self-signed, or invalid). This compromises the security of encrypted connections.",
        severity: "critical",
        cvss_score: 9.1,
        affected_url: url,
        evidence: `SSL Error: ${sslError.message}`,
        remediation:
          "Obtain a valid SSL/TLS certificate from a trusted Certificate Authority (CA). Use Let's Encrypt for free certificates.",
        owasp_category: "A02:2021 - Cryptographic Failures",
      });
    }
  } catch (error) {
    console.error("Error checking SSL:", error);
  }

  return vulnerabilities;
}

async function checkInformationDisclosure(url: string): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];
  const baseUrl = new URL(url).origin;

  const sensitivePaths = [
    { path: "/.git/config", name: ".git directory", severity: "critical" as const, cvss: 9.8 },
    { path: "/.env", name: ".env file", severity: "critical" as const, cvss: 9.8 },
    { path: "/.env.local", name: ".env.local file", severity: "critical" as const, cvss: 9.8 },
    { path: "/.env.production", name: ".env.production file", severity: "critical" as const, cvss: 9.8 },
    { path: "/config.php.bak", name: "backup config file", severity: "high" as const, cvss: 7.5 },
    { path: "/backup.sql", name: "SQL backup file", severity: "critical" as const, cvss: 9.8 },
    { path: "/phpinfo.php", name: "phpinfo file", severity: "high" as const, cvss: 7.5 },
    { path: "/admin", name: "admin panel", severity: "info" as const, cvss: 0 },
    { path: "/robots.txt", name: "robots.txt", severity: "info" as const, cvss: 0 },
    { path: "/.DS_Store", name: ".DS_Store file", severity: "low" as const, cvss: 3.7 },
  ];

  for (const { path, name, severity, cvss } of sensitivePaths) {
    try {
      const testUrl = `${baseUrl}${path}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(testUrl, {
        method: "GET",
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) {
        const description =
          severity === "critical" || severity === "high"
            ? `Sensitive ${name} is publicly accessible. This may expose credentials, API keys, or other confidential information.`
            : `${name} is publicly accessible. This may reveal information about the application structure.`;

        vulnerabilities.push({
          vulnerability_type: "info_disclosure",
          title: `${name.charAt(0).toUpperCase() + name.slice(1)} Exposed`,
          description,
          severity,
          cvss_score: cvss > 0 ? cvss : undefined,
          affected_url: testUrl,
          evidence: `HTTP ${response.status} - Resource is accessible`,
          remediation: `Remove or restrict access to ${path}. Configure web server to deny access to sensitive files and directories.`,
          owasp_category: "A01:2021 - Broken Access Control",
        });
      }
    } catch (error) {
    }
  }

  try {
    const response = await fetch(url);
    const html = await response.text();

    if (
      html.includes("Index of /") ||
      html.includes("Directory listing for") ||
      html.includes("Parent Directory")
    ) {
      vulnerabilities.push({
        vulnerability_type: "misconfiguration",
        title: "Directory Listing Enabled",
        description:
          "Directory listing is enabled on the web server. This allows attackers to browse directory contents and discover sensitive files.",
        severity: "medium",
        cvss_score: 5.3,
        affected_url: url,
        evidence: "Directory listing page detected in response",
        remediation:
          "Disable directory listing in web server configuration. For Apache: Options -Indexes. For Nginx: autoindex off;",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }
  } catch (error) {
  }

  try {
    const response = await fetch(url, { method: "HEAD" });
    const serverHeader = response.headers.get("server");

    if (serverHeader) {
      vulnerabilities.push({
        vulnerability_type: "info_disclosure",
        title: "Server Version Information Disclosed",
        description:
          "The Server header reveals information about the web server software and version. This information can help attackers identify known vulnerabilities.",
        severity: "low",
        cvss_score: 2.7,
        affected_url: url,
        evidence: `Server: ${serverHeader}`,
        remediation:
          "Configure the web server to hide or minimize version information in the Server header.",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }

    const poweredBy = response.headers.get("x-powered-by");
    if (poweredBy) {
      vulnerabilities.push({
        vulnerability_type: "info_disclosure",
        title: "Technology Stack Information Disclosed",
        description:
          "The X-Powered-By header reveals information about the technology stack. This can help attackers identify potential vulnerabilities.",
        severity: "low",
        cvss_score: 2.7,
        affected_url: url,
        evidence: `X-Powered-By: ${poweredBy}`,
        remediation: "Remove or disable the X-Powered-By header in your application configuration.",
        owasp_category: "A05:2021 - Security Misconfiguration",
      });
    }
  } catch (error) {
  }

  return vulnerabilities;
}

async function checkBasicInjections(url: string): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];

  try {
    const response = await fetch(url);
    const html = await response.text();

    const sqlErrorPatterns = [
      /SQL syntax.*MySQL/i,
      /Warning.*mysql_/i,
      /valid MySQL result/i,
      /MySqlClient\./i,
      /PostgreSQL.*ERROR/i,
      /Warning.*pg_/i,
      /valid PostgreSQL result/i,
      /Npgsql\./i,
      /Driver.*SQL.*Error/i,
      /ODBC.*Driver/i,
      /SQLite.*Error/i,
      /SQLite3::SQLException/i,
    ];

    for (const pattern of sqlErrorPatterns) {
      if (pattern.test(html)) {
        vulnerabilities.push({
          vulnerability_type: "injection",
          title: "Potential SQL Injection Vulnerability Detected",
          description:
            "The application displays SQL error messages in responses. This indicates potential SQL injection vulnerabilities and information disclosure.",
          severity: "high",
          cvss_score: 7.3,
          affected_url: url,
          evidence: "SQL error patterns detected in HTML response",
          remediation:
            "Use parameterized queries or prepared statements for all database interactions. Never concatenate user input into SQL queries. Disable detailed error messages in production.",
          owasp_category: "A03:2021 - Injection",
        });
        break;
      }
    }

    if (html.includes("document.write") || html.includes("innerHTML") || html.includes("eval(")) {
      vulnerabilities.push({
        vulnerability_type: "injection",
        title: "Potentially Unsafe JavaScript Detected",
        description:
          "The page uses potentially unsafe JavaScript functions (document.write, innerHTML, eval) that could be exploited for XSS attacks if user input is not properly sanitized.",
        severity: "medium",
        cvss_score: 6.1,
        affected_url: url,
        evidence: "Unsafe JavaScript functions detected in page source",
        remediation:
          "Avoid using document.write, innerHTML, and eval with user input. Use safe alternatives like textContent, createElement, or Content-Security-Policy.",
        owasp_category: "A03:2021 - Injection",
      });
    }

    const commentPattern = /<!--[\s\S]*?-->/g;
    const comments = html.match(commentPattern) || [];

    for (const comment of comments) {
      if (
        /password|secret|api[_-]?key|token|credential/i.test(comment) &&
        comment.length < 500
      ) {
        vulnerabilities.push({
          vulnerability_type: "info_disclosure",
          title: "Sensitive Information in HTML Comments",
          description:
            "HTML comments contain references to sensitive information such as passwords, API keys, or tokens.",
          severity: "high",
          cvss_score: 7.5,
          affected_url: url,
          evidence: `Sensitive keywords found in HTML comments`,
          remediation: "Remove all sensitive information and credentials from HTML comments.",
          owasp_category: "A01:2021 - Broken Access Control",
        });
        break;
      }
    }
  } catch (error) {
    console.error("Error checking for injections:", error);
  }

  return vulnerabilities;
}