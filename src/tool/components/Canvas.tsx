'use client';

import React from 'react';
import type {
  ToolState,
  Directive,
  UserAgentRule,
  SitemapEntry,
  UserAgentType,
  DirectiveType,
} from '../types';
import {
  USER_AGENTS,
  generateRobotsTxt,
  validateRobotsTxt,
  createRule,
  createDirective,
  createSitemap,
} from '../tool-definition';
import { isValidUrl } from '../types';

interface CanvasProps {
  state: ToolState;
  onChange?: (next: ToolState) => void;
  onSaveHistory?: (text: string) => void;
}

const inputClass =
  'mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

const selectClass =
  'mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

function ActionButton({
  children,
  onClick,
  testid,
  variant = 'default',
}: {
  children: React.ReactNode;
  onClick: () => void;
  testid?: string;
  variant?: 'default' | 'primary';
}) {
  const base =
    'inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors';
  const styles =
    variant === 'primary'
      ? 'bg-emerald-500 text-white hover:bg-emerald-600'
      : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700';
  return (
    <button type="button" onClick={onClick} data-testid={testid} className={`${base} ${styles}`}>
      {children}
    </button>
  );
}

function RuleEditor({
  rule,
  index,
  onUpdate,
  onRemove,
}: {
  rule: UserAgentRule;
  index: number;
  onUpdate: (next: UserAgentRule) => void;
  onRemove: () => void;
}) {
  const updateRule = (patch: Partial<UserAgentRule>) => onUpdate({ ...rule, ...patch });

  const updateDirective = (di: number, patch: Partial<Directive>) => {
    const nextDirectives = rule.directives.map((d: Directive, i: number) =>
      i === di ? { ...d, ...patch } : d
    );
    onUpdate({ ...rule, directives: nextDirectives });
  };

  const removeDirective = (di: number) => {
    onUpdate({
      ...rule,
      directives: rule.directives.filter((_: Directive, i: number) => i !== di),
    });
  };

  return (
    <div
      className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/50"
      data-testid={`rule-editor-${index}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Rule {index + 1}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          aria-label="Remove rule"
          data-testid={`rule-${index}-remove`}
        >
          ✗ Remove
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          User-agent
          <select
            className={selectClass}
            value={rule.userAgentType}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              const nextType = e.target.value as UserAgentType;
              updateRule({
                userAgentType: nextType,
                customUserAgent: nextType === 'custom' ? rule.customUserAgent : '',
              });
            }}
            data-testid={`rule-${index}-user-agent`}
          >
            {USER_AGENTS.map((ua: { type: UserAgentType; label: string }) => (
              <option key={ua.type} value={ua.type}>
                {ua.label}
              </option>
            ))}
            <option value="custom">Custom</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          Crawl-delay (seconds)
          <input
            type="text"
            inputMode="decimal"
            className={inputClass}
            placeholder="e.g. 10"
            value={rule.crawlDelay}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              updateRule({ crawlDelay: e.target.value })
            }
            data-testid={`rule-${index}-crawl-delay`}
          />
        </label>

        {rule.userAgentType === 'custom' ? (
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 sm:col-span-2">
            Custom user-agent token
            <input
              type="text"
              className={inputClass}
              placeholder="e.g. Slurp, DuckDuckBot"
              value={rule.customUserAgent}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateRule({ customUserAgent: e.target.value })
              }
              data-testid={`rule-${index}-custom-agent`}
            />
          </label>
        ) : null}
      </div>

      <div className="mt-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Directives
          </span>
          <ActionButton
            onClick={() =>
              onUpdate({ ...rule, directives: [...rule.directives, createDirective('disallow')] })
            }
            testid={`rule-${index}-add-directive`}
          >
            ➕ Add directive
          </ActionButton>
        </div>
        <div className="space-y-2">
          {rule.directives.map((directive: Directive, di: number) => (
            <div
              key={directive.id}
              className="flex items-start gap-2"
              data-testid={`rule-${index}-directive-${di}`}
            >
              <select
                className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                value={directive.type}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  updateDirective(di, { type: e.target.value as DirectiveType })
                }
                data-testid={`rule-${index}-directive-type-${di}`}
              >
                <option value="allow">Allow</option>
                <option value="disallow">Disallow</option>
              </select>
              <input
                type="text"
                className="flex-1 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                placeholder="/path or *"
                value={directive.path}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  updateDirective(di, { path: e.target.value })
                }
                data-testid={`rule-${index}-directive-path-${di}`}
              />
              <button
                type="button"
                onClick={() => removeDirective(di)}
                className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                aria-label="Remove directive"
                data-testid={`rule-${index}-directive-remove-${di}`}
              >
                ✗
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SitemapEditor({
  sitemap,
  index,
  onUpdate,
  onRemove,
}: {
  sitemap: SitemapEntry;
  index: number;
  onUpdate: (next: SitemapEntry) => void;
  onRemove: () => void;
}) {
  const valid = isValidUrl(sitemap.url);
  return (
    <div className="flex items-center gap-2" data-testid={`sitemap-editor-${index}`}>
      <input
        type="url"
        className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        placeholder="https://example.com/sitemap.xml"
        value={sitemap.url}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          onUpdate({ ...sitemap, url: e.target.value })
        }
        data-testid={`sitemap-${index}-url`}
      />
      {sitemap.url.trim() !== '' ? (
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
            valid
              ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
              : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
          }`}
          data-testid={`sitemap-${index}-status`}
        >
          {valid ? 'valid' : 'invalid'}
        </span>
      ) : null}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        aria-label="Remove sitemap"
        data-testid={`sitemap-${index}-remove`}
      >
        ✗
      </button>
    </div>
  );
}

