import { Blob } from 'buffer';
import { readFileSync } from 'fs';
import { basename } from 'path';
import { getConfigFilePath, setting } from './config.js';
import type {
  CreateTranslationParams,
  CreateTranslationResponse,
  DocSearchRequest,
  DocSearchResponse,
  StopTranslationResponse,
  SupprAPIResponse,
  TranslationListResponse,
  TranslationTask,
} from './types.js';

export type ApiKeyProvider = string | (() => string | undefined);

export interface SupprClientOptions {
  baseURL?: string;
  fetchImpl?: typeof fetch;
}

export const MISSING_API_KEY_MESSAGE =
  'SUPPR_API_KEY is not configured. Create a key at https://suppr.wilddata.cn/api-keys and pass it via SUPPR_API_KEY or save it once to ~/.config/suppr/.env (chmod 600).';

/**
 * Suppr Open API Client
 */
export class SupprClient {
  private readonly baseURL: string;
  private readonly apiKeyProvider: () => string | undefined;
  private readonly fetchImpl: typeof fetch;

  constructor(apiKey?: ApiKeyProvider, options: SupprClientOptions = {}) {
    if (typeof apiKey === 'function') {
      this.apiKeyProvider = apiKey;
    } else if (typeof apiKey === 'string') {
      const trimmed = apiKey.trim();
      if (!trimmed) {
        throw new Error('API key is required');
      }
      this.apiKeyProvider = () => trimmed;
    } else {
      this.apiKeyProvider = () => setting('SUPPR_API_KEY');
    }

    const configuredBase =
      options.baseURL ?? setting('SUPPR_BASE_URL') ?? 'https://api.suppr.wilddata.cn';
    this.baseURL = configuredBase.replace(/\/+$/, '');
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private requireApiKey(): string {
    const key = this.apiKeyProvider()?.trim();
    if (!key) {
      throw new Error(
        `${MISSING_API_KEY_MESSAGE} (checked SUPPR_API_KEY and ${getConfigFilePath()})`
      );
    }
    return key;
  }

  private async unwrapResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      const detail = errorText ? ` ${errorText}` : '';
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}.${detail}`.trim()
      );
    }

    const result = (await response.json()) as SupprAPIResponse<T>;
    if (result.code !== 0) {
      throw new Error(
        result.msg
          ? `${result.msg} (code: ${result.code})`
          : `API business error (code: ${result.code})`
      );
    }
    return result.data;
  }

  /**
   * 文献语义检索
   */
  async searchDocuments(params: DocSearchRequest): Promise<DocSearchResponse> {
    const cleanQuery = params.query?.trim();
    if (!cleanQuery) {
      throw new Error('query is required');
    }
    const rawMode = params.search_mode?.trim();
    let normalizedMode: 'basic' | 'deep' | undefined;
    if (rawMode) {
      const lower = rawMode.toLowerCase();
      if (lower !== 'basic' && lower !== 'deep') {
        throw new Error('search_mode must be "basic" or "deep"');
      }
      normalizedMode = lower;
    }

    const apiKey = this.requireApiKey();
    const payload: Record<string, unknown> = {
      ...params,
      query: cleanQuery,
    };
    if (normalizedMode) {
      payload.search_mode = normalizedMode;
    } else {
      delete payload.search_mode;
    }
    // Deep mode always enables AI relevance filtering on the server.
    if (normalizedMode === 'deep') {
      payload.auto_select = true;
    }

    const response = await this.fetchImpl(
      `${this.baseURL}/v1/docs/semantic_search`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      }
    );

    return this.unwrapResponse<DocSearchResponse>(response);
  }

  /**
   * 创建文档翻译任务（支持本地文件上传与远程 URL）
   */
  async createTranslation(
    params: CreateTranslationParams
  ): Promise<CreateTranslationResponse> {
    const filePath = params.file_path?.trim();
    const fileUrl = params.file_url?.trim();
    const fileName = params.file_name?.trim();
    const fromLang = params.from_lang?.trim();
    const toLang = params.to_lang?.trim();

    if (!filePath && !fileUrl) {
      throw new Error('Either file_path or file_url must be provided');
    }
    if (filePath && fileUrl) {
      throw new Error('Provide either file_path or file_url, not both');
    }
    if (!toLang) {
      throw new Error('to_lang is required');
    }

    const apiKey = this.requireApiKey();

    if (filePath) {
      const formData = new FormData();
      const fileBuffer = readFileSync(filePath);
      const blob = new Blob([fileBuffer]);
      const uploadName = fileName || basename(filePath);
      formData.append('file', blob, uploadName);
      if (fileName) {
        formData.append('file_name', fileName);
      }
      if (fromLang) {
        formData.append('from_lang', fromLang);
      }
      formData.append('to_lang', toLang);
      if (typeof params.optimize_math_formula === 'boolean') {
        formData.append(
          'optimize_math_formula',
          String(params.optimize_math_formula)
        );
      }
      if (typeof params.keep_entity_consistency === 'boolean') {
        formData.append(
          'keep_entity_consistency',
          String(params.keep_entity_consistency)
        );
      }

      const response = await this.fetchImpl(`${this.baseURL}/v1/translations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: formData,
      });

      return this.unwrapResponse<CreateTranslationResponse>(response);
    }

    const jsonBody: Record<string, unknown> = {
      file_url: fileUrl,
      to_lang: toLang,
    };
    if (fileName) {
      jsonBody.file_name = fileName;
    }
    if (fromLang) {
      jsonBody.from_lang = fromLang;
    }
    if (typeof params.optimize_math_formula === 'boolean') {
      jsonBody.optimize_math_formula = params.optimize_math_formula;
    }
    if (typeof params.keep_entity_consistency === 'boolean') {
      jsonBody.keep_entity_consistency = params.keep_entity_consistency;
    }

    const response = await this.fetchImpl(`${this.baseURL}/v1/translations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(jsonBody),
    });

    return this.unwrapResponse<CreateTranslationResponse>(response);
  }

  /**
   * 获取单个翻译任务详情
   */
  async getTranslation(taskId: string): Promise<TranslationTask> {
    const cleanTaskId = taskId?.trim();
    if (!cleanTaskId) {
      throw new Error('task_id is required');
    }

    const apiKey = this.requireApiKey();
    const response = await this.fetchImpl(
      `${this.baseURL}/v1/translations/${encodeURIComponent(cleanTaskId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    return this.unwrapResponse<TranslationTask>(response);
  }

  /**
   * 分页获取翻译任务列表
   */
  async listTranslations(params?: {
    offset?: number;
    limit?: number;
  }): Promise<TranslationListResponse> {
    const apiKey = this.requireApiKey();
    const searchParams = new URLSearchParams();
    if (params?.offset !== undefined) {
      searchParams.append('offset', String(params.offset));
    }
    if (params?.limit !== undefined) {
      searchParams.append('limit', String(params.limit));
    }

    const queryString = searchParams.toString();
    const url = `${this.baseURL}/v1/translations${
      queryString ? `?${queryString}` : ''
    }`;

    const response = await this.fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    return this.unwrapResponse<TranslationListResponse>(response);
  }

  /**
   * 停止正在进行的翻译任务并退还积分
   */
  async stopTranslation(
    taskId: string,
    reason?: string
  ): Promise<StopTranslationResponse> {
    const cleanTaskId = taskId?.trim();
    if (!cleanTaskId) {
      throw new Error('task_id is required');
    }

    const apiKey = this.requireApiKey();
    const searchParams = new URLSearchParams();
    const cleanReason = reason?.trim();
    if (cleanReason) {
      searchParams.append('reason', cleanReason);
    }
    const queryString = searchParams.toString();
    const url = `${this.baseURL}/v1/translations/${encodeURIComponent(
      cleanTaskId
    )}/stop${queryString ? `?${queryString}` : ''}`;

    const response = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    return this.unwrapResponse<StopTranslationResponse>(response);
  }
}
