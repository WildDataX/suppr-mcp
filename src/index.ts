import { realpathSync } from 'fs';
import { fileURLToPath } from 'url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { SupprClient } from './client.js';
import { getConfigFilePath, setting } from './config.js';

// Export client, config helpers, and types for direct programmatic usage
export { SupprClient, MISSING_API_KEY_MESSAGE } from './client.js';
export { getConfigFilePath, setting } from './config.js';
export type * from './types.js';

export const SERVER_VERSION = '1.3.0';

function toToolSuccess(payload: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function toToolError(error: unknown) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  return {
    content: [
      {
        type: 'text' as const,
        text: `Error: ${errorMessage}`,
      },
    ],
    isError: true,
  };
}

/**
 * Create and configure a Suppr MCP server instance bound to a SupprClient.
 */
export function createSupprMcpServer(supprClient: SupprClient): McpServer {
  const server = new McpServer({
    name: 'suppr-mcp',
    version: SERVER_VERSION,
  });

  server.registerTool(
    'search_documents',
    {
      title: 'Search Academic Literature',
      description:
        'AI-driven semantic search for PubMed and scholarly literature using Chinese or English natural language queries. Returns real, verifiable metadata (PMID, DOI, abstract, journal, impact factor, citations).',
      inputSchema: {
        query: z
          .string()
          .describe(
            'Natural language research question in Chinese or English, e.g., "GLP-1 receptor agonist heart failure clinical trials"'
          ),
        topk: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe(
            'Candidate recall limit (1-100, default: 20); returns up to topk relevant papers after AI filtering'
          ),
        return_doc_keys: z
          .array(z.string())
          .optional()
          .describe(
            'Specific metadata fields to return, e.g., ["title", "abstract", "doi", "pmid", "publication", "pub_year", "impact_factor", "cited_by_num", "link"]'
          ),
        auto_select: z
          .boolean()
          .optional()
          .describe(
            'Enable AI relevance filtering (default: true; configurable only in basic mode, fixed enabled in deep mode)'
          ),
        search_mode: z
          .enum(['basic', 'deep'])
          .optional()
          .describe(
            'Search mode: "basic" (standard semantic search, default, costs 5 + ceil(0.25 * topk) credits, or 5 credits if auto_select=false) or "deep" (multi-perspective deep retrieval, costs 15 + ceil(0.5 * topk) credits)'
          ),
      },
    },
    async ({ query, topk, return_doc_keys, auto_select, search_mode }) => {
      try {
        const result = await supprClient.searchDocuments({
          query,
          topk,
          return_doc_keys,
          auto_select,
          search_mode,
        });
        return toToolSuccess(result);
      } catch (error) {
        return toToolError(error);
      }
    }
  );

  server.registerTool(
    'create_translation',
    {
      title: 'Create Translation Task',
      description:
        'Create a layout-preserving document translation task via local file_path or remote file_url. Supports PDF (including automatic OCR translation for scanned PDFs), DOCX, XLSX, PPTX, TXT, and HTML up to 300MB.',
      inputSchema: {
        file_path: z
          .string()
          .optional()
          .describe(
            'Local file path to translate (mutually exclusive with file_url)'
          ),
        file_url: z
          .string()
          .optional()
          .describe(
            'Public document URL to translate (mutually exclusive with file_path)'
          ),
        file_name: z
          .string()
          .optional()
          .describe('Optional custom source file name (e.g., paper.pdf)'),
        from_lang: z
          .string()
          .optional()
          .describe(
            'Source language code (optional, defaults to auto-detection)'
          ),
        to_lang: z
          .string()
          .describe(
            'Target language code (required), e.g., zh-cn, zh-tw, en, ja, ko'
          ),
        optimize_math_formula: z
          .boolean()
          .optional()
          .describe(
            'Optimize math formulas for text-layer PDFs (default: false; +10 credits/page; ignored without charge on scanned PDFs)'
          ),
        keep_entity_consistency: z
          .boolean()
          .optional()
          .describe(
            'Keep terminology and proper-noun translation consistent across the full document (default: false)'
          ),
      },
    },
    async ({
      file_path,
      file_url,
      file_name,
      from_lang,
      to_lang,
      optimize_math_formula,
      keep_entity_consistency,
    }) => {
      try {
        const result = await supprClient.createTranslation({
          file_path,
          file_url,
          file_name,
          from_lang,
          to_lang,
          optimize_math_formula,
          keep_entity_consistency,
        });
        return toToolSuccess(result);
      } catch (error) {
        return toToolError(error);
      }
    }
  );

  server.registerTool(
    'get_translation',
    {
      title: 'Get Translation Status',
      description:
        'Get translation task status, progress (0-1), and translated document download URL (target_file_url).',
      inputSchema: {
        task_id: z.string().describe('Translation task ID'),
      },
    },
    async ({ task_id }) => {
      try {
        const result = await supprClient.getTranslation(task_id);
        return toToolSuccess(result);
      } catch (error) {
        return toToolError(error);
      }
    }
  );

  server.registerTool(
    'list_translations',
    {
      title: 'List Translation Tasks',
      description:
        'List historical translation tasks for the current API key with pagination.',
      inputSchema: {
        offset: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe('Pagination offset (default: 0)'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe('Results per page, 1-100 (default: 20)'),
      },
    },
    async ({ offset, limit }) => {
      try {
        const result = await supprClient.listTranslations({ offset, limit });
        return toToolSuccess(result);
      } catch (error) {
        return toToolError(error);
      }
    }
  );

  server.registerTool(
    'stop_translation',
    {
      title: 'Stop Translation Task',
      description:
        'Stop a queued or running translation task and automatically refund reserved credits.',
      inputSchema: {
        task_id: z.string().describe('Translation task ID to stop'),
        reason: z
          .string()
          .optional()
          .describe('Optional reason for stopping the task'),
      },
    },
    async ({ task_id, reason }) => {
      try {
        const result = await supprClient.stopTranslation(task_id, reason);
        return toToolSuccess(result);
      } catch (error) {
        return toToolError(error);
      }
    }
  );

  return server;
}

function isDirectExecution(): boolean {
  if (!process.argv[1]) {
    return false;
  }
  try {
    return (
      realpathSync(process.argv[1]) ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return process.argv[1].endsWith('index.js');
  }
}

async function main() {
  // Start cleanly even when SUPPR_API_KEY is not set yet so MCP clients can
  // connect and discover tools; each tool resolves SUPPR_API_KEY lazily from
  // env or ~/.config/suppr/.env when called.
  const supprClient = new SupprClient(() => setting('SUPPR_API_KEY'));
  const server = createSupprMcpServer(supprClient);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`Suppr MCP Server v${SERVER_VERSION} running on stdio`);
}

if (isDirectExecution()) {
  main().catch((error) => {
    console.error('Server error:', error);
    process.exit(1);
  });
}
