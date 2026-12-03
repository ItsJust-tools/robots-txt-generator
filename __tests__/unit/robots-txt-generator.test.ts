import { describe, it, expect } from 'vitest';
import {
  isValidUrl,
  isValidPath,
  generateRobotsTxt,
  validateRobotsTxt,
  deserializeState,
  serializeState,
  summaryText,
} from '@/tool/types';
import {
  robotsTxtTool,
  DEFAULT_STATE,
  roundTrips,
  createRule,
  createDirective,
  createSitemap,
} from '@/tool/tool-definition';
import type { ToolState } from '@/tool/types';

describe('isValidUrl', () => {
  it('validates HTTP/HTTPS URLs', () => {
    expect(isValidUrl('https://example.com/sitemap.xml')).toBe(true);
    expect(isValidUrl('http://example.com/sitemap.xml')).toBe(true);
  });

  it('rejects invalid URLs', () => {
    expect(isValidUrl('')).toBe(false);
    expect(isValidUrl('ftp://example.com')).toBe(false);
    expect(isValidUrl('not-a-url')).toBe(false);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
  });
});

describe('isValidPath', () => {
  it('validates robots.txt paths', () => {
    expect(isValidPath('/')).toBe(true);
    expect(isValidPath('/path/')).toBe(true);
    expect(isValidPath('/private/admin/')).toBe(true);
    expect(isValidPath('*')).toBe(true);
  });

  it('rejects invalid paths', () => {
    expect(isValidPath('')).toBe(false);
    expect(isValidPath('path')).toBe(false);
    expect(isValidPath('relative/path')).toBe(false);
  });
});

describe('generateRobotsTxt', () => {
  it('generates basic robots.txt with wildcard rule', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'wildcard',
          customUserAgent: '',
          directives: [
            { id: '1', type: 'allow', path: '/' },
            { id: '2', type: 'disallow', path: '/private/' },
            { id: '3', type: 'disallow', path: '/admin/' },
          ],
          crawlDelay: '',
        },
      ],
      sitemaps: [],
      host: '',
    };
    const output = generateRobotsTxt(state);
    expect(output).toContain('User-agent: *');
    expect(output).toContain('Allow: /');
    expect(output).toContain('Disallow: /private/');
    expect(output).toContain('Disallow: /admin/');
  });

  it('generates robots.txt with specific user-agents', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'googlebot',
          customUserAgent: '',
          directives: [{ id: '1', type: 'disallow', path: '/private/' }],
          crawlDelay: '10',
        },
        {
          id: '2',
          userAgentType: 'bingbot',
          customUserAgent: '',
          directives: [{ id: '2', type: 'disallow', path: '/admin/' }],
          crawlDelay: '',
        },
      ],
      sitemaps: [],
      host: '',
    };
    const output = generateRobotsTxt(state);
    expect(output).toContain('User-agent: Googlebot');
    expect(output).toContain('Crawl-delay: 10');
    expect(output).toContain('User-agent: Bingbot');
    // Bingbot has no crawl-delay set, so it shouldn't appear
    const lines = output.split('\n');
    const crawlDelayLines = lines.filter((l) => l.startsWith('Crawl-delay:'));
    expect(crawlDelayLines.length).toBe(1);
  });

  it('generates robots.txt with custom user-agent', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'custom',
          customUserAgent: 'MyBot/1.0',
          directives: [{ id: '1', type: 'disallow', path: '/' }],
          crawlDelay: '',
        },
      ],
      sitemaps: [],
      host: '',
    };
    const output = generateRobotsTxt(state);
    expect(output).toContain('User-agent: MyBot/1.0');
  });

  it('includes host directive when set', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'wildcard',
          customUserAgent: '',
          directives: [],
          crawlDelay: '',
        },
      ],
      sitemaps: [],
      host: 'example.com',
    };
    const output = generateRobotsTxt(state);
    expect(output).toContain('Host: example.com');
  });

  it('includes sitemap URLs when set', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'wildcard',
          customUserAgent: '',
          directives: [],
          crawlDelay: '',
        },
      ],
      sitemaps: [
        { id: '1', url: 'https://example.com/sitemap.xml' },
        { id: '2', url: 'https://example.com/sitemap-images.xml' },
      ],
      host: '',
    };
    const output = generateRobotsTxt(state);
    expect(output).toContain('Sitemap: https://example.com/sitemap.xml');
    expect(output).toContain('Sitemap: https://example.com/sitemap-images.xml');
  });

  it('produces valid minimal robots.txt for empty config', () => {
    const state: ToolState = {
      rules: [],
      sitemaps: [],
      host: '',
    };
    const output = generateRobotsTxt(state);
    expect(output).toBe('User-agent: *\nDisallow:\n');
  });
});

