import type { Exporter, ExportOptions, ExportResult } from '@itsjust/core';
import { sanitizeFilename } from '@itsjust/core';

/**
 * JSON exporter for robots.txt generator.
 * Exports the tool state as JSON for import/sharing.
 */
export const jsonExporter: Exporter = {
  format: 'json',

  export: async (
    _element: HTMLElement,
    _options: ExportOptions,
    stateSerializer?: () => string
  ): Promise<ExportResult> => {
    try {
      const data = stateSerializer ? stateSerializer() : '{}';
      return {
        success: true,
        data,
        filename: sanitizeFilename(`robots-txt-${Date.now()}.json`),
        format: 'json',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        filename: sanitizeFilename(`robots-txt-${Date.now()}.json`),
        format: 'json',
        error: error instanceof Error ? error.message : 'JSON export failed',
      };
    }
  },
};

export default jsonExporter;
