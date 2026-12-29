/**
 * HTTP API Client dùng chung cho Frontend TIỆM NGÀY XƯA (Giai đoạn 5A.1).
 *
 * Nguyên tắc kỹ thuật:
 * - Sử dụng native `fetch` + `AbortController` + `URLSearchParams` (0 dependency mới).
 * - Hỗ trợ GET, POST, DELETE với TypeScript generic đầy đủ (không dùng `any`).
 * - Phân biệt rạch ròi lỗi cấu hình (`config`), hủy chủ động (`aborted`), hết thời gian chờ
 *   (`timeout`), lỗi mạng (`network`), lỗi phân tích JSON (`parse`) và lỗi HTTP (`http`).
 * - Dọn sạch timer và event listener của AbortSignal trong khối `finally`.
 * - Đọc `Retry-After` và `Idempotent-Replayed` từ response headers.
 * - KHÔNG tự động retry POST/DELETE; KHÔNG âm thầm fallback sang Mock Data;
 *   KHÔNG ghi log token, Idempotency-Key hay dữ liệu người dùng.
 */

export const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';
export const API_V1_PREFIX = '/api/v1';
export const DEFAULT_GET_TIMEOUT_MS = 10_000;
export const DEFAULT_MUTATION_TIMEOUT_MS = 15_000;

export type ApiHttpMethod = 'GET' | 'POST' | 'DELETE';