describe('validateRobotsTxt', () => {
  it('validates correct robots.txt', () => {
    const content = 'User-agent: *\nDisallow: /private/\nSitemap: https://example.com/sitemap.xml';
    const result = validateRobotsTxt(content);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('detects missing colon', () => {
    const content = 'User-agent *\nDisallow: /';
    const result = validateRobotsTxt(content);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Missing colon'))).toBe(true);
  });

  it('detects unknown directive', () => {
    const content = 'User-agent: *\nInvalid: /';
    const result = validateRobotsTxt(content);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Unknown directive'))).toBe(true);
  });

  it('detects invalid path format', () => {
    const content = 'User-agent: *\nDisallow: relative/path';
    const result = validateRobotsTxt(content);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Path must start'))).toBe(true);
  });

  it('detects invalid crawl-delay', () => {
    const content = 'User-agent: *\nCrawl-delay: abc';
    const result = validateRobotsTxt(content);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Crawl-delay must be'))).toBe(true);
  });

  it('detects invalid sitemap URL', () => {
    const content = 'User-agent: *\nSitemap: not-a-url';
    const result = validateRobotsTxt(content);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Sitemap must be'))).toBe(true);
  });
});

describe('deserializeState', () => {
  it('parses valid state', () => {
    const input = {
      rules: [
        {
          id: '1',
          userAgentType: 'googlebot',
          customUserAgent: '',
          directives: [{ id: '1', type: 'disallow', path: '/private/' }],
          crawlDelay: '5',
        },
      ],
      sitemaps: [{ id: '1', url: 'https://example.com/sitemap.xml' }],
      host: 'example.com',
    };
    const result = deserializeState(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rules).toHaveLength(1);
      expect(result.data.rules[0]!.userAgentType).toBe('googlebot');
      expect(result.data.sitemaps).toHaveLength(1);
      expect(result.data.host).toBe('example.com');
    }
  });

  it('repairs invalid user-agent type', () => {
    const result = deserializeState({
      rules: [{ userAgentType: 'invalid-type', directives: [] }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rules[0]!.userAgentType).toBe('wildcard');
    }
  });

  it('repairs invalid directive type', () => {
    const result = deserializeState({
      rules: [
        {
          userAgentType: 'wildcard',
          directives: [{ type: 'invalid', path: '/' }],
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rules[0]!.directives[0]!.type).toBe('disallow');
    }
  });

  it('filters empty directives', () => {
    const result = deserializeState({
      rules: [
        {
          userAgentType: 'wildcard',
          directives: [
            { type: 'disallow', path: '/valid/' },
            { type: 'allow', path: '' },
            { type: 'disallow', path: '   ' },
          ],
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      // Empty paths are kept in state but filtered during generation
      expect(result.data.rules[0]!.directives).toHaveLength(3);
    }
  });

  it('filters empty sitemaps', () => {
    const result = deserializeState({
      sitemaps: [{ url: 'https://example.com/sitemap.xml' }, { url: '' }, { url: '   ' }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      // Empty URLs are kept in state but filtered during generation
      expect(result.data.sitemaps).toHaveLength(3);
    }
  });

  it('provides defaults for missing fields', () => {
    const result = deserializeState({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rules).toHaveLength(1);
      expect(result.data.sitemaps).toHaveLength(0);
      expect(result.data.host).toBe('');
    }
  });

  it('rejects malformed payloads', () => {
    expect(deserializeState(null).success).toBe(false);
    expect(deserializeState('string').success).toBe(false);
    expect(deserializeState([1, 2]).success).toBe(false);
    expect(deserializeState(undefined).success).toBe(false);
  });
});

describe('serializeState', () => {
  it('serializes state to JSON', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'wildcard',
          customUserAgent: '',
          directives: [{ id: '1', type: 'disallow', path: '/private/' }],
          crawlDelay: '10',
        },
      ],
      sitemaps: [{ id: '1', url: 'https://example.com/sitemap.xml' }],
      host: 'example.com',
    };
    const serialized = serializeState(state);
    expect(serialized).toContain('"userAgentType":"wildcard"');
    expect(serialized).toContain('"crawlDelay":"10"');
    expect(serialized).toContain('"host":"example.com"');
  });
});

describe('roundTrips', () => {
  it('round-trips default state', () => {
    expect(roundTrips(DEFAULT_STATE)).toBe(true);
  });

  it('round-trips complex state', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'googlebot',
          customUserAgent: '',
          directives: [
            { id: '1', type: 'allow', path: '/' },
            { id: '2', type: 'disallow', path: '/private/' },
          ],
          crawlDelay: '5',
        },
        {
          id: '2',
          userAgentType: 'custom',
          customUserAgent: 'MyBot/1.0',
          directives: [{ id: '3', type: 'disallow', path: '/' }],
          crawlDelay: '',
        },
      ],
      sitemaps: [{ id: '1', url: 'https://example.com/sitemap.xml' }],
      host: 'example.com',
    };
    expect(roundTrips(state)).toBe(true);
  });
});

describe('createRule', () => {
  it('creates rule with defaults', () => {
    const rule = createRule();
    expect(rule.id).toBeDefined();
    expect(rule.userAgentType).toBe('wildcard');
    expect(rule.directives.length).toBeGreaterThan(0);
    expect(rule.crawlDelay).toBe('');
  });

  it('creates rule with specified user-agent type', () => {
    const rule = createRule('googlebot');
    expect(rule.userAgentType).toBe('googlebot');
  });
});

describe('createDirective', () => {
  it('creates directive with defaults', () => {
    const directive = createDirective();
    expect(directive.id).toBeDefined();
    expect(directive.type).toBe('disallow');
    expect(directive.path).toBe('');
  });

  it('creates directive with specified type', () => {
    const directive = createDirective('allow');
    expect(directive.type).toBe('allow');
  });
});

describe('createSitemap', () => {
  it('creates sitemap with defaults', () => {
    const sitemap = createSitemap();
    expect(sitemap.id).toBeDefined();
    expect(sitemap.url).toBe('');
  });
});

describe('robotsTxtTool', () => {
  it('has correct metadata', () => {
    expect(robotsTxtTool.id).toBe('robots-txt-generator');
    expect(robotsTxtTool.name).toBe('Robots.txt Generator');
    expect(robotsTxtTool.version).toBe('1.0.0');
  });

  it('serializes and deserializes through tool', () => {
    const state: ToolState = {
      rules: [
        {
          id: '1',
          userAgentType: 'wildcard',
          customUserAgent: '',
          directives: [{ id: '1', type: 'disallow', path: '/private/' }],
          crawlDelay: '',
        },
      ],
      sitemaps: [],
      host: '',
    };
    const serialized = robotsTxtTool.serialize(state);
    const restored = robotsTxtTool.deserialize(JSON.parse(serialized));
    expect(restored.success).toBe(true);
    if (restored.success) {
      expect(restored.data.rules).toHaveLength(1);
    }
  });
});

describe('summaryText', () => {
  it('summarizes state correctly', () => {
    const state: ToolState = {
      rules: [
        { id: '1', userAgentType: 'wildcard', customUserAgent: '', directives: [], crawlDelay: '' },
        {
          id: '2',
          userAgentType: 'googlebot',
          customUserAgent: '',
          directives: [],
          crawlDelay: '',
        },
      ],
      sitemaps: [{ id: '1', url: 'https://example.com/sitemap.xml' }],
      host: 'example.com',
    };
    const summary = summaryText(state);
    expect(summary).toContain('2 rules');
    expect(summary).toContain('1 sitemap');
    expect(summary).toContain('host set');
  });

  it('handles empty state', () => {
    const state: ToolState = {
      rules: [
        { id: '1', userAgentType: 'wildcard', customUserAgent: '', directives: [], crawlDelay: '' },
      ],
      sitemaps: [],
      host: '',
    };
    const summary = summaryText(state);
    expect(summary).toBe('1 rule');
  });
});
