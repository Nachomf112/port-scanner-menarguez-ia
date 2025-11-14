/**
 * Security Headers Configuration
 * Implements CSP, Permissions-Policy, and other security best practices
 *
 * References:
 * - MDN CSP: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
 * - OWASP Secure Headers: https://owasp.org/www-project-secure-headers/
 */

/**
 * Content Security Policy (CSP)
 * Prevents XSS, clickjacking, and other code injection attacks
 */
export const CSP_DIRECTIVES = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'unsafe-inline'", // Required for React Native Web
    "'unsafe-eval'",   // Required for some bundlers
  ],
  "style-src": [
    "'self'",
    "'unsafe-inline'", // Required for inline styles in React Native
  ],
  "img-src": [
    "'self'",
    "data:",
    "blob:",
    "https:", // Allow external images (Pexels, etc.)
  ],
  "font-src": [
    "'self'",
    "data:",
  ],
  "connect-src": [
    "'self'",
    process.env.VITE_SUPABASE_URL || "",
    "https://*.supabase.co",
  ].filter(Boolean),
  "frame-ancestors": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "object-src": ["'none'"],
  "upgrade-insecure-requests": [],
};

/**
 * Generates CSP header string from directives
 */
export function generateCSP(): string {
  return Object.entries(CSP_DIRECTIVES)
    .map(([directive, values]) => {
      if (values.length === 0) {
        return directive;
      }
      return `${directive} ${values.join(' ')}`;
    })
    .join('; ');
}

/**
 * Permissions Policy
 * Controls which browser features and APIs can be used
 */
export const PERMISSIONS_POLICY = {
  camera: ['none'],           // Disable camera unless needed
  microphone: ['none'],        // Disable microphone
  geolocation: ['none'],       // Disable geolocation
  payment: ['none'],           // Disable payment APIs
  usb: ['none'],               // Disable USB access
  magnetometer: ['none'],      // Disable magnetometer
  accelerometer: ['none'],     // Disable accelerometer
  gyroscope: ['none'],         // Disable gyroscope
  'ambient-light-sensor': ['none'],
  'document-domain': ['none'],
  'encrypted-media': ['self'],
  fullscreen: ['self'],
  'picture-in-picture': ['self'],
};

/**
 * Generates Permissions-Policy header string
 */
export function generatePermissionsPolicy(): string {
  return Object.entries(PERMISSIONS_POLICY)
    .map(([feature, allowlist]) => {
      if (allowlist.length === 0 || allowlist[0] === 'none') {
        return `${feature}=()`;
      }
      if (allowlist[0] === 'self') {
        return `${feature}=(self)`;
      }
      return `${feature}=(${allowlist.join(' ')})`;
    })
    .join(', ');
}

/**
 * All security headers for the application
 */
export const SECURITY_HEADERS = {
  'Content-Security-Policy': generateCSP(),
  'Permissions-Policy': generatePermissionsPolicy(),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

/**
 * Applies security headers to a Response object
 */
export function applySecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);

  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    headers.set(key, value);
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Security headers specifically for Edge Functions
 */
export function getEdgeFunctionSecurityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  };
}
