export const DEFAULT_HOME_ASSISTANT_URL = 'http://homeassistant.local:8123';

export const HA_IFRAME_CONFIG_SNIPPET = `http:
  use_x_frame_options: false`;

export interface HomeAssistantUrlValidation {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

/**
 * Strictly validates a Home Assistant base URL.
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
 * Normalizes a custom dashboard shortcut path so it always stays strictly on
 * the configured Home Assistant origin (blocking protocol-relative // or foreign URLs).
 */
export function normalizeShortcutPath(rawPath: string): string {
  const trimmed = (rawPath || '').trim();
  if (!trimmed) return '/';

  // Reject protocol-relative or full external URLs by extracting only a safe path
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) || trimmed.startsWith('//')) {
    return '/';
  }

  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Resolves the final safe iframe URL from baseUrl + optional relative shortcut path.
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

  const safePath = normalizeShortcutPath(shortcutPath);
  try {
    const baseParsed = new URL(baseCheck.normalizedUrl);
    const resolved = new URL(safePath, baseParsed.origin);
    // Guarantee the resolved URL stayed on the exact same Home Assistant origin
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
