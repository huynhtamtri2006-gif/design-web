/**
 * Quản lý mã phiên khách 256-bit (`X-Guest-Token`) bằng Web Crypto CSPRNG (Giai đoạn 5A.1).
 *
 * Nguyên tắc bảo mật:
 * - Sinh đúng 32 byte ngẫu nhiên bằng `crypto.getRandomValues`, mã hóa thành 64 ký tự hex thường
 *   (khớp 100% quy tắc `^[0-9a-fA-F]{64}$` ở `backend/app/core/security.py`).
 * - Lưu bền vững dưới khóa phi-PII `tnx_guest_token_v1` trong `localStorage`.
 * - TUYỆT ĐỐI KHÔNG dùng `Math.random()`, `Date.now()` hay token cố định.
 * - TUYỆT ĐỐI KHÔNG truyền qua URL, KHÔNG ghi ra `console` và KHÔNG phản chiếu token trong lỗi.
 * - Khi `localStorage` hoặc Web Crypto không khả dụng, báo lỗi rõ ràng qua `GuestSessionError`,
 *   KHÔNG âm thầm sinh token tạm cho mỗi request (tránh mất lịch sử đơn và hỏng Idempotency).
 * - An toàn với SSR (môi trường không có `window`).
 */

import type { StorageAdapter } from './cartService';

export const GUEST_TOKEN_STORAGE_KEY = 'tnx_guest_token_v1';
export const GUEST_TOKEN_BYTE_LENGTH = 32;
export const GUEST_TOKEN_HEX_REGEX = /^[0-9a-f]{64}$/;

export type GuestSessionErrorCode =
  | 'ssr_unavailable'
  | 'crypto_unavailable'
  | 'storage_unavailable';

export class GuestSessionError extends Error {
  readonly code: GuestSessionErrorCode;

  constructor(code: GuestSessionErrorCode, message: string) {
    super(message);
    this.name = 'GuestSessionError';
    this.code = code;
  }
}

export function isGuestSessionError(error: unknown): error is GuestSessionError {
  return error instanceof GuestSessionError;
}

export interface CryptoProvider {
  getRandomValues<T extends ArrayBufferView>(array: T): T;
}

export interface GuestTokenOptions {
  storage?: StorageAdapter | null;
  crypto?: CryptoProvider | null;
}

export function isValidGuestToken(value: unknown): value is string {
  return typeof value === 'string' && GUEST_TOKEN_HEX_REGEX.test(value);
}

function getDefaultBrowserStorage(): StorageAdapter | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getDefaultCryptoProvider(): CryptoProvider | null {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    return globalThis.crypto;
  }
  return null;
}

/**
 * Sinh Guest Token 256-bit mới (64 ký tự hex thường) bằng CSPRNG `crypto.getRandomValues`.
 */
export function generateGuestToken(cryptoProvider?: CryptoProvider | null): string {
  const provider = cryptoProvider === undefined ? getDefaultCryptoProvider() : cryptoProvider;
  if (!provider || typeof provider.getRandomValues !== 'function') {
    throw new GuestSessionError(
      'crypto_unavailable',
      'Trình duyệt hiện tại không hỗ trợ bộ tạo số ngẫu nhiên an toàn (Web Crypto API) để khởi tạo phiên khách.',
    );
  }

  const bytes = new Uint8Array(GUEST_TOKEN_BYTE_LENGTH);
  provider.getRandomValues(bytes);

  let hex = '';
  for (let idx = 0; idx < bytes.length; idx += 1) {
    hex += bytes[idx].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Đọc Guest Token hiện có trong bộ nhớ trình duyệt (an toàn với SSR: trả `null` khi không có `window`).
 * Không tạo mới token và không phản chiếu giá trị thô nếu dữ liệu lưu bị hỏng.
 */
export function readStoredGuestToken(storage?: StorageAdapter | null): string | null {
  if (storage === undefined && typeof window === 'undefined') {
    return null;
  }

  const targetStorage = storage === undefined ? getDefaultBrowserStorage() : storage;
  if (!targetStorage) {
    throw new GuestSessionError(
      'storage_unavailable',
      'Trình duyệt đang chặn hoặc không hỗ trợ LocalStorage để duy trì phiên khách đặt hàng.',
    );
  }

  let rawValue: string | null;
  try {
    rawValue = targetStorage.getItem(GUEST_TOKEN_STORAGE_KEY);
  } catch {
    throw new GuestSessionError(
      'storage_unavailable',
      'Không thể đọc phiên khách từ LocalStorage của trình duyệt.',
    );
  }

  return isValidGuestToken(rawValue) ? rawValue : null;
}

/**
 * Lấy Guest Token 256-bit hợp lệ đang lưu hoặc sinh mới & lưu bền vững trước khi gọi Order API.
 * - Tái sử dụng nguyên vẹn token hợp lệ giữa các lần gọi và tải lại trang.
 * - Thay thế an toàn nếu khóa lưu bị thiếu hoặc sai định dạng (không phản chiếu giá trị cũ).
 * - Từ chối chạy trong SSR (không có `window`) hoặc khi `localStorage`/Web Crypto lỗi để
 *   không bao giờ tạo token dùng một lần gây mất quyền xem lịch sử đơn hàng.
 */
export function getOrCreateGuestToken(options: GuestTokenOptions = {}): string {
  const hasExplicitStorage = Object.prototype.hasOwnProperty.call(options, 'storage');

  if (!hasExplicitStorage && typeof window === 'undefined') {
    throw new GuestSessionError(
      'ssr_unavailable',
      'Không thể khởi tạo phiên khách (X-Guest-Token) trong môi trường không có trình duyệt.',
    );
  }

  const targetStorage = hasExplicitStorage ? options.storage : getDefaultBrowserStorage();
  if (!targetStorage) {
    throw new GuestSessionError(
      'storage_unavailable',
      'Trình duyệt đang tắt hoặc không hỗ trợ LocalStorage — không thể duy trì phiên khách ổn định.',
    );
  }

  const existing = readStoredGuestToken(targetStorage);
  if (existing !== null) {
    return existing;
  }

  const freshToken = generateGuestToken(options.crypto);

  try {
    targetStorage.setItem(GUEST_TOKEN_STORAGE_KEY, freshToken);
    const persisted = targetStorage.getItem(GUEST_TOKEN_STORAGE_KEY);
    if (!isValidGuestToken(persisted) || persisted !== freshToken) {
      throw new Error('Verification read-back mismatch');
    }
  } catch {
    throw new GuestSessionError(
      'storage_unavailable',
      'Không thể lưu phiên khách vào LocalStorage. Vui lòng tắt chế độ chặn lưu trữ rồi thử lại.',
    );
  }

  return freshToken;
}
