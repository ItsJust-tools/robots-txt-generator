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