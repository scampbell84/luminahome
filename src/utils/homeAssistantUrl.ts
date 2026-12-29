export const DEFAULT_HOME_ASSISTANT_URL = 'http://homeassistant.local:8123';
export const DEFAULT_MUSIC_ASSISTANT_URL = 'http://homeassistant.local:8095';

export const HA_IFRAME_CONFIG_SNIPPET = `http:
  use_x_frame_options: false`;

export interface HomeAssistantUrlValidation {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

/**
 * Strictly validates a Home Assistant or local companion URL.
 * Only permits http: and https: protocols with a non-empty hostname so unsafe
 * schemes (javascript:, data:, file:, vbscript:) can never reach the iframe.
 */
export function validateHomeAssistantBaseUrl(rawInput: string): HomeAssistantUrlValidation {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Please enter a Home Assistant URL (for example, http://homeassistant.local:8123).',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Enter a valid URL starting with http:// or https://.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Only http:// and https:// URLs are supported.',
    };
  }

  if (!parsed.hostname) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'URL must include a hostname or IP address.',
    };
  }

  // Strip trailing slashes from pathname while preserving any optional base path
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const normalizedUrl = `${parsed.origin}${cleanPath}`;

  return {
    valid: true,
    normalizedUrl,
  };
}

/**
 * Normalizes a custom dashboard shortcut target.
 * Accepts either:
 *  - A relative Home Assistant dashboard path (e.g. "/lovelace/0", "/energy")
 *  - A full http:// or https:// URL for companion services like Music Assistant
 *    (e.g. "http://homeassistant.local:8095")
 * Rejects unsafe schemes (javascript:, data:, vbscript:) and protocol-relative "//".
 */
export function normalizeShortcutPath(rawPath: string): string {
  const trimmed = (rawPath || '').trim();
  if (!trimmed) return '/';

  // Explicitly block protocol-relative URLs
  if (trimmed.startsWith('//')) {
    return '/';
  }

  // If a scheme is present, allow strictly validated http: or https: URLs
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    const check = validateHomeAssistantBaseUrl(trimmed);
    return check.valid ? check.normalizedUrl : '/';
  }

  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Derives the default direct Music Assistant web UI URL (port 8095)
 * from the configured Home Assistant URL so Ingress 401 cookie blocks are bypassed.
 */
export function deriveMusicAssistantUrl(baseUrl: string): string {
  const check = validateHomeAssistantBaseUrl(baseUrl);
  if (!check.valid) {
    return 'http://homeassistant.local:8095';
  }
  try {
    const parsed = new URL(check.normalizedUrl);
    return `${parsed.protocol}//${parsed.hostname}:8095`;
  } catch {
    return 'http://homeassistant.local:8095';
  }
}

/**
 * Resolves the final safe iframe URL from baseUrl + optional shortcut target
 * (either a relative path on baseUrl or a validated full http/https companion URL).
 */
export function resolveHomeAssistantIframeUrl(
  baseUrl: string,
  shortcutPath?: string
): HomeAssistantUrlValidation {
  const baseCheck = validateHomeAssistantBaseUrl(baseUrl);
  if (!baseCheck.valid) {
    return baseCheck;
  }

  if (!shortcutPath || shortcutPath === '/') {
    return baseCheck;
  }

  const safeTarget = normalizeShortcutPath(shortcutPath);

  // Full validated http:// or https:// companion service URL (e.g. Music Assistant :8095)
  if (/^https?:\/\//i.test(safeTarget)) {
    return validateHomeAssistantBaseUrl(safeTarget);
  }

  try {
    const baseParsed = new URL(baseCheck.normalizedUrl);
    const resolved = new URL(safeTarget, baseParsed.origin);
    if (resolved.origin !== baseParsed.origin) {
      return baseCheck;
    }
    return {
      valid: true,
      normalizedUrl: resolved.toString(),
    };
  } catch {
    return baseCheck;
  }
}
