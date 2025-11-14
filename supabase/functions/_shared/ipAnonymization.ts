/**
 * IP Anonymization Utilities for Edge Functions
 * GDPR-compliant IP address anonymization
 */

export function anonymizeIPv4(ip: string): string {
  const parts = ip.split('.');
  if (parts.length !== 4) {
    return '0.0.0.0';
  }
  return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
}

export function anonymizeIPv6(ip: string): string {
  const parts = ip.split(':');
  if (parts.length < 3) {
    return '::';
  }
  return `${parts[0]}:${parts[1]}:${parts[2]}::`;
}

export function anonymizeIP(ip: string): string {
  if (!ip || ip === 'unknown') {
    return '0.0.0.0';
  }
  if (ip.includes(':')) {
    return anonymizeIPv6(ip);
  }
  return anonymizeIPv4(ip);
}

export async function hashIP(ip: string): Promise<string> {
  const today = new Date().toISOString().split('T')[0];
  const saltedIP = `${ip}-${today}-${Deno.env.get('IP_HASH_SALT') || 'default-salt'}`;

  const encoder = new TextEncoder();
  const data = encoder.encode(saltedIP);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  return hashHex.substring(0, 16);
}

export function extractClientIP(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const ips = forwardedFor.split(',').map(ip => ip.trim());
    return ips[0];
  }

  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }

  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  if (cfConnectingIP) {
    return cfConnectingIP;
  }

  return 'unknown';
}

export async function processIPForLogging(request: Request): Promise<{
  anonymizedIP: string;
  hashedIP: string;
}> {
  const rawIP = extractClientIP(request);
  const anonymizedIP = anonymizeIP(rawIP);
  const hashedIP = await hashIP(rawIP);

  return {
    anonymizedIP,
    hashedIP,
  };
}

export function isPrivateOrReservedIP(ip: string): boolean {
  if (!ip || ip === 'unknown') return true;

  const ipv4Patterns = [
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^169\.254\./,
    /^0\./,
    /^224\./,
    /^240\./,
    /^255\.255\.255\.255$/,
  ];

  const ipv6Patterns = [
    /^::1$/,
    /^::/,
    /^fe80:/i,
    /^fc00:/i,
    /^fd00:/i,
    /^ff00:/i,
  ];

  if (ip.includes(':')) {
    return ipv6Patterns.some(pattern => pattern.test(ip));
  }

  return ipv4Patterns.some(pattern => pattern.test(ip));
}
