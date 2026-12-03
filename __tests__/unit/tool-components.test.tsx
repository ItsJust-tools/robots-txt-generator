import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, type RenderResult } from '@testing-library/react';
import { Canvas } from '@/tool/components/Canvas';
import { Toolbar } from '@/tool/components/Toolbar';
import { DEFAULT_STATE } from '@/tool/types';
import type { ToolState } from '@/tool/types';

const stateWithRule = (): ToolState => ({
  ...DEFAULT_STATE,
  rules: [
    {
      id: 'r-1',
      userAgentType: 'wildcard',
      customUserAgent: '',
      directives: [{ id: 'd-1', type: 'disallow', path: '/private/' }],
      crawlDelay: '',
    },
  ],
  sitemaps: [{ id: 's-1', url: 'https://example.com/sitemap.xml' }],
  host: 'example.com',
});

/**
 * Canvas is a controlled component: the parent owns the state. This wrapper
 * mirrors real usage by re-rendering with whatever onChange emits, and records
 * every change so tests can assert on the emitted state.
 */
function renderControlledCanvas(initial: ToolState = stateWithRule()) {
  const calls: ToolState[] = [];
  function Wrapper() {
    const [state, setState] = useState<ToolState>(initial);
    const onChange = (next: ToolState) => {
      calls.push(next);
      setState(next);
    };
    return <Canvas state={state} onChange={onChange} />;
  }
  const result: RenderResult = render(<Wrapper />);
  return { calls, ...result };
}

describe('Canvas (robots.txt)', () => {
  it('renders default rules, sitemaps, host and a valid preview', () => {
    renderControlledCanvas();
    expect(screen.getByTestId('robots-canvas')).toBeInTheDocument();
    expect(screen.getByTestId('rule-editor-0')).toBeInTheDocument();
    expect(screen.getByTestId('sitemap-editor-0')).toBeInTheDocument();
    expect(screen.getByTestId('input-host')).toHaveValue('example.com');
    expect(screen.getByTestId('preview-valid')).toBeInTheDocument();
  });

  it('adds a rule on "Add rule"', () => {
    const { calls } = renderControlledCanvas();
    fireEvent.click(screen.getByTestId('btn-add-rule'));
    expect(calls).toHaveLength(1);
    expect(calls[0]?.rules).toHaveLength(2);
    expect(screen.getAllByTestId(/^rule-editor-/)).toHaveLength(2);
  });

  it('removes the last rule, falling back to a fresh wildcard rule', () => {
    const { calls } = renderControlledCanvas();
    fireEvent.click(screen.getByTestId('rule-0-remove'));
    expect(calls[0]?.rules).toHaveLength(1);
    expect(calls[0]?.rules[0]?.id).not.toBe('r-1');
  });

  it('updates crawl-delay and switches user-agent to custom, revealing the custom input', () => {
    const { calls } = renderControlledCanvas();
    fireEvent.change(screen.getByTestId('rule-0-crawl-delay'), { target: { value: '10' } });
    expect(calls.at(-1)?.rules[0]?.crawlDelay).toBe('10');

    fireEvent.change(screen.getByTestId('rule-0-user-agent'), {
      target: { value: 'custom' },
    });
    expect(calls.at(-1)?.rules[0]?.userAgentType).toBe('custom');

    // custom user-agent input now visible after re-render
    expect(screen.getByTestId('rule-0-custom-agent')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('rule-0-custom-agent'), {
      target: { value: 'Slurp' },
    });
    expect(calls.at(-1)?.rules[0]?.customUserAgent).toBe('Slurp');
  });

  it('adds, edits and removes a directive', () => {
    const { calls } = renderControlledCanvas();

    fireEvent.click(screen.getByTestId('rule-0-add-directive'));
    expect(calls.at(-1)?.rules[0]?.directives).toHaveLength(2);
    expect(screen.getByTestId('rule-0-directive-path-1')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('rule-0-directive-path-1'), {
      target: { value: '/admin/' },
    });
    expect(calls.at(-1)?.rules[0]?.directives[1]?.path).toBe('/admin/');

    fireEvent.change(screen.getByTestId('rule-0-directive-type-1'), {
      target: { value: 'allow' },
    });
    expect(calls.at(-1)?.rules[0]?.directives[1]?.type).toBe('allow');

    fireEvent.click(screen.getByTestId('rule-0-directive-remove-1'));
    expect(calls.at(-1)?.rules[0]?.directives).toHaveLength(1);
  });

  it('adds a sitemap, edits its url (valid/invalid status) and removes one', () => {
    const { calls } = renderControlledCanvas();

    fireEvent.click(screen.getByTestId('btn-add-sitemap'));
    expect(calls.at(-1)?.sitemaps).toHaveLength(2);

    fireEvent.change(screen.getByTestId('sitemap-1-url'), {
      target: { value: 'https://example.com/other.xml' },
    });
    expect(screen.getByTestId('sitemap-1-status')).toHaveTextContent('valid');

    fireEvent.change(screen.getByTestId('sitemap-1-url'), { target: { value: 'not-a-url' } });
    expect(screen.getByTestId('sitemap-1-status')).toHaveTextContent('invalid');

    fireEvent.click(screen.getByTestId('sitemap-1-remove'));
    expect(calls.at(-1)?.sitemaps).toHaveLength(1);
    expect(calls.at(-1)?.sitemaps[0]?.id).toBe('s-1');
  });

  it('updates the host directive', () => {
    const { calls } = renderControlledCanvas();
    fireEvent.change(screen.getByTestId('input-host'), { target: { value: 'site.dev' } });
    expect(calls.at(-1)?.host).toBe('site.dev');
  });

  it('shows validation errors when the generated output is invalid', () => {
    // a disallow path that does not start with "/" (and is not "*") is invalid
    const badState: ToolState = {
      rules: [
        {
          id: 'r-1',
          userAgentType: 'wildcard',
          customUserAgent: '',
          directives: [{ id: 'd-1', type: 'disallow', path: 'admin' }],
          crawlDelay: '',
        },
      ],
      sitemaps: [],
      host: '',
    };
    renderControlledCanvas(badState);
    expect(screen.getByTestId('preview-errors')).toBeInTheDocument();
  });

  it('copies the generated robots.txt when "Copy" is pressed', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText },
    });
    renderControlledCanvas();
    fireEvent.click(screen.getByTestId('btn-copy-preview'));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain('User-agent:');
  });
});

