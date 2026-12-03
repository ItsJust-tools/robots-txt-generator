import type { DeserializeResult } from '@itsjust/core';

/** User-agent rule types */
export type UserAgentType =
  | 'wildcard'
  | 'googlebot'
  | 'bingbot'
  | 'googlebot-image'
  | 'googlebot-news'
  | 'googlebot-video'
  | 'custom';

/** Directive types for robots.txt */
export type DirectiveType = 'allow' | 'disallow';

/** Individual directive entry */
export interface Directive {
  id: string;
  type: DirectiveType;
  path: string;
}

/** User-agent rule group */
export interface UserAgentRule {
  id: string;
  userAgentType: UserAgentType;
  customUserAgent: string;
  directives: Directive[];
  /** Crawl-delay in seconds, empty string means not set. */
  crawlDelay: string;
}

/** Sitemap entry */
export interface SitemapEntry {
  id: string;
  url: string;
}

/** Complete tool state */
export interface ToolState {
  rules: UserAgentRule[];
  sitemaps: SitemapEntry[];
  /** Host directive for multi-domain sites (Yandex-style). */
  host: string;
}

/** Predefined user agents offered in the UI. */
export const USER_AGENTS: { type: UserAgentType; label: string; value: string }[] = [
  { type: 'wildcard', label: '* (All crawlers)', value: '*' },
  { type: 'googlebot', label: 'Googlebot', value: 'Googlebot' },
  { type: 'bingbot', label: 'Bingbot', value: 'Bingbot' },
  { type: 'googlebot-image', label: 'Googlebot-Image', value: 'Googlebot-Image' },
  { type: 'googlebot-news', label: 'Googlebot-News', value: 'Googlebot-News' },
  { type: 'googlebot-video', label: 'Googlebot-Video', value: 'Googlebot-Video' },
];

export const VALID_USER_AGENT_TYPES: UserAgentType[] = [
  'wildcard',
  'googlebot',
  'bingbot',
  'googlebot-image',
  'googlebot-news',
  'googlebot-video',
  'custom',
];

/** Default state: a single wildcard rule with common disallow entries. */
export const DEFAULT_STATE: ToolState = {
  rules: [
    {
      id: 'rule-1',
      userAgentType: 'wildcard',
      customUserAgent: '',
      directives: [
        { id: 'd-1', type: 'allow', path: '/' },
        { id: 'd-2', type: 'disallow', path: '/private/' },
        { id: 'd-3', type: 'disallow', path: '/admin/' },
      ],
      crawlDelay: '',
    },
  ],
  sitemaps: [],
  host: '',
};

