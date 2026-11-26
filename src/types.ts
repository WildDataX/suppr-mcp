/**
 * Suppr API Types
 */

export type TranslationTaskStatus =
  | 'INIT'
  | 'PROGRESS'
  | 'DONE'
  | 'STOPPING'
  | 'STOPPED'
  | 'ERROR'
  | (string & {});

export interface TranslationTask {
  task_id: string;
  status: TranslationTaskStatus;
  progress: number;
  consumed_point: number;
  source_file_name?: string;
  source_file_url?: string;
  target_file_url?: string;
  source_lang: string;
  target_lang: string;
  error_msg?: string | null;
  optimize_math_formula: boolean;
  keep_entity_consistency?: boolean;
}

export interface TranslationListResponse {
  total: number;
  offset: number;
  limit: number;
  list: TranslationTask[];
}

export interface CreateTranslationParams {
  file_path?: string;
  file_url?: string;
  file_name?: string;
  from_lang?: string;
  to_lang: string;
  optimize_math_formula?: boolean;
  keep_entity_consistency?: boolean;
}

export interface CreateTranslationRequest {
  file?: unknown;
  file_url?: string;
  file_name?: string;
  from_lang?: string;
  to_lang: string;
  optimize_math_formula?: boolean;
  keep_entity_consistency?: boolean;
}

export interface CreateTranslationResponse {
  task_id: string;
  status: TranslationTaskStatus;
  consumed_point: number;
  source_lang: string;
  target_lang: string;
  optimize_math_formula: boolean;
  keep_entity_consistency?: boolean;
}

export interface StopTranslationResponse {
  task_id: string;
  status: TranslationTaskStatus;
  refunded_points?: number;
  message?: string;
}

export type SearchMode = 'basic' | 'deep';

export interface DocSearchRequest {
  query: string;
  topk?: number;
  return_doc_keys?: string[];
  auto_select?: boolean;
  search_mode?: SearchMode;
}

export interface Author {
  fore_name?: string;
  last_name?: string;
  email?: string;
  affiliations?: Array<{ name: string }>;
}

export interface Document {
  title?: string;
  authors?: Author[];
  abstract?: string;
  doi?: string;
  pmid?: string;
  pmcid?: string;
  pii?: string;
  link?: string;
  snippet?: string;
  publisher?: string;
  publication?: string;
  publication_abbr?: string;
  publication_nlm_id?: string;
  impact_factor?: number;
  cited_by_num?: number;
  pub_year?: number;
  pub_month?: number;
  pub_day?: number;
  language?: string;
  pub_language?: string;
  pub_source_str?: string;
  [key: string]: unknown;
}

export interface SearchItem {
  doc: Document;
  search_gateway: string;
}

export interface DocSearchResponse {
  search_items: SearchItem[];
  consumed_points: number;
}

export interface SupprAPIResponse<T> {
  code: number;
  msg: string;
  data: T;
}
