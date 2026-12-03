'use client';

import React from 'react';
import { USER_AGENTS, type ToolState } from '../types';

interface SidebarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ state, onChange }) => {
  const handleClearHistory = () => {
    onChange({ ...state });
  };

  return (
    <div className="p-4 space-y-6 text-sm overflow-y-auto h-full" data-testid="robots-sidebar">
      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Quick reference</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>
            <code>User-agent: *</code> — All crawlers
          </li>
          <li>
            <code>Disallow: /path</code> — Block path
          </li>
          <li>
            <code>Allow: /path</code> — Allow path
          </li>
          <li>
            <code>Crawl-delay: N</code> — Seconds between requests
          </li>
          <li>
            <code>Sitemap: URL</code> — Sitemap location
          </li>
          <li>
            <code>Host: domain</code> — Preferred mirror (Yandex)
          </li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Common user agents</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          {USER_AGENTS.map((ua) => (
            <li key={ua.type} className="flex justify-between gap-2">
              <span>{ua.label}</span>
              <span className="text-gray-500 dark:text-gray-400">{ua.value}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Tips</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>
            Use <code>/</code> to allow everything
          </li>
          <li>Empty Disallow allows all</li>
          <li>
            Wildcards: <code>/private/*</code>
          </li>
          <li>Order matters: first match wins</li>
          <li>Test with Google&apos;s robots.txt tester</li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Your configuration</h3>
        <p className="text-xs text-gray-600 dark:text-gray-300" data-testid="sidebar-rule-count">
          {state.rules.length} rule{state.rules.length === 1 ? '' : 's'} configured
        </p>
        <p className="text-xs text-gray-600 dark:text-gray-300">
          {state.sitemaps.length} sitemap{state.sitemaps.length === 1 ? '' : 's'}
        </p>
        <p className="text-xs text-gray-600 dark:text-gray-300">Host: {state.host || '(none)'}</p>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Share & Export</h3>
        <p className="text-xs text-gray-600 dark:text-gray-300">
          Use the toolbar buttons to copy the generated robots.txt to your clipboard or download it
          as a file. Share the URL to save this configuration.
        </p>
      </div>
    </div>
  );
};
