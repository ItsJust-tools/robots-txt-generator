import type { Tool } from '@itsjust/core';
import toolConfig from './tool.config';
import {
  DEFAULT_STATE,
  serializeState,
  deserializeState,
  generateRobotsTxt,
  validateRobotsTxt,
  roundTrips,
  createRule,
  createDirective,
  createSitemap,
  type ToolState,
  type UserAgentRule,
  type Directive,
  type SitemapEntry,
  type UserAgentType,
  type DirectiveType,
  USER_AGENTS,
} from './types';

/** Create a new rule with default directives. */
export function createRule(userAgentType: UserAgentType = 'wildcard'): UserAgentRule {
  return {
    id: `rule-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`,
    userAgentType,
    customUserAgent: '',
    directives: [
      { id: `dir-${Date.now().toString(36)}`, type: 'allow', path: '/' },
      { id: `dir-${Date.now().toString(36) + 1}`, type: 'disallow', path: '' },
    ],
    crawlDelay: '',
  };
}

/** Create a new directive. */
export function createDirective(type: DirectiveType = 'disallow'): Directive {
  return {
    id: `dir-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`,
    type,
    path: '',
  };
}

/** Create a new sitemap entry. */
export function createSitemap(): SitemapEntry {
  return {
    id: `sitemap-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`,
    url: '',
  };
}

/** The exported tool object for use with @itsjust/core. */
export const robotsTxtTool: Tool<ToolState> = {
  id: toolConfig.id,
  name: toolConfig.name,
  version: toolConfig.version,
  config: toolConfig,
  initialState: { ...DEFAULT_STATE },
  serialize: serializeState,
  deserialize: deserializeState,
  exporters: [{ format: 'json', loader: () => import('./exporters/json') }],
};

export {
  DEFAULT_STATE,
  serializeState,
  deserializeState,
  generateRobotsTxt,
  validateRobotsTxt,
  roundTrips,
  createRule,
  createDirective,
  createSitemap,
  USER_AGENTS,
  type UserAgentType,
  type DirectiveType,
};
export type {
  ToolState,
  UserAgentRule,
  Directive,
  SitemapEntry,
  UserAgentType,
  DirectiveType,
} from './types';
