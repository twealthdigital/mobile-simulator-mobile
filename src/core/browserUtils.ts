import {
  BrowserTab,
  NormalizedNavigation,
  SearchEngineId,
  UserAgentMode,
} from './browserTypes';

export const DEFAULT_HOME_URL = 'sim://home';

export const IPHONE_SAFARI_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1';

export const DESKTOP_CHROME_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export function getUserAgentString(mode: UserAgentMode): string {
  return mode === 'desktop' ? DESKTOP_CHROME_USER_AGENT : IPHONE_SAFARI_USER_AGENT;
}

const UNSAFE_PROTOCOL_RE = /^(javascript|data|vbscript|file):/i;
const EXTERNAL_SCHEME_RE = /^(tel|mailto|sms|geo):/i;
const LOCALHOST_RE = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/.*)?$/i;
const HAS_PROTOCOL_RE = /^https?:\/\//i;
const BUILTIN_PROTOCOL_RE = /^sim:\/\/[a-z0-9-]+(\?.*)?$/i;
const DOMAIN_LIKE_RE = /^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i;

export function buildSearchUrl(query: string, engine: SearchEngineId = 'live'): string {
  const encoded = encodeURIComponent(query.trim());
  switch (engine) {
    case 'duckduckgo':
      return `https://duckduckgo.com/?q=${encoded}`;
    case 'google':
      return `https://www.google.com/search?q=${encoded}`;
    case 'bing':
      return `https://www.bing.com/search?q=${encoded}`;
    case 'live':
    default:
      return `sim://search?q=${encoded}`;
  }
}

export function normalizeUrlInput(
  rawInput: string,
  options: { searchEngine?: SearchEngineId } = {}
): NormalizedNavigation {
  const trimmed = rawInput.trim();
  const searchEngine = options.searchEngine ?? 'live';

  if (!trimmed) {
    return {
      url: DEFAULT_HOME_URL,
      displayHost: 'Search or enter website',
      isSearch: false,
      isLocalhost: false,
      isBuiltin: true,
      isExternalScheme: false,
    };
  }

  if (UNSAFE_PROTOCOL_RE.test(trimmed)) {
    return {
      url: '',
      displayHost: 'Blocked URL',
      isSearch: false,
      isLocalhost: false,
      isBuiltin: false,
      isExternalScheme: false,
      error:
        'Blocked unsafe protocol. Only http, https, localhost, and built-in pages are permitted.',
    };
  }

  if (EXTERNAL_SCHEME_RE.test(trimmed)) {
    return {
      url: trimmed,
      displayHost: trimmed.split(':')[0].toUpperCase(),
      isSearch: false,
      isLocalhost: false,
      isBuiltin: false,
      isExternalScheme: true,
    };
  }

  if (BUILTIN_PROTOCOL_RE.test(trimmed)) {
    const lowerUrl = trimmed.toLowerCase().startsWith('sim://search')
      ? `sim://search${trimmed.slice('sim://search'.length)}`
      : trimmed.toLowerCase();
    return {
      url: lowerUrl,
      displayHost: formatDisplayHost(lowerUrl),
      isSearch: lowerUrl.startsWith('sim://search'),
      isLocalhost: false,
      isBuiltin: true,
      isExternalScheme: false,
    };
  }

  if (HAS_PROTOCOL_RE.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const isLocalhost =
        parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname === '::1';
      return {
        url: parsed.toString(),
        displayHost: formatDisplayHost(parsed.toString()),
        isSearch: false,
        isLocalhost,
        isBuiltin: false,
        isExternalScheme: false,
      };
    } catch {
      return {
        url: '',
        displayHost: 'Invalid URL',
        isSearch: false,
        isLocalhost: false,
        isBuiltin: false,
        isExternalScheme: false,
        error: 'The address entered is not a valid URL.',
      };
    }
  }

  if (LOCALHOST_RE.test(trimmed)) {
    const url = `http://${trimmed}`;
    return {
      url,
      displayHost: formatDisplayHost(url),
      isSearch: false,
      isLocalhost: true,
      isBuiltin: false,
      isExternalScheme: false,
    };
  }

  if (!trimmed.includes(' ') && DOMAIN_LIKE_RE.test(trimmed)) {
    const url = `https://${trimmed}`;
    return {
      url,
      displayHost: formatDisplayHost(url),
      isSearch: false,
      isLocalhost: false,
      isBuiltin: false,
      isExternalScheme: false,
    };
  }

  const searchUrl = buildSearchUrl(trimmed, searchEngine);
  return {
    url: searchUrl,
    displayHost: trimmed,
    isSearch: true,
    isLocalhost: false,
    isBuiltin: searchUrl.startsWith('sim://'),
    isExternalScheme: false,
  };
}

