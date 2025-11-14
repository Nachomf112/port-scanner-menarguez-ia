import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// Inline IP Anonymization
function anonymizeIPv4(ip: string): string {
  const parts = ip.split('.');
  if (parts.length !== 4) return '0.0.0.0';
  return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
}

function anonymizeIP(ip: string): string {
  if (!ip || ip === 'unknown') return '0.0.0.0';
  if (ip.includes(':')) {
    const parts = ip.split(':');
    if (parts.length < 3) return '::';
    return `${parts[0]}:${parts[1]}:${parts[2]}::`;
  }
  return anonymizeIPv4(ip);
}

async function hashIP(ip: string): Promise<string> {
  const today = new Date().toISOString().split('T')[0];
  const encoder = new TextEncoder();
  const data = encoder.encode(`${ip}-${today}-salt`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
}

function extractClientIP(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) return forwardedFor.split(',')[0].trim();
  return request.headers.get('x-real-ip') || request.headers.get('cf-connecting-ip') || 'unknown';
}

async function processIPForLogging(request: Request) {
  const rawIP = extractClientIP(request);
  return { anonymizedIP: anonymizeIP(rawIP), hashedIP: await hashIP(rawIP) };
}

// Inline Validation
function validateTarget(target: string): { valid: boolean; hostname?: string; error?: string } {
  try {
    let normalized = target.trim();
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = 'https://' + normalized;
    }
    const url = new URL(normalized);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { valid: false, error: 'Only HTTP and HTTPS protocols are allowed' };
    }
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return { valid: false, error: 'Localhost scanning is not permitted' };
    }
    return { valid: true, hostname: url.hostname };
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

function validatePortList(portString: string): { valid: boolean; error?: string } {
  const ports = portString.split(',').map(p => parseInt(p.trim())).filter(p => !isNaN(p) && p > 0 && p <= 65535);
  if (ports.length === 0) return { valid: false, error: 'No valid ports found' };
  if (ports.length > 1000) return { valid: false, error: 'Maximum 1000 ports allowed' };
  return { valid: true };
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PortScanRequest {
  target: string;
  profile: string;
  customPorts?: string;
  timing?: string;
  respectRobots?: boolean;
  authorized?: boolean;
}

interface ScanResult {
  host: string;
  port: number;
  protocol: string;
  state: string;
  service?: string;
  version?: string;
}

const PORT_PROFILES: Record<string, number[]> = {
  quick: [21, 22, 23, 25, 80, 443, 3306, 3389, 5432, 8080],
  top1000: Array.from({ length: 1000 }, (_, i) => i + 1),
  full: Array.from({ length: 65535 }, (_, i) => i + 1),
};

async function scanPort(host: string, port: number, protocol: string = 'tcp'): Promise<ScanResult | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const url = protocol === 'tcp' ? `http://${host}:${port}` : `https://${host}:${port}`;

    try {
      const response = await fetch(url, { method: 'HEAD', signal: controller.signal, redirect: 'manual' });
      clearTimeout(timeout);

      let version: string | undefined;
      const serverHeader = response.headers.get('server');
      const poweredBy = response.headers.get('x-powered-by');
      if (serverHeader) version = serverHeader;
      else if (poweredBy) version = poweredBy;

      return { host, port, protocol, state: 'open', service: getCommonService(port), version };
    } catch (error: any) {
      clearTimeout(timeout);
      if (error.name === 'AbortError') return { host, port, protocol, state: 'filtered' };
      return null;
    }
  } catch {
    return null;
  }
}

function getCommonService(port: number): string | undefined {
  const services: Record<number, string> = {
    21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'dns', 80: 'http',
    110: 'pop3', 143: 'imap', 443: 'https', 465: 'smtps', 587: 'submission',
    993: 'imaps', 995: 'pop3s', 3306: 'mysql', 3389: 'rdp', 5432: 'postgresql',
    6379: 'redis', 8080: 'http-proxy', 8443: 'https-alt', 27017: 'mongodb',
  };
  return services[port];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { target, profile, customPorts }: PortScanRequest = await req.json();

    if (!target) {
      return new Response(JSON.stringify({ error: 'Target is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const targetValidation = validateTarget(target);
    if (!targetValidation.valid) {
      return new Response(JSON.stringify({ error: targetValidation.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (customPorts && !validatePortList(customPorts).valid) {
      return new Response(JSON.stringify({ error: validatePortList(customPorts).error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { anonymizedIP, hashedIP } = await processIPForLogging(req);

    const { data: job, error: jobError } = await supabaseClient.from('jobs').insert({
      job_type: 'port_scan',
      target: targetValidation.hostname,
      status: 'running',
      config: { profile, customPorts },
      requester_ip: anonymizedIP,
      requester_ip_hash: hashedIP,
      started_at: new Date().toISOString(),
    }).select().single();

    if (jobError || !job) throw new Error('Failed to create job');

    let portsToScan: number[] = [];
    if (customPorts) {
      portsToScan = customPorts.split(',').map(p => parseInt(p.trim())).filter(p => p > 0 && p <= 65535);
    } else {
      portsToScan = PORT_PROFILES[profile || 'quick']?.slice(0, 100) || PORT_PROFILES.quick;
    }

    const results: ScanResult[] = [];
    const totalPorts = portsToScan.length;

    for (let i = 0; i < totalPorts; i++) {
      const result = await scanPort(target, portsToScan[i]);
      if (result && result.state === 'open') {
        results.push(result);
        await supabaseClient.from('port_scan_results').insert({
          job_id: job.id, host: result.host, port: result.port, protocol: result.protocol,
          state: result.state, service: result.service, version: result.version,
        });
      }
      await supabaseClient.from('jobs').update({ progress: Math.round(((i + 1) / totalPorts) * 100) }).eq('id', job.id);
    }

    await supabaseClient.from('jobs').update({
      status: 'completed', progress: 100, completed_at: new Date().toISOString()
    }).eq('id', job.id);

    return new Response(JSON.stringify({ jobId: job.id, status: 'completed', resultsCount: results.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
