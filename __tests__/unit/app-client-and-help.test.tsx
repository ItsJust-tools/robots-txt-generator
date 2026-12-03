import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();
const mockToolbarActions = { canUndo: true, canRedo: true, onUndo: vi.fn(), onRedo: vi.fn() };

vi.mock('@itsjust/core', () => ({
  ToolShell: ({ toolbar, sidebar, canvas, statusBar }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
    </div>
  ),
  ImportExport: ({ onShare }: { onShare?: () => void }) => (
    <button type="button" onClick={onShare}>
      trigger-share
    </button>
  ),
  useTool: () => ({
    state: {
      data: {
        rules: [
          {
            id: '1',
            userAgentType: 'wildcard',
            customUserAgent: '',
            directives: [
              { id: '1', type: 'allow', path: '/' },
              { id: '2', type: 'disallow', path: '/private/' },
            ],
            crawlDelay: '',
          },
        ],
        sitemaps: [],
        host: '',
      },
      setData: mockSetData,
      isDirty: false,
      lastSaved: 'just now',
    },
    toast: mockToast,
    supportedFormats: ['txt'],
    handleExport: mockHandleExport,
    importFromFile: mockImport,
    isImporting: false,
    toolbarActions: mockToolbarActions,
  }),
}));

vi.mock('@/tool', () => ({
  toolConfig: {
    id: 'robots-txt-generator',
    name: 'Robots.txt Generator',
    version: '1.0.0',
    features: { sidebar: true },
    theme: { brand: 'Robots.txt Generator' },
  },
  templateBaseVersion: '1.1.0',
  Canvas: ({ state }: { state: { rules?: Array<{ userAgentType?: string }> } }) => (
    <div>canvas:{String(state.rules?.[0]?.userAgentType || 'wildcard')}</div>
  ),
  Toolbar: () => <div>toolbar</div>,
  Sidebar: () => <div>sidebar</div>,
  summaryText: () => 'summary',
}));

vi.mock('@/tool/tool-definition', () => ({
  robotsTxtTool: {
    serialize: (state: unknown) => JSON.stringify(state),
    deserialize: () => ({
      success: true,
      data: {
        rules: [
          {
            id: '1',
            userAgentType: 'wildcard',
            customUserAgent: '',
            directives: [
              { id: '1', type: 'allow', path: '/' },
              { id: '2', type: 'disallow', path: '/private/' },
            ],
            crawlDelay: '',
          },
        ],
        sitemaps: [],
        host: '',
      },
    }),
  },
}));

describe('app client and help page', () => {
  beforeEach(() => {
    mockSetData.mockReset();
    mockToast.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    Object.defineProperty(navigator, 'share', {
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    window.history.replaceState(null, '', 'http://localhost:3000/?state=e30%3D');
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('handles share flow in tool client', async () => {
    render(<ToolClient />);

    expect(screen.getByText('toolbar')).toBeInTheDocument();
    fireEvent.click(screen.getByText('trigger-share'));

    expect(mockToast).toHaveBeenCalled();
  });

  it('loads valid state from a shared URL on mount', async () => {
    const { compressToEncodedURIComponent } = await import('lz-string');
    const payload = compressToEncodedURIComponent(
      JSON.stringify({ rules: [], sitemaps: [], host: '' })
    );
    window.history.replaceState(
      null,
      '',
      `http://localhost:3000/?state=${encodeURIComponent(payload)}`
    );
    mockToast.mockReset();
    render(<ToolClient />);

    await vi.waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith('Loaded state from shared URL', 'success')
    );
    expect(mockSetData).toHaveBeenCalled();
  });

  it('shows an error toast for an invalid shared URL on mount', () => {
    window.history.replaceState(null, '', 'http://localhost:3000/?state=e30%3D');
    mockToast.mockReset();
    render(<ToolClient />);

    expect(mockToast).toHaveBeenCalledWith('Invalid shared URL', 'error');
  });
});