export const Canvas: React.FC<CanvasProps> = ({ state, onChange }) => {
  const updateState = (next: ToolState) => onChange?.(next);

  const addRule = () => updateState({ ...state, rules: [...state.rules, createRule('wildcard')] });

  const removeRule = (index: number) => {
    const next = state.rules.filter((_: UserAgentRule, i: number) => i !== index);
    updateState({ ...state, rules: next.length > 0 ? next : [createRule('wildcard')] });
  };

  const updateRuleAt = (index: number, next: UserAgentRule) => {
    const rules = state.rules.map((r: UserAgentRule, i: number) => (i === index ? next : r));
    updateState({ ...state, rules });
  };

  const addSitemap = () =>
    updateState({ ...state, sitemaps: [...state.sitemaps, createSitemap()] });

  const removeSitemap = (index: number) => {
    updateState({
      ...state,
      sitemaps: state.sitemaps.filter((_: SitemapEntry, i: number) => i !== index),
    });
  };

  const updateSitemapAt = (index: number, next: SitemapEntry) => {
    const sitemaps = state.sitemaps.map((s: SitemapEntry, i: number) => (i === index ? next : s));
    updateState({ ...state, sitemaps });
  };

  const robotsTxt = generateRobotsTxt(state);
  const validation = validateRobotsTxt(robotsTxt);

  return (
    <div className="h-full space-y-6 overflow-y-auto p-4" data-testid="robots-canvas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">User-agent Rules</h2>
        <ActionButton onClick={addRule} testid="btn-add-rule" variant="primary">
          ➕ Add rule
        </ActionButton>
      </div>

      <div className="space-y-4">
        {state.rules.map((rule: UserAgentRule, i: number) => (
          <RuleEditor
            key={rule.id}
            rule={rule}
            index={i}
            onUpdate={(next) => updateRuleAt(i, next)}
            onRemove={() => removeRule(i)}
          />
        ))}
      </div>

      <div
        className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/50"
        data-testid="sitemap-section"
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Sitemaps</h3>
          <ActionButton onClick={addSitemap} testid="btn-add-sitemap">
            ➕ Add sitemap
          </ActionButton>
        </div>
        <div className="space-y-2">
          {state.sitemaps.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400">No sitemaps added.</p>
          ) : (
            state.sitemaps.map((sitemap: SitemapEntry, i: number) => (
              <SitemapEditor
                key={sitemap.id}
                sitemap={sitemap}
                index={i}
                onUpdate={(next) => updateSitemapAt(i, next)}
                onRemove={() => removeSitemap(i)}
              />
            ))
          )}
        </div>
      </div>

      <div
        className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/50"
        data-testid="host-section"
      >
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          Host directive (multi-domain sites)
          <input
            type="text"
            className={inputClass}
            placeholder="example.com"
            value={state.host}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              updateState({ ...state, host: e.target.value })
            }
            data-testid="input-host"
          />
        </label>
        <p className="mt-1 text-[10px] text-gray-500 dark:text-gray-400">
          Sets the preferred mirror for Yandex and other crawlers that support the Host directive.
        </p>
      </div>

      <div
        className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/50"
        data-testid="preview-section"
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Generated robots.txt
          </h3>
          <ActionButton
            onClick={() => {
              void navigator.clipboard?.writeText(robotsTxt);
            }}
            testid="btn-copy-preview"
          >
            Copy
          </ActionButton>
        </div>
        <pre
          className="overflow-x-auto rounded-md border border-gray-300 bg-gray-50 p-3 font-mono text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
          data-testid="preview-text"
        >
          {robotsTxt}
        </pre>
        {validation.valid ? (
          <p
            className="mt-2 text-[10px] font-medium text-green-600 dark:text-green-400"
            data-testid="preview-valid"
          >
            ✓ Valid robots.txt
          </p>
        ) : (
          <ul className="mt-2 space-y-0.5" data-testid="preview-errors">
            {validation.errors.map((err: string, i: number) => (
              <li key={i} className="text-[10px] text-red-600 dark:text-red-400">
                {err}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-center text-xs text-gray-500 dark:text-gray-400">
        Everything runs locally in your browser; nothing is uploaded.
      </p>
    </div>
  );
};
