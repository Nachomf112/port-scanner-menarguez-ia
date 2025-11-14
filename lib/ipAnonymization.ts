/**
 * IP Anonymization Utilities
 * GDPR-compliant IP address anonymization for logging and storage
 *
 * References:
 * - GDPR Article 6(1)(f): Legitimate interest
 * - GDPR Article 25: Data protection by design
 * - ICO guidance on anonymization
 */

/**
 * Anonymizes an IPv4 address by removing the last octet
 * Example: 192.168.1.100 -> 192.168.1.0
 *
 * @param ip - The IP address to anonymize
 * @returns Anonymized IP address
 */
export function anonymizeIPv4(ip: string): string {
  const parts = ip.split('.');
  if (parts.length !== 4) {
    return '0.0.0.0';
  }

  return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
}

/**
 * Anonymizes an IPv6 address by removing the last 80 bits (5 groups)
 * Example: 2001:0db8:85a3:0000:0000:8a2e:0370:7334 -> 2001:0db8:85a3::
 *
 * @param ip - The IPv6 address to anonymize
 * @returns Anonymized IPv6 address
 */
export function anonymizeIPv6(ip: string): string {
  const parts = ip.split(':');
  if (parts.length < 3) {
    return '::';
  }

  return `${parts[0]}:${parts[1]}:${parts[2]}::`;
}

/**
 * Detects IP version and anonymizes accordingly
 *
 * @param ip - The IP address to anonymize (v4 or v6)
 * @returns Anonymized IP address
 */
export function anonymizeIP(ip: string): string {
  if (!ip) {
    return '0.0.0.0';
  }

  if (ip.includes(':')) {
    return anonymizeIPv6(ip);
  }

  return anonymizeIPv4(ip);
}

/**
 * Creates a hash of the IP for statistical analysis without storing the actual IP
 * Uses SHA-256 with a daily rotating salt for privacy
 *
 * @param ip - The IP address to hash
 * @returns Hashed IP (first 16 chars of SHA-256)
 */
export async function hashIP(ip: string): Promise<string> {
  const today = new Date().toISOString().split('T')[0];
  const saltedIP = `${ip}-${today}-${process.env.IP_HASH_SALT || 'default-salt'}`;

  const encoder = new TextEncoder();
  const data = encoder.encode(saltedIP);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  return hashHex.substring(0, 16);
}

/**
 * Extracts IP from various header formats (X-Forwarded-For, X-Real-IP, etc.)
 * Returns the first valid IP found
 *
 * @param request - The request object
 * @returns The client IP address or null
 */
export function extractClientIP(request: Request): string | null {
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

  return null;
}

/**
 * Complete IP processing for logging: extract, anonymize, and hash
 *
 * @param request - The request object
 * @returns Object with anonymized and hashed IP
 */
export async function processIPForLogging(request: Request): Promise<{
  anonymizedIP: string;
  hashedIP: string;
}> {
  const rawIP = extractClientIP(request);
  const anonymizedIP = rawIP ? anonymizeIP(rawIP) : '0.0.0.0';
  const hashedIP = rawIP ? await hashIP(rawIP) : 'unknown';

  return {
    anonymizedIP,
    hashedIP,
  };
}

/**
 * Validates if an IP should be blocked (private ranges, localhost, etc.)
 * Part of SSRF protection
 *
 * @param ip - The IP address to validate
 * @returns true if IP should be blocked
 */
export function isPrivateOrReservedIP(ip: string): boolean {
  if (!ip) return true;

  const ipv4Patterns = [
    /^127\./,                    // Loopback
    /^10\./,                     // Private Class A
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // Private Class B
    /^192\.168\./,               // Private Class C
    /^169\.254\./,               // Link-local
    /^0\./,                      // Current network
    /^224\./,                    // Multicast
    /^240\./,                    // Reserved
    /^255\.255\.255\.255$/,      // Broadcast
  ];

  const ipv6Patterns = [
    /^::1$/,                     // Loopback
    /^::/,                       // Unspecified
    /^fe80:/i,                   // Link-local
    /^fc00:/i,                   // Unique local
    /^fd00:/i,                   // Unique local
    /^ff00:/i,                   // Multicast
  ];

  if (ip.includes(':')) {
    return ipv6Patterns.some(pattern => pattern.test(ip));
  }

  return ipv4Patterns.some(pattern => pattern.test(ip));
}
