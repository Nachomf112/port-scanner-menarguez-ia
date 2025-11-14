/**
 * Input Validation & SSRF Protection
 * Based on OWASP WSTG and ASVS recommendations
 */

import { isPrivateOrReservedIP } from './ipAnonymization.ts';

/**
 * Validates and normalizes a URL
 * Prevents SSRF attacks by blocking private IPs and non-HTTP protocols
 */
export function validateAndNormalizeURL(input: string): { valid: boolean; url?: URL; error?: string } {
  try {
    let normalized = input.trim();

    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = 'https://' + normalized;
    }

    const url = new URL(normalized);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return {
        valid: false,
        error: 'Only HTTP and HTTPS protocols are allowed',
      };
    }

    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return {
        valid: false,
        error: 'Localhost scanning is not permitted',
      };
    }

    if (isPrivateOrReservedIP(url.hostname)) {
      return {
        valid: false,
        error: 'Private and reserved IP ranges are not permitted',
      };
    }

    if (url.hostname.length > 253) {
      return {
        valid: false,
        error: 'Hostname too long',
      };
    }

    return {
      valid: true,
      url,
    };
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid URL format',
    };
  }
}

/**
 * Validates a target host (domain or IP)
 * Returns normalized hostname and validation result
 */
export function validateTarget(target: string): { valid: boolean; hostname?: string; error?: string } {
  const validation = validateAndNormalizeURL(target);

  if (!validation.valid) {
    return {
      valid: false,
      error: validation.error,
    };
  }

  return {
    valid: true,
    hostname: validation.url!.hostname,
  };
}

/**
 * Validates port number
 */
export function validatePort(port: number): boolean {
  return Number.isInteger(port) && port > 0 && port <= 65535;
}

/**
 * Validates and parses custom port list
 */
export function validatePortList(portString: string): { valid: boolean; ports?: number[]; error?: string } {
  try {
    const ports = portString
      .split(',')
      .map(p => parseInt(p.trim()))
      .filter(p => !isNaN(p));

    if (ports.length === 0) {
      return {
        valid: false,
        error: 'No valid ports found',
      };
    }

    const invalidPorts = ports.filter(p => !validatePort(p));
    if (invalidPorts.length > 0) {
      return {
        valid: false,
        error: `Invalid ports: ${invalidPorts.join(', ')}`,
      };
    }

    if (ports.length > 1000) {
      return {
        valid: false,
        error: 'Maximum 1000 ports allowed',
      };
    }

    return {
      valid: true,
      ports: [...new Set(ports)].sort((a, b) => a - b),
    };
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid port list format',
    };
  }
}

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  maxRequestsPerMinute: number;
  maxConcurrentScans: number;
  delayBetweenRequests: number;
}

export const RATE_LIMITS: Record<string, RateLimitConfig> = {
  port_scan: {
    maxRequestsPerMinute: 300,
    maxConcurrentScans: 20,
    delayBetweenRequests: 100,
  },
  web_fuzzer: {
    maxRequestsPerMinute: 300,
    maxConcurrentScans: 10,
    delayBetweenRequests: 100,
  },
  vuln_scanner: {
    maxRequestsPerMinute: 60,
    maxConcurrentScans: 5,
    delayBetweenRequests: 500,
  },
};

/**
 * Validates wordlist size
 */
export function validateWordlistSize(size: string): boolean {
  const validSizes = ['small', 'medium', 'large'];
  return validSizes.includes(size.toLowerCase());
}

/**
 * Sanitizes path for fuzzing (removes dangerous patterns)
 */
export function sanitizePath(path: string): string {
  return path
    .replace(/\.\./g, '')
    .replace(/\/\//g, '/')
    .substring(0, 500);
}

/**
 * Validates scan depth (max recursion level)
 */
export function validateDepth(depth: number): boolean {
  return Number.isInteger(depth) && depth >= 0 && depth <= 5;
}
