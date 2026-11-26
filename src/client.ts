import { Blob } from 'buffer';
import { readFileSync } from 'fs';
import { basename } from 'path';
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

export interface SupprClientOptions {
  baseURL?: string;
  fetchImpl?: typeof fetch;
}

/**
 * Suppr Open API Client
 */
export class SupprClient {
  private readonly baseURL: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;

  constructor(apiKey: string, options: SupprClientOptions = {}) {
    const trimmedKey = apiKey?.trim();
    if (!trimmedKey) {
      throw new Error('API key is required');
    }
    this.apiKey = trimmedKey;
    this.baseURL = (options.baseURL ?? 'https://api.suppr.wilddata.cn').replace(
      /\/+$/,
      ''
    );
    this.fetchImpl = options.fetchImpl ?? fetch;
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
          Authorization: `Bearer ${this.apiKey}`,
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
        Authorization: `Bearer ${this.apiKey}`,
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

    const response = await this.fetchImpl(
      `${this.baseURL}/v1/translations/${encodeURIComponent(cleanTaskId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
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
        Authorization: `Bearer ${this.apiKey}`,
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
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    return this.unwrapResponse<StopTranslationResponse>(response);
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

    const payload: Record<string, unknown> = {
      ...params,
      query: cleanQuery,
    };
    if (normalizedMode) {
      payload.search_mode = normalizedMode;
    } else {
      delete payload.search_mode;
    }

    const response = await this.fetchImpl(
      `${this.baseURL}/v1/docs/semantic_search`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(payload),
      }
    );

    return this.unwrapResponse<DocSearchResponse>(response);
  }
}