/** Generate a reasonably unique id (no external deps). */
export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).substring(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}-${time}-${rand}`;
}

/** Validate an absolute http(s) URL. */
export function isValidUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate a robots.txt path.
 * Empty paths are considered "unset" and invalid for emission, but allowed while editing.
 * A valid path is either `*` or starts with `/`.
 */
export function isValidPath(path: string): boolean {
  const trimmed = path.trim();
  if (!trimmed) return false;
  if (trimmed === '*') return true;
  // Disallow whitespace and control characters that would break serialization.
  if (/\s/.test(trimmed)) return false;
  return trimmed.startsWith('/');
}

/** Resolve the effective user-agent token for a rule. */
export function resolveUserAgent(rule: UserAgentRule): string {
  if (rule.userAgentType === 'custom') {
    return rule.customUserAgent.trim() || '*';
  }
  return USER_AGENTS.find((u) => u.type === rule.userAgentType)?.value ?? '*';
}

/** Serialize tool state into a compact JSON string for share/import. */
export function serializeState(state: ToolState): string {
  return JSON.stringify({
    rules: state.rules.map((rule) => ({
      id: rule.id,
      userAgentType: rule.userAgentType,
      customUserAgent: rule.customUserAgent,
      directives: rule.directives.map((d) => ({ id: d.id, type: d.type, path: d.path })),
      crawlDelay: rule.crawlDelay,
    })),
    sitemaps: state.sitemaps.map((s) => ({ id: s.id, url: s.url })),
    host: state.host,
  });
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function validDirectives(value: unknown): Directive[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((d): d is Record<string, unknown> => typeof d === 'object' && d !== null)
    .map((d) => ({
      id: typeof d.id === 'string' ? d.id : generateId('dir'),
      type: (d.type === 'allow' || d.type === 'disallow' ? d.type : 'disallow') as DirectiveType,
      path: typeof d.path === 'string' ? d.path : '/',
    }));
}

function validRules(value: unknown): UserAgentRule[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((r): r is Record<string, unknown> => typeof r === 'object' && r !== null)
    .map((r) => ({
      id: typeof r.id === 'string' ? r.id : generateId('rule'),
      userAgentType: VALID_USER_AGENT_TYPES.includes(r.userAgentType as UserAgentType)
        ? (r.userAgentType as UserAgentType)
        : 'wildcard',
      customUserAgent: stringOr(r.customUserAgent, ''),
      directives: validDirectives(r.directives),
      crawlDelay: stringOr(r.crawlDelay, ''),
    }));
}

function validSitemaps(value: unknown): SitemapEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
    .map((s) => ({
      id: typeof s.id === 'string' ? s.id : generateId('sitemap'),
      url: stringOr(s.url, ''),
    }));
}

/** Validate and recover tool state from an arbitrary payload. */
export function deserializeState(data: unknown): DeserializeResult<ToolState> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return {
      success: false,
      error: 'Invalid data format: expected robots.txt generator state object',
    };
  }
  const v = data as Record<string, unknown>;
  const rules = validRules(v.rules);
  const state: ToolState = {
    rules: rules.length > 0 ? rules : [{ ...DEFAULT_STATE.rules[0]! }],
    sitemaps: validSitemaps(v.sitemaps),
    host: stringOr(v.host, ''),
  };
  return { success: true, data: state };
}

/** Round-trip check used by tests and import validation. */
export function roundTrips(state: ToolState): boolean {
  try {
    const restored = deserializeState(JSON.parse(serializeState(state)));
    return restored.success && JSON.stringify(restored.data) === JSON.stringify(state);
  } catch {
    return false;
  }
}

/** Create a new user-agent rule. */
export function createRule(id?: string): UserAgentRule {
  return {
    id: id ?? generateId('rule'),
    userAgentType: 'wildcard',
    customUserAgent: '',
    directives: [],
    crawlDelay: '',
  };
}

/** Create a new directive. */
export function createDirective(id?: string): Directive {
  return {
    id: id ?? generateId('dir'),
    type: 'disallow',
    path: '/',
  };
}

/** Create a new sitemap entry. */
export function createSitemap(id?: string): SitemapEntry {
  return {
    id: id ?? generateId('sitemap'),
    url: '',
  };
}

/** Generate robots.txt content from state. */
export function generateRobotsTxt(state: ToolState): string {
  const lines: string[] = [];

  for (const rule of state.rules) {
    const userAgent = resolveUserAgent(rule);
    // Skip fully empty custom rules that have no directives and no delay.
    const hasContent =
      rule.directives.some((d) => d.path.trim() !== '') || rule.crawlDelay.trim() !== '';
    if (!hasContent) continue;

    lines.push(`User-agent: ${userAgent}`);
    for (const directive of rule.directives) {
      const path = directive.path.trim();
      if (!path) continue;
      lines.push(`${directive.type === 'allow' ? 'Allow' : 'Disallow'}: ${path}`);
    }
    const delay = Number.parseFloat(rule.crawlDelay);
    if (rule.crawlDelay.trim() !== '' && Number.isFinite(delay) && delay >= 0) {
      lines.push(`Crawl-delay: ${delay}`);
    }
    lines.push('');
  }

  if (state.host.trim()) {
    lines.push(`Host: ${state.host.trim()}`);
    lines.push('');
  }

  for (const sitemap of state.sitemaps) {
    if (sitemap.url.trim()) {
      lines.push(`Sitemap: ${sitemap.url.trim()}`);
    }
  }

  // If nothing was emitted at all, produce a valid minimal file.
  const body = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd();
  if (!body) {
    return 'User-agent: *\nDisallow:\n';
  }
  return `${body}\n`;
}

/** Validate generated robots.txt content; returns list of errors. */
export function validateRobotsTxt(content: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]?.trim() ?? '';
    if (!line || line.startsWith('#')) continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      errors.push(`Line ${i + 1}: Missing colon separator`);
      continue;
    }

    const directive = line.substring(0, colonIndex).trim().toLowerCase();
    const value = line.substring(colonIndex + 1).trim();
    const validDirectives = ['user-agent', 'allow', 'disallow', 'crawl-delay', 'host', 'sitemap'];
    if (!validDirectives.includes(directive)) {
      errors.push(`Line ${i + 1}: Unknown directive "${directive}"`);
    }
    if (
      (directive === 'allow' || directive === 'disallow') &&
      value &&
      value !== '*' &&
      !value.startsWith('/')
    ) {
      errors.push(`Line ${i + 1}: Path must start with / or be *`);
    }
    if (directive === 'crawl-delay') {
      const delay = Number.parseFloat(value);
      if (!Number.isFinite(delay) || delay < 0) {
        errors.push(`Line ${i + 1}: Crawl-delay must be a non-negative number`);
      }
    }
    if (directive === 'sitemap' && !isValidUrl(value)) {
      errors.push(`Line ${i + 1}: Sitemap must be a valid HTTP/HTTPS URL`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/** Human-readable summary of the current configuration. */
export function summaryText(state: ToolState): string {
  const ruleCount = state.rules.length;
  const sitemapCount = state.sitemaps.filter((s) => s.url.trim() !== '').length;
  const parts = [`${ruleCount} rule${ruleCount === 1 ? '' : 's'}`];
  if (sitemapCount > 0) parts.push(`${sitemapCount} sitemap${sitemapCount === 1 ? '' : 's'}`);
  if (state.host.trim()) parts.push('host set');
  return parts.join(', ');
}
