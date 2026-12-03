'use client';

import React from 'react';
import type { ToolState } from '../types';
import { robotsTxtTool, generateRobotsTxt } from '../tool-definition';

interface ToolbarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onClear: () => void;
  onCopy?: () => void;
  onDownload?: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  state,
  onChange,
  onClear,
  onCopy,
  onDownload,
}) => {
  const [isSaving, setIsSaving] = React.useState(false);

  const handleDownload = React.useCallback(async () => {
    setIsSaving(true);
    try {
      const content = generateRobotsTxt(state);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'robots.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsSaving(false);
    }
  }, [state]);

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generateRobotsTxt(state));
    } catch {
      // clipboard unavailable
    }
  }, [state]);

  const handleClear = React.useCallback(() => {
    onChange({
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
    });
    onClear();
  }, [onChange, onClear]);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
      data-testid="robots-toolbar"
    >
      <div className="flex items-center gap-2" role="group" aria-label="Robots.txt tool controls">
        <button
          type="button"
          onClick={handleClear}
          data-testid="btn-clear"
          className="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Reset to defaults
        </button>
        <button
          type="button"
          onClick={handleCopy}
          disabled={onCopy ? undefined : true}
          data-testid="btn-copy-preview"
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Copy preview
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={isSaving}
          data-testid="btn-download"
          className="rounded-md bg-emerald-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? 'Downloading…' : 'Download robots.txt'}
        </button>
      </div>
    </div>
  );
};