describe('Toolbar (robots.txt)', () => {
  it('resets to defaults and calls onClear', () => {
    const onChange = vi.fn();
    const onClear = vi.fn();
    render(<Toolbar state={stateWithRule()} onChange={onChange} onClear={onClear} />);
    fireEvent.click(screen.getByTestId('btn-clear'));
    expect(onClear).toHaveBeenCalledTimes(1);
    const next = onChange.mock.calls[0]?.[0] as ToolState;
    expect(next.rules[0]?.userAgentType).toBe('wildcard');
    expect(next.sitemaps).toHaveLength(0);
    expect(next.host).toBe('');
  });

  it('copies the preview text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText },
    });
    render(
      <Toolbar state={stateWithRule()} onChange={() => {}} onClear={() => {}} onCopy={() => {}} />
    );
    fireEvent.click(screen.getByTestId('btn-copy-preview'));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain('User-agent:');
  });

  it('downloads a robots.txt file', async () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const clicks: HTMLAnchorElement[] = [];
    // intercept anchor click without triggering jsdom navigation
    const origProtoClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      clicks.push(this);
    };
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    URL.revokeObjectURL = vi.fn();

    try {
      render(
        <Toolbar
          state={stateWithRule()}
          onChange={() => {}}
          onClear={() => {}}
          onCopy={() => {}}
          onDownload={() => {}}
        />
      );
      fireEvent.click(screen.getByTestId('btn-download'));
      await vi.waitFor(() => expect(clicks.length).toBeGreaterThan(0));
      expect(clicks[0]?.download).toBe('robots.txt');
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    } finally {
      HTMLAnchorElement.prototype.click = origProtoClick;
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevoke;
      vi.restoreAllMocks();
    }
  });
});