export function formatDisplayHost(url: string): string {
  if (url === DEFAULT_HOME_URL) return 'Start Page';
  if (url.startsWith('sim://search')) {
    const qIdx = url.indexOf('?q=');
    if (qIdx !== -1) {
      return decodeURIComponent(url.slice(qIdx + 3));
    }
    return 'Search';
  }
  if (url === 'sim://lab') return 'Touch & Input Lab';
  if (url === 'sim://shop') return 'Titanium Studio';
  if (url === 'sim://notes') return 'Liquid Notes';
  if (url === 'sim://repo') return 'Expo & Build Config';
  if (url.startsWith('sim://')) return url.replace('sim://', '');

  try {
    const parsed = new URL(url);
    if (
      (parsed.hostname.includes('duckduckgo.com') ||
        parsed.hostname.includes('google.com') ||
        parsed.hostname.includes('bing.com')) &&
      parsed.searchParams.get('q')
    ) {
      return parsed.searchParams.get('q') || 'Search';
    }
    const host = parsed.hostname.replace(/^www\./, '');
    return parsed.port ? `${host}:${parsed.port}` : host;
  } catch {
    return url;
  }
}

export function canTabGoBack(tab: BrowserTab): boolean {
  return tab.historyIndex > 0 || tab.webCanGoBack;
}

export function canTabGoForward(tab: BrowserTab): boolean {
  return tab.historyIndex < tab.history.length - 1 || tab.webCanGoForward;
}

function parseRgbChannels(cssColor: string): [number, number, number, number] | null {
  const trimmed = cssColor.trim().toLowerCase();
  if (!trimmed || trimmed === 'transparent') return null;

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([0-9.]+))?\s*\)$/
  );
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1]));
    const g = Math.min(255, Number(rgbMatch[2]));
    const b = Math.min(255, Number(rgbMatch[3]));
    const a = rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1;
    return [r, g, b, Number.isFinite(a) ? a : 1];
  }

  const hexMatch = trimmed.match(/^#([0-9a-f]{6})$/i);
  if (hexMatch) {
    const hex = hexMatch[1];
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
      1,
    ];
  }
  return null;
}

export function isOpaqueCssColor(cssColor: string): boolean {
  const channels = parseRgbChannels(cssColor);
  if (!channels) return false;
  return channels[3] >= 0.2;
}

export function isLightCssColor(cssColor: string): boolean {
  const channels = parseRgbChannels(cssColor);
  if (!channels) return false;
  const [r, g, b] = channels;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.56;
}

export function resolveNearestScreenBg(
  candidates: string[],
  fallback = '#07080c'
): { color: string; isLight: boolean } {
  for (const candidate of candidates) {
    if (isOpaqueCssColor(candidate)) {
      const channels = parseRgbChannels(candidate)!;
      const solid = `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
      return { color: solid, isLight: isLightCssColor(solid) };
    }
  }
  return { color: fallback, isLight: isLightCssColor(fallback) };
}

export interface ScrollChromeState {
  hidden: boolean;
  lastScrollTop: number;
  accumulatedDelta: number;
  cooldownUntil: number;
}

export function createScrollChromeState(): ScrollChromeState {
  return {
    hidden: false,
    lastScrollTop: 0,
    accumulatedDelta: 0,
    cooldownUntil: 0,
  };
}

export function stepScrollChromeState(
  prev: ScrollChromeState,
  currentScrollTop: number,
  nowMs: number,
  options: { lockVisible?: boolean } = {}
): ScrollChromeState {
  const clampedTop = Math.max(0, currentScrollTop);

  if (options.lockVisible) {
    return {
      hidden: false,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: prev.cooldownUntil,
    };
  }

  if (nowMs < prev.cooldownUntil) {
    return {
      ...prev,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
    };
  }

  const delta = clampedTop - prev.lastScrollTop;

  if (clampedTop <= 4 && prev.hidden) {
    return {
      hidden: false,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: nowMs + 340,
    };
  }

  const sameDirection =
    (prev.accumulatedDelta >= 0 && delta >= 0) ||
    (prev.accumulatedDelta <= 0 && delta <= 0);
  const nextAccum = sameDirection ? prev.accumulatedDelta + delta : delta;

  if (!prev.hidden && nextAccum > 18 && clampedTop > 12) {
    return {
      hidden: true,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: nowMs + 340,
    };
  }

  if (prev.hidden && nextAccum < -14) {
    return {
      hidden: false,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: nowMs + 340,
    };
  }

  return {
    ...prev,
    lastScrollTop: clampedTop,
    accumulatedDelta: nextAccum,
  };
}