export type ApiErrorKind = 'config' | 'aborted' | 'timeout' | 'network' | 'http' | 'parse';

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface ApiErrorOptions {
  kind: ApiErrorKind;
  message: string;
  status?: number | null;
  retryAfterSeconds?: number | null;
  serverDetail?: string | null;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly retryAfterSeconds: number | null;
  readonly serverDetail: string | null;
  readonly isAborted: boolean;
  readonly isTimeout: boolean;
  readonly isNetworkError: boolean;

  constructor(options: ApiErrorOptions) {
    super(options.message);
    this.name = 'ApiError';
    this.kind = options.kind;
    this.status = options.status ?? null;
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
    this.serverDetail = options.serverDetail ?? null;
    this.isAborted = options.kind === 'aborted';
    this.isTimeout = options.kind === 'timeout';
    this.isNetworkError = options.kind === 'network';
    if (options.cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export interface ApiRequestOptions {
  query?: QueryParams;
  headers?: Record<string, string | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  allowEmptyResponse?: boolean;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
  headers: Headers;
  retryAfterSeconds: number | null;
  idempotentReplayed: boolean;
}

export interface ApiClientConfig {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  defaultGetTimeoutMs?: number;
  defaultMutationTimeoutMs?: number;
}

const SENSITIVE_ERROR_PATTERN =
  /(postgresql|psycopg|password|secret|traceback|tnx_app|x-guest-token\s*[:=]|idempotency-key\s*[:=]|authorization\s*[:=]|bearer\s+\S)/i;

/**
 * Đọc cấu hình VITE_API_BASE_URL một cách an toàn trên cả trình duyệt và môi trường SSR/Node.
 */
export function getConfiguredApiBaseUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL
      : undefined;
  return envUrl !== undefined && envUrl.trim() !== '' ? envUrl : DEFAULT_API_BASE_URL;
}

/**
 * Chuẩn hóa base URL:
 * - Bắt buộc giao thức `http:` hoặc `https:`, không chứa thông tin đăng nhập trong URL.
 * - Loại bỏ dấu `/` dư ở cuối và tránh lặp `/api/v1` nếu người dùng cấu hình sẵn `/api/v1`.
 */
export function resolveApiBaseUrl(rawBaseUrl?: string): string {
  const candidate = (rawBaseUrl ?? getConfiguredApiBaseUrl()).trim();
  if (!candidate) {
    throw new ApiError({
      kind: 'config',
      message: 'Thiếu cấu hình địa chỉ máy chủ API (VITE_API_BASE_URL).',
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch (err) {
    throw new ApiError({
      kind: 'config',
      message: 'Cấu hình địa chỉ máy chủ API (VITE_API_BASE_URL) không đúng định dạng URL hợp lệ.',
      cause: err,
    });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError({
      kind: 'config',
      message: 'Địa chỉ máy chủ API (VITE_API_BASE_URL) chỉ chấp nhận giao thức HTTP hoặc HTTPS.',
    });
  }

  if (parsed.username || parsed.password) {
    throw new ApiError({
      kind: 'config',
      message: 'Địa chỉ máy chủ API không được phép chứa thông tin xác thực trong URL.',
    });
  }

  if (parsed.search || parsed.hash) {
    throw new ApiError({
      kind: 'config',
      message: 'Địa chỉ máy chủ API gốc không được chứa query string hoặc hash.',
    });
  }

  let normalizedPath = parsed.pathname.replace(/\/+$/, '');
  if (normalizedPath.toLowerCase().endsWith(API_V1_PREFIX)) {
    normalizedPath = normalizedPath.slice(0, -API_V1_PREFIX.length);
  }

  return `${parsed.origin}${normalizedPath}`;
}

/**
 * Ghép base URL đã chuẩn hóa với đường dẫn endpoint `/api/v1/...` và query parameters.
 * Chặn URL tuyệt đối bên ngoài để bảo đảm request chỉ đi tới API base đã cấu hình.
 */
export function buildApiUrl(path: string, query?: QueryParams, rawBaseUrl?: string): string {
  const trimmedPath = path.trim();
  if (!trimmedPath) {
    throw new ApiError({
      kind: 'config',
      message: 'Đường dẫn API không được để trống.',
    });
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmedPath) || trimmedPath.startsWith('//')) {
    throw new ApiError({
      kind: 'config',
      message: 'Chỉ cho phép gửi yêu cầu tới đường dẫn tương đối thuộc máy chủ API đã cấu hình.',
    });
  }

  const base = resolveApiBaseUrl(rawBaseUrl);
  const leadingSlashPath = trimmedPath.startsWith('/') ? trimmedPath : `/${trimmedPath}`;
  const normalizedEndpoint =
    leadingSlashPath === API_V1_PREFIX || leadingSlashPath.startsWith(`${API_V1_PREFIX}/`)
      ? leadingSlashPath
      : `${API_V1_PREFIX}${leadingSlashPath}`;

  const url = new URL(`${base}${normalizedEndpoint}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export function parseRetryAfterHeader(headers: Headers): number | null {
  const raw = headers.get('Retry-After');
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const seconds = Number(trimmed);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : null;
}

export function parseIdempotentReplayedHeader(headers: Headers): boolean {
  const raw = headers.get('Idempotent-Replayed');
  return raw !== null && raw.trim().toLowerCase() === 'true';
}

function extractSafeServerDetail(parsedBody: unknown): string | null {
  if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
    return null;
  }

  const record = parsedBody as Record<string, unknown>;
  const detail = record.detail;

  if (typeof detail === 'string') {
    const cleaned = detail.trim();
    if (!cleaned || cleaned.length > 300 || SENSITIVE_ERROR_PATTERN.test(cleaned)) {
      return null;
    }
    return cleaned;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      const msg = (first as Record<string, unknown>).msg;
      if (typeof msg === 'string') {
        const cleaned = msg.trim();
        if (cleaned && cleaned.length <= 240 && !SENSITIVE_ERROR_PATTERN.test(cleaned)) {
          return cleaned;
        }
      }
    }
  }

  return null;
}

/**
 * Ánh xạ mã lỗi HTTP từ FastAPI sang thông báo tiếng Việt rõ ràng, an toàn.
 * Không đánh đồng mọi HTTP 409 thành hết hàng (giữ đúng thông điệp nghiệp vụ an toàn từ Backend).
 */
export function mapHttpErrorMessage(
  status: number,
  serverDetail: string | null,
  retryAfterSeconds: number | null,
): string {
  switch (status) {
    case 401:
      return 'Phiên khách không hợp lệ hoặc đã hết hạn. Vui lòng tải lại trang và thử lại.';
    case 404:
      return serverDetail ?? 'Không tìm thấy nội dung hoặc dữ liệu bạn yêu cầu.';
    case 409:
      return (
        serverDetail ??
        'Yêu cầu xung đột với trạng thái hiện tại của sản phẩm, tồn kho hoặc mã chống trùng đơn. Vui lòng kiểm tra lại.'
      );
    case 413:
      return 'Dữ liệu yêu cầu vượt quá giới hạn dung lượng cho phép của máy chủ.';
    case 422:
      return (
        serverDetail ??
        'Dữ liệu gửi lên chưa hợp lệ. Vui lòng kiểm tra lại các thông tin đã chọn.'
      );
    case 429:
      return retryAfterSeconds !== null
        ? `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${retryAfterSeconds} giây.`
        : 'Bạn đã gửi quá số lượt yêu cầu cho phép. Vui lòng chờ một lát rồi thử lại.';
    case 503:
      return 'Máy chủ hiện đang bận hoặc tạm thời không khả dụng. Vui lòng thử lại sau.';
    default:
      if (status >= 500) {
        return 'Hệ thống máy chủ đang gặp sự cố tạm thời. Vui lòng thử lại sau.';
      }
      return serverDetail ?? 'Yêu cầu không thể hoàn tất. Vui lòng thử lại.';
  }
}

function isJsonContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase();
  return lower.includes('application/json') || lower.includes('+json');
}

export interface ApiClient {
  getBaseUrl(): string;
  request<T>(method: ApiHttpMethod, path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>>;
  get<T>(path: string, options?: Omit<ApiRequestOptions, 'body'>): Promise<ApiResponse<T>>;
  post<T>(path: string, body: unknown, options?: Omit<ApiRequestOptions, 'body'>): Promise<ApiResponse<T>>;
  delete<T>(path: string, options?: Omit<ApiRequestOptions, 'body'>): Promise<ApiResponse<T>>;
}

export function createApiClient(config: ApiClientConfig = {}): ApiClient {
  const defaultGetTimeoutMs = config.defaultGetTimeoutMs ?? DEFAULT_GET_TIMEOUT_MS;
  const defaultMutationTimeoutMs = config.defaultMutationTimeoutMs ?? DEFAULT_MUTATION_TIMEOUT_MS;

  async function request<T>(
    method: ApiHttpMethod,
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    const url = buildApiUrl(path, options.query, config.baseUrl);
    const activeFetch = config.fetchImpl ?? globalThis.fetch;

    if (typeof activeFetch !== 'function') {
      throw new ApiError({
        kind: 'network',
        message: 'Môi trường hiện tại không hỗ trợ gửi yêu cầu mạng (fetch).',
      });
    }

    const callerSignal = options.signal;
    if (callerSignal?.aborted) {
      throw new ApiError({
        kind: 'aborted',
        message: 'Yêu cầu đã được hủy.',
      });
    }

    const timeoutMs =
      options.timeoutMs ?? (method === 'GET' ? defaultGetTimeoutMs : defaultMutationTimeoutMs);

    const controller = new AbortController();
    let didTimeout = false;
    let didCallerAbort = false;

    const onCallerAbort = () => {
      didCallerAbort = true;
      controller.abort();
    };

    if (callerSignal) {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (timeoutMs > 0) {
      timeoutId = setTimeout(() => {
        didTimeout = true;
        controller.abort();
      }, timeoutMs);
    }

    const headers = new Headers();
    headers.set('Accept', 'application/json');

    if (options.headers) {
      for (const [key, value] of Object.entries(options.headers)) {
        if (value !== undefined) {
          headers.set(key, value);
        }
      }
    }

    let serializedBody: string | undefined;
    if (options.body !== undefined) {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      serializedBody = JSON.stringify(options.body);
    }

    let response: Response;
    let rawText = '';
    try {
      response = await activeFetch(url, {
        method,
        headers,
        body: serializedBody,
        signal: controller.signal,
      });
      rawText = await response.text();
    } catch (err) {
      if (didCallerAbort || callerSignal?.aborted) {
        throw new ApiError({
          kind: 'aborted',
          message: 'Yêu cầu đã được hủy.',
          cause: err,
        });
      }
      if (didTimeout) {
        throw new ApiError({
          kind: 'timeout',
          message: 'Kết nối tới máy chủ mất quá nhiều thời gian. Vui lòng thử lại.',
          cause: err,
        });
      }
      throw new ApiError({
        kind: 'network',
        message:
          'Không thể kết nối tới máy chủ TIỆM NGÀY XƯA. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.',
        cause: err,
      });
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort);
      }
    }

    const retryAfterSeconds = parseRetryAfterHeader(response.headers);
    const idempotentReplayed = parseIdempotentReplayedHeader(response.headers);
    const contentType = response.headers.get('Content-Type');

    const hasBody = rawText.trim().length > 0;
    let parsedJson: unknown = undefined;
    let jsonParseFailed = false;

    if (hasBody && (isJsonContentType(contentType) || !response.ok)) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        jsonParseFailed = true;
      }
    }

    if (!response.ok) {
      const serverDetail = jsonParseFailed ? null : extractSafeServerDetail(parsedJson);
      throw new ApiError({
        kind: 'http',
        status: response.status,
        retryAfterSeconds,
        serverDetail,
        message: mapHttpErrorMessage(response.status, serverDetail, retryAfterSeconds),
      });
    }

    if (response.status === 204 || !hasBody) {
      if (options.allowEmptyResponse) {
        return {
          data: undefined as T,
          status: response.status,
          headers: response.headers,
          retryAfterSeconds,
          idempotentReplayed,
        };
      }
      throw new ApiError({
        kind: 'parse',
        status: response.status,
        message: 'Máy chủ trả về phản hồi rỗng, không đúng định dạng dữ liệu dự kiến.',
      });
    }

    if (!isJsonContentType(contentType) || jsonParseFailed) {
      throw new ApiError({
        kind: 'parse',
        status: response.status,
        message: 'Phản hồi từ máy chủ không đúng định dạng JSON hợp lệ.',
      });
    }

    return {
      data: parsedJson as T,
      status: response.status,
      headers: response.headers,
      retryAfterSeconds,
      idempotentReplayed,
    };
  }

  return {
    getBaseUrl: () => resolveApiBaseUrl(config.baseUrl),
    request,
    get: <T>(path: string, options?: Omit<ApiRequestOptions, 'body'>) =>
      request<T>('GET', path, options),
    post: <T>(path: string, body: unknown, options?: Omit<ApiRequestOptions, 'body'>) =>
      request<T>('POST', path, { ...options, body }),
    delete: <T>(path: string, options?: Omit<ApiRequestOptions, 'body'>) =>
      request<T>('DELETE', path, options),
  };
}

export const apiClient = createApiClient();
