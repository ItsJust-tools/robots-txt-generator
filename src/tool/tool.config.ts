import type { ToolConfig } from '@itsjust/core';

export const toolConfig: ToolConfig = {
  id: 'robots-txt-generator',
  name: 'Robots.txt Generator',
  description:
    'Generate robots.txt files with visual rule building for user-agent directives, allow/disallow paths, sitemap references, and crawl-delay settings.',
  version: '1.0.0',
  exportFormats: ['json'],
  features: {
    export: true,
    autoSave: true,
    undoRedo: false,
    sidebar: true,
    statusBar: false,
    darkMode: true,
  },
  theme: {
    accent: '#8b5cf6',
    accentHover: '#7c3aed',
    accentSubtle: 'rgba(139, 92, 246, 0.12)',
    brand: 'Robots.txt Generator',
    icon: '🤖',
  },
};

export default toolConfig;
