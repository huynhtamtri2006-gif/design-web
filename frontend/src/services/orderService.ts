/**
 * Order REST API Service & Quản lý Idempotency-Key bền vững (Giai đoạn 5A.3).
 *
 * Kết nối trực tiếp 4 endpoint Order API của Backend FastAPI:
 * - `POST /api/v1/orders` (201 Created & 200 OK Idempotent Replay)
 * - `GET /api/v1/orders` (Lịch sử đơn hàng của phiên khách)
 * - `GET /api/v1/orders/{order_code}` (Chi tiết đơn hàng thuộc đúng phiên khách)
 * - `DELETE /api/v1/orders` (Xóa lịch sử đơn hàng mô phỏng của phiên khách, không hoàn tồn kho)
 *
 * Nguyên tắc bảo mật & toàn vẹn:
 * - Luôn dùng Guest Token 256-bit từ `guestSessionService.ts` qua header `X-Guest-Token`.
 * - Không truyền token trong URL, không ghi log token/Idempotency-Key.
 * - Không gửi PII khách hàng (tên, SĐT, email, địa chỉ, ghi chú) hay giá từ Frontend lên Backend.
 * - Không fallback về Mock Order và không nhập/đọc `tnx_demo_orders_v1` cũ làm đơn hàng Backend.
 * - Lưu `PendingOrderIntent` phi-PII (`tnx_pending_order_v1`) TRƯỚC KHI gửi POST để phục hồi
 *   nguyên vẹn Idempotency-Key & payload sau reload, timeout hoặc mất kết nối mạng.
 */

import type { StoredCartItem } from '../types/cart';
import type { GrindOptionId } from '../types/coffee';
import type {
  CheckoutFieldName,
  CheckoutFormErrors,
  CheckoutFormInput,
  DemoOrderStatus,
  OrderCreateIn,
  OrderCreateItemIn,
  OrderCreatedOut,
  OrderDeleteOut,
  OrderHistoryFilterOptions,
  OrderListOut,
  OrderOut,
  OrderSubmitErrorKind,
  PendingOrderIntent,
  PendingOrderStatus,
  SubmitOrderResult,
} from '../types/order';
import {
  ApiError,
  apiClient,
  isApiError,
  resolveApiBaseUrl,
  type ApiClient,
  type QueryParams,
} from './apiClient';
import type { StorageAdapter } from './cartService';
import {
  GuestSessionError,
  getOrCreateGuestToken,
  isGuestSessionError,
  readStoredGuestToken,
  type CryptoProvider,
} from './guestSessionService';

export const PENDING_ORDER_STORAGE_KEY = 'tnx_pending_order_v1';

// Bộ đệm RAM dùng một lần cho điều hướng SPA từ Checkout -> OrderConfirmation.
// KHÔNG lưu vào window.history.state hay localStorage nên khi tải lại trang (F5) sẽ luôn
// xác thực lại quyền sở hữu và trạng thái tồn tại đơn qua `GET /api/v1/orders/{order_code}`.
let transientConfirmedOrder: { order: OrderOut; replayed: boolean } | null = null;

export function stashTransientConfirmedOrder(order: OrderOut, replayed: boolean): void {
  transientConfirmedOrder = { order, replayed };
}

export function consumeTransientConfirmedOrder(
  orderCode: string,
): { order: OrderOut; replayed: boolean } | null {
  if (!transientConfirmedOrder || transientConfirmedOrder.order.orderCode !== orderCode) {
    return null;
  }
  const matched = transientConfirmedOrder;
  transientConfirmedOrder = null;
  return matched;
}

const VALID_GRIND_CODES: ReadonlySet<string> = new Set<GrindOptionId>([
  'whole_bean',
  'phin',
  'espresso',
  'pour_over',
  'cold_brew',
]);

const IDEMPOTENCY_KEY_REGEX = /^[A-Za-z0-9._:-]{16,128}$/;
const HEX64_REGEX = /^[0-9a-f]{64}$/;
const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/;

// Bảng hằng số chuẩn FIPS 180-4 SHA-256 dùng nội bộ để tạo dấu vân tay 1 chiều phi-bí mật cho Guest Token
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

/**
 * Tạo dấu vân tay 1 chiều (domain-separated SHA-256) của Guest Token để gắn với `PendingOrderIntent`.
 * TUYỆT ĐỐI không lưu raw `X-Guest-Token` trong `tnx_pending_order_v1`.
 */
export function hashGuestTokenForPending(guestToken: string): string {
  return sha256HexSync(`tnx-pending-guest-v1:${guestToken}`);
}

export function getActiveOrderApiBaseUrl(client: ApiClient = apiClient): string {
  return client.getBaseUrl();
}
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FIELD_ORDER: CheckoutFieldName[] = [
  'fullName',
  'phone',
  'email',
  'province',
  'address',
  'note',
];

export const EMPTY_CHECKOUT_FORM: CheckoutFormInput = {
  fullName: '',
  phone: '',
  email: '',
  province: '',
  address: '',
  note: '',
};

/**
 * Dữ liệu giả lập cho phép người dùng điền nhanh khi kiểm thử giao diện Checkout demo.
 * Các trường này chỉ kiểm tra trên Frontend và KHÔNG BAO GIỜ gửi lên Backend hay lưu vào trình duyệt.
 */
export const SAMPLE_DEMO_CHECKOUT_FORM: CheckoutFormInput = {
  fullName: 'Nguyễn Minh Mẫu',
  phone: '0912345678',
  email: 'kiemthu.demo@example.com',
  province: 'TP. Hồ Chí Minh',
  address: '12 Đường Minh Họa, Phường 1, Quận 3',
  note: 'Đơn kiểm thử giao diện — không giao hàng thật.',
};

export const DEMO_ORDER_STATUS_LABELS: Record<DemoOrderStatus, string> = {
  cho_xac_nhan_demo: 'Chờ xác nhận (mô phỏng)',
};

export interface OrderApiOptions {
  client?: ApiClient;
  storage?: StorageAdapter | null;
  crypto?: (CryptoProvider & { randomUUID?: () => string }) | null;
  signal?: AbortSignal;
  now?: Date;
}

export interface CheckoutValidationResult {
  valid: boolean;
  normalized: CheckoutFormInput;
  errors: CheckoutFormErrors;
  firstErrorField: CheckoutFieldName | null;
}

function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeCheckoutInput(input: CheckoutFormInput): CheckoutFormInput {
  return {
    fullName: collapseWhitespace(input.fullName),
    phone: input.phone.trim().replace(/[\s.-]+/g, ''),
    email: input.email.trim(),
    province: collapseWhitespace(input.province),
    address: collapseWhitespace(input.address),
    note: collapseWhitespace(input.note),
  };
}

export function validateCheckoutForm(input: CheckoutFormInput): CheckoutValidationResult {
  const normalized = normalizeCheckoutInput(input);
  const errors: CheckoutFormErrors = {};

  if (!normalized.fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên người nhận (dùng tên giả lập cho bản demo).';
  } else if (normalized.fullName.length < 2) {
    errors.fullName = 'Họ và tên cần có ít nhất 2 ký tự.';
  } else if (normalized.fullName.length > 100) {
    errors.fullName = 'Họ và tên tối đa 100 ký tự.';
  }

  if (!normalized.phone) {
    errors.phone = 'Vui lòng nhập số điện thoại liên hệ (dùng số giả lập dạng 09xxxxxxxx).';
  } else if (!VN_PHONE_REGEX.test(normalized.phone)) {
    errors.phone =
      'Số điện thoại chưa đúng định dạng Việt Nam (10 chữ số bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84).';
  }

  if (normalized.email && !EMAIL_REGEX.test(normalized.email)) {
    errors.email = 'Địa chỉ email chưa đúng định dạng (VD: demo@example.com).';
  }

  if (!normalized.province) {
    errors.province = 'Vui lòng nhập tỉnh/thành phố nhận hàng.';
  } else if (normalized.province.length < 2) {
    errors.province = 'Tên tỉnh/thành phố cần có ít nhất 2 ký tự.';
  }

  if (!normalized.address) {
    errors.address = 'Vui lòng nhập địa chỉ giao hàng giả lập.';
  } else if (normalized.address.length < 6) {
    errors.address = 'Địa chỉ giao hàng cần cụ thể hơn (tối thiểu 6 ký tự).';
  } else if (normalized.address.length > 240) {
    errors.address = 'Địa chỉ giao hàng tối đa 240 ký tự.';
  }

  if (normalized.note.length > 300) {
    errors.note = 'Ghi chú đơn hàng tối đa 300 ký tự.';
  }

  const firstErrorField = FIELD_ORDER.find((field) => Boolean(errors[field])) ?? null;

  return {
    valid: firstErrorField === null,
    normalized,
    errors,
    firstErrorField,
  };
}

export function formatOrderDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function resolveStorage(options?: Pick<OrderApiOptions, 'storage'>): StorageAdapter | null {
  if (options && Object.prototype.hasOwnProperty.call(options, 'storage')) {
    return options.storage ?? null;
  }
  return getDefaultStorage();
}

function getDefaultCrypto(): (CryptoProvider & { randomUUID?: () => string }) | null {
  if (typeof globalThis.crypto !== 'undefined') {
    return globalThis.crypto as CryptoProvider & { randomUUID?: () => string };
  }
  return null;
}

/**
 * Sinh `Idempotency-Key` chuẩn UUIDv4 bằng `crypto.randomUUID()` hoặc CSPRNG `crypto.getRandomValues`.
 * Tuyệt đối không dùng `Math.random()`.
 */
export function generateIdempotencyKey(
  cryptoProvider?: (CryptoProvider & { randomUUID?: () => string }) | null,
): string {
  const provider = cryptoProvider === undefined ? getDefaultCrypto() : cryptoProvider;

  if (provider && typeof provider.randomUUID === 'function') {
    return provider.randomUUID();
  }

  if (provider && typeof provider.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    provider.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // UUID version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  throw new GuestSessionError(
    'crypto_unavailable',
    'Trình duyệt không hỗ trợ Web Crypto API để sinh khóa chống trùng lặp đơn hàng an toàn.',
  );
}

/**
 * Chuẩn hóa danh sách dòng hàng khớp 1:1 với `normalize_order_items` ở Backend:
 * gộp các dòng trùng `(variantId, grindCode)` và sắp xếp theo `(variantId ASC, grindCode ASC)`.
 */
export function normalizeOrderCreateItems(
  items: readonly OrderCreateItemIn[],
): OrderCreateItemIn[] {
  const merged = new Map<string, OrderCreateItemIn>();

  for (const item of items) {
    if (
      !Number.isInteger(item.variantId) ||
      item.variantId <= 0 ||
      !VALID_GRIND_CODES.has(item.grindCode) ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      continue;
    }

    const key = `${item.variantId}::${item.grindCode}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      merged.set(key, {
        variantId: item.variantId,
        grindCode: item.grindCode,
        quantity: item.quantity,
      });
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => a.variantId - b.variantId || a.grindCode.localeCompare(b.grindCode),
  );
}

/**
 * Dựng Request Body chuẩn gửi lên `POST /api/v1/orders`.
 * TUYỆT ĐỐI chỉ chứa `{ items: [{ variantId, grindCode, quantity }], paymentMethod: 'cod_simulated' }`.
 * Không chứa giá, tổng tiền, phí vận chuyển hay bất kỳ PII nào.
 */
export function buildOrderCreatePayload(cartItems: readonly StoredCartItem[]): OrderCreateIn {
  const normalizedItems = normalizeOrderCreateItems(
    cartItems.map((item) => ({
      variantId: item.variantId,
      grindCode: item.grindId,
      quantity: item.quantity,
    })),
  );

  return {
    items: normalizedItems,
    paymentMethod: 'cod_simulated',
  };
}

export function computeOrderPayloadSignature(payload: OrderCreateIn): string {
  const canonical: OrderCreateIn = {
    items: normalizeOrderCreateItems(payload.items),
    paymentMethod: payload.paymentMethod,
  };
  return JSON.stringify(canonical);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidOrderCreateItem(value: unknown): value is OrderCreateItemIn {
  if (!isPlainRecord(value)) return false;
  return (
    typeof value.variantId === 'number' &&
    Number.isInteger(value.variantId) &&
    value.variantId > 0 &&
    typeof value.grindCode === 'string' &&
    VALID_GRIND_CODES.has(value.grindCode) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0
  );
}

function isValidPendingStatus(value: unknown): value is PendingOrderStatus {
  return value === 'in_flight' || value === 'uncertain' || value === 'retryable_uncommitted';
}

function isValidPendingOrderIntent(value: unknown): value is PendingOrderIntent {
  if (!isPlainRecord(value)) return false;
  if (
    typeof value.idempotencyKey !== 'string' ||
    !IDEMPOTENCY_KEY_REGEX.test(value.idempotencyKey) ||
    typeof value.payloadSignature !== 'string' ||
    !value.payloadSignature ||
    !isValidPendingStatus(value.status) ||
    typeof value.apiBaseUrl !== 'string' ||
    !value.apiBaseUrl ||
    typeof value.guestTokenFingerprint !== 'string' ||
    !HEX64_REGEX.test(value.guestTokenFingerprint) ||
    typeof value.createdAt !== 'string' ||
    typeof value.lastAttemptAt !== 'string' ||
    !isPlainRecord(value.payload)
  ) {
    return false;
  }

  try {
    resolveApiBaseUrl(value.apiBaseUrl);
  } catch {
    return false;
  }

  const payload = value.payload;
  if (payload.paymentMethod !== 'cod_simulated' || !Array.isArray(payload.items)) {
    return false;
  }

  return payload.items.length > 0 && payload.items.every(isValidOrderCreateItem);
}

/**
 * Đọc trạng thái ý định đặt hàng đang chờ từ LocalStorage (`tnx_pending_order_v1`).
 * An toàn với SSR và tự làm sạch nếu dữ liệu bị hỏng định dạng.
 */
export function readPendingOrderIntent(
  storage: StorageAdapter | null = getDefaultStorage(),
): PendingOrderIntent | null {
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(PENDING_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }

  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidPendingOrderIntent(parsed)) {
      clearPendingOrderIntent(storage);
      return null;
    }

    // Đảm bảo chỉ trả đúng các trường phi-PII cho phép (allowlist)
    const normalizedItems = normalizeOrderCreateItems(parsed.payload.items);
    const cleanPayload: OrderCreateIn = {
      items: normalizedItems,
      paymentMethod: 'cod_simulated',
    };

    return {
      idempotencyKey: parsed.idempotencyKey,
      payloadSignature: computeOrderPayloadSignature(cleanPayload),
      payload: cleanPayload,
      status: parsed.status,
      apiBaseUrl: resolveApiBaseUrl(parsed.apiBaseUrl),
      guestTokenFingerprint: parsed.guestTokenFingerprint,
      createdAt: parsed.createdAt,
      lastAttemptAt: parsed.lastAttemptAt,
    };
  } catch {
    clearPendingOrderIntent(storage);
    return null;
  }
}

export function savePendingOrderIntent(
  intent: PendingOrderIntent,
  storage: StorageAdapter | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const cleanPayload: OrderCreateIn = {
      items: normalizeOrderCreateItems(intent.payload.items),
      paymentMethod: 'cod_simulated',
    };
    const cleanIntent: PendingOrderIntent = {
      idempotencyKey: intent.idempotencyKey,
      payloadSignature: computeOrderPayloadSignature(cleanPayload),
      payload: cleanPayload,
      status: intent.status,
      apiBaseUrl: resolveApiBaseUrl(intent.apiBaseUrl),
      guestTokenFingerprint: intent.guestTokenFingerprint,
      createdAt: intent.createdAt,
      lastAttemptAt: intent.lastAttemptAt,
    };
    storage.setItem(PENDING_ORDER_STORAGE_KEY, JSON.stringify(cleanIntent));
    return true;
  } catch {
    return false;
  }
}

export function clearPendingOrderIntent(
  storage: StorageAdapter | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    if (typeof storage.removeItem === 'function') {
      storage.removeItem(PENDING_ORDER_STORAGE_KEY);
    } else {
      storage.setItem(PENDING_ORDER_STORAGE_KEY, '');
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Kiểm tra xem có đơn hàng nào chưa xác minh được đã commit trên máy chủ hay chưa
 * (`in_flight` phục hồi sau reload hoặc `uncertain` sau timeout/mất mạng/parse/503).
 * Khi truyền `apiBaseUrl`, chỉ chặn xóa lịch sử cho đúng môi trường API đang gắn với đơn chờ.
 */
export function hasUncertainPendingOrder(
  storage: StorageAdapter | null = getDefaultStorage(),
  apiBaseUrl?: string,
): boolean {
  const pending = readPendingOrderIntent(storage);
  if (!pending || (pending.status !== 'in_flight' && pending.status !== 'uncertain')) {
    return false;
  }
  if (apiBaseUrl !== undefined) {
    try {
      return pending.apiBaseUrl === resolveApiBaseUrl(apiBaseUrl);
    } catch {
      return true;
    }
  }
  return true;
}

function isValidOrderCreatedOut(value: unknown): value is OrderCreatedOut {
  if (!isPlainRecord(value) || !isPlainRecord(value.order)) return false;
  const order = value.order;
  return (
    typeof order.orderCode === 'string' &&
    order.orderCode.trim().length > 0 &&
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    typeof order.totalAmount === 'number' &&
    Number.isFinite(order.totalAmount)
  );
}

function classifySubmitApiError(
  err: ApiError,
  context: { wasPreviouslyUncertain: boolean },
): {
  kind: OrderSubmitErrorKind;
  message: string;
  shouldClearPending: boolean;
  nextPendingStatus: PendingOrderStatus | null;
  shouldRefreshCatalog: boolean;
} {
  const { wasPreviouslyUncertain } = context;

  if (err.kind === 'timeout' || err.kind === 'network' || err.kind === 'parse') {
    const message =
      err.kind === 'timeout'
        ? 'Yêu cầu đặt hàng vượt quá thời gian chờ. Có thể đơn hàng đã được lưu trên máy chủ — hãy nhấn "Kiểm tra & hoàn tất đơn đang chờ" để xác minh an toàn mà không tạo trùng đơn.'
        : err.kind === 'parse'
          ? 'Phản hồi từ máy chủ bị gián đoạn hoặc sai định dạng sau khi gửi đơn. Có thể đơn hàng đã được lưu — hệ thống vẫn giữ nguyên mã chống trùng lặp để bạn kiểm tra lại an toàn.'
          : 'Mất kết nối tới máy chủ trong lúc gửi đơn. Giỏ hàng và mã chống trùng lặp vẫn được giữ nguyên — hãy nhấn "Kiểm tra & hoàn tất đơn đang chờ" khi có mạng lại.';
    return {
      kind: 'uncertain_outcome',
      message,
      shouldClearPending: false,
      nextPendingStatus: 'uncertain',
      shouldRefreshCatalog: false,
    };
  }

  if (err.kind === 'http') {
    const status = err.status;
    const detailLower = (err.serverDetail ?? err.message).toLowerCase();

    if (status === 401) {
      return {
        kind: 'invalid_guest_token',
        message: wasPreviouslyUncertain
          ? 'Phiên khách không hợp lệ khi đang xác minh đơn chờ trước đó. Hệ thống giữ nguyên trạng thái chờ để tránh mất thông tin đơn cũ — vui lòng kiểm tra lại cấu hình phiên khách.'
          : 'Phiên khách không hợp lệ. Vui lòng tải lại trang để làm mới phiên và thử lại.',
        shouldClearPending: !wasPreviouslyUncertain,
        nextPendingStatus: wasPreviouslyUncertain ? 'uncertain' : null,
        shouldRefreshCatalog: false,
      };
    }

    if (status === 409) {
      const isIdempotencyConflict =
        detailLower.includes('idempotency') ||
        detailLower.includes('chống trùng lặp') ||
        detailLower.includes('khóa chống trùng') ||
        detailLower.includes('mã chống trùng');

      if (isIdempotencyConflict) {
        return {
          kind: 'idempotency_conflict',
          message: wasPreviouslyUncertain
            ? 'Mã chống trùng lặp của đơn chờ đang xung đột nội dung trên máy chủ. Hệ thống chưa tự xóa trạng thái chờ — hãy kiểm tra lịch sử đơn hàng trước khi bỏ theo dõi phiên chờ này.'
            : 'Mã chống trùng lặp trước đó đã gắn với một nội dung đơn hàng khác. Hệ thống đã đặt lại mã mới — vui lòng kiểm tra giỏ hàng rồi xác nhận lại.',
          shouldClearPending: !wasPreviouslyUncertain,
          nextPendingStatus: wasPreviouslyUncertain ? 'uncertain' : null,
          shouldRefreshCatalog: false,
        };
      }

      const isProductUnavailable =
        detailLower.includes('không còn tồn tại') ||
        detailLower.includes('không còn mở bán') ||
        detailLower.includes('ngừng bán');

      return {
        kind: isProductUnavailable ? 'product_unavailable' : 'insufficient_stock',
        message: wasPreviouslyUncertain
          ? `${err.serverDetail ?? 'Tồn kho hoặc trạng thái sản phẩm vừa thay đổi trên máy chủ.'} Vì trạng thái đơn gửi trước đó chưa xác minh chắc chắn, hệ thống giữ nguyên phiên chờ cho đến khi bạn kiểm tra lịch sử hoặc chọn bỏ theo dõi.`
          : (err.serverDetail ??
            'Tồn kho hoặc trạng thái sản phẩm vừa thay đổi trên máy chủ. Hệ thống đang đồng bộ lại danh mục để bạn kiểm tra.'),
        shouldClearPending: !wasPreviouslyUncertain,
        nextPendingStatus: wasPreviouslyUncertain ? 'uncertain' : null,
        shouldRefreshCatalog: true,
      };
    }

    if (status === 413) {
      return {
        kind: 'payload_too_large',
        message: wasPreviouslyUncertain
          ? 'Yêu cầu xác minh đơn chờ bị từ chối do vượt giới hạn dung lượng (413). Hệ thống giữ nguyên phiên chờ vì chưa xác định được kết quả yêu cầu trước đó.'
          : 'Dữ liệu đơn hàng vượt quá giới hạn dung lượng cho phép của máy chủ. Vui lòng giảm bớt số dòng sản phẩm.',
        shouldClearPending: !wasPreviouslyUncertain,
        nextPendingStatus: wasPreviouslyUncertain ? 'uncertain' : null,
        shouldRefreshCatalog: false,
      };
    }

    if (status === 422) {
      return {
        kind: 'unprocessable_order',
        message: wasPreviouslyUncertain
          ? `${err.serverDetail ?? 'Yêu cầu xác minh đơn chờ bị từ chối (422).'} Hệ thống giữ nguyên trạng thái chờ vì chưa xác minh được yêu cầu trước đã lưu hay chưa.`
          : (err.serverDetail ??
            'Thông tin sản phẩm hoặc độ xay trong đơn chưa hợp lệ. Vui lòng kiểm tra lại giỏ hàng.'),
        shouldClearPending: !wasPreviouslyUncertain,
        nextPendingStatus: wasPreviouslyUncertain ? 'uncertain' : null,
        shouldRefreshCatalog: true,
      };
    }

    if (status === 429) {
      const waitMsg =
        err.retryAfterSeconds !== null
          ? `Bạn gửi yêu cầu đặt hàng quá nhanh. Vui lòng chờ ${err.retryAfterSeconds} giây rồi thử lại.`
          : 'Bạn đã gửi quá nhiều yêu cầu đặt hàng trong thời gian ngắn. Vui lòng chờ một lát rồi thử lại.';
      return {
        kind: 'rate_limited',
        message: wasPreviouslyUncertain
          ? `${waitMsg} Trạng thái chờ xác minh đơn trước đó vẫn được bảo toàn (chưa thể kết luận đơn cũ chưa lưu).`
          : waitMsg,
        shouldClearPending: false,
        // QUAN TRỌNG: Nếu đơn đã ở trạng thái uncertain/in_flight, 429 KHÔNG được hạ xuống retryable_uncommitted!
        nextPendingStatus: wasPreviouslyUncertain ? 'uncertain' : 'retryable_uncommitted',
        shouldRefreshCatalog: false,
      };
    }

    if (status === 503 || (status !== null && status >= 500)) {
      return {
        kind: 'uncertain_outcome',
        message:
          'Máy chủ đang tạm bận hoặc gián đoạn khi xử lý đơn hàng. Giỏ hàng và mã chống trùng lặp vẫn được giữ nguyên để bạn kiểm tra lại an toàn.',
        shouldClearPending: false,
        nextPendingStatus: 'uncertain',
        shouldRefreshCatalog: false,
      };
    }
  }

  return {
    kind: 'server_error',
    message: err.message,
    shouldClearPending: false,
    nextPendingStatus: 'uncertain',
    shouldRefreshCatalog: false,
  };
}

async function executePendingOrderPost(
  intent: PendingOrderIntent,
  guestToken: string,
  options: OrderApiOptions,
  wasPreviouslyUncertain: boolean,
): Promise<SubmitOrderResult> {
  const activeClient = options.client ?? apiClient;
  const targetStorage = resolveStorage(options);
  const nowIso = (options.now ?? new Date()).toISOString();

  const inFlightIntent: PendingOrderIntent = {
    ...intent,
    status: 'in_flight',
    lastAttemptAt: nowIso,
  };

  // Lưu trạng thái pending TRƯỚC KHI gửi HTTP POST để chịu được reload / mất mạng giữa chừng
  savePendingOrderIntent(inFlightIntent, targetStorage);

  try {
    const response = await activeClient.post<OrderCreatedOut>('/orders', inFlightIntent.payload, {
      headers: {
        'X-Guest-Token': guestToken,
        'Idempotency-Key': inFlightIntent.idempotencyKey,
      },
      signal: options.signal,
    });

    // Chỉ xóa pending SAU KHI xác minh phản hồi thành công chứa đầy đủ đơn hàng hợp lệ
    if (!isValidOrderCreatedOut(response.data)) {
      const uncertainIntent: PendingOrderIntent = {
        ...inFlightIntent,
        status: 'uncertain',
      };
      savePendingOrderIntent(uncertainIntent, targetStorage);
      return {
        ok: false,
        kind: 'uncertain_outcome',
        message:
          'Phản hồi xác nhận đơn hàng từ máy chủ không đầy đủ dữ liệu. Hệ thống giữ nguyên mã chống trùng lặp để bạn kiểm tra lại an toàn mà không tạo trùng đơn.',
        pendingIntent: uncertainIntent,
      };
    }

    clearPendingOrderIntent(targetStorage);

    const replayed = Boolean(response.data.replayed || response.idempotentReplayed);
    return {
      ok: true,
      order: response.data.order,
      replayed,
      submittedItems: inFlightIntent.payload.items,
    };
  } catch (err) {
    if (isApiError(err) && err.isAborted) {
      // Nếu yêu cầu bị hủy (VD chuyển trang/reload), giữ nguyên trạng thái uncertain để phục hồi
      const uncertainIntent: PendingOrderIntent = {
        ...inFlightIntent,
        status: 'uncertain',
      };
      savePendingOrderIntent(uncertainIntent, targetStorage);
      return {
        ok: false,
        kind: 'uncertain_outcome',
        message:
          'Yêu cầu đặt hàng bị gián đoạn trước khi nhận phản hồi. Hãy kiểm tra lại đơn đang chờ để tránh tạo trùng.',
        pendingIntent: uncertainIntent,
      };
    }

    if (isApiError(err)) {
      const classified = classifySubmitApiError(err, { wasPreviouslyUncertain });
      let persistedPending: PendingOrderIntent | null = null;

      if (classified.shouldClearPending) {
        clearPendingOrderIntent(targetStorage);
      } else if (classified.nextPendingStatus) {
        persistedPending = {
          ...inFlightIntent,
          status: classified.nextPendingStatus,
        };
        savePendingOrderIntent(persistedPending, targetStorage);
      }

      return {
        ok: false,
        kind: classified.kind,
        message: classified.message,
        status: err.status,
        retryAfterSeconds: err.retryAfterSeconds,
        shouldRefreshCatalog: classified.shouldRefreshCatalog,
        pendingIntent: persistedPending,
      };
    }

    const fallbackUncertain: PendingOrderIntent = {
      ...inFlightIntent,
      status: 'uncertain',
    };
    savePendingOrderIntent(fallbackUncertain, targetStorage);
    return {
      ok: false,
      kind: 'uncertain_outcome',
      message:
        'Không thể xác định kết quả đơn hàng lúc này. Giỏ hàng và mã chống trùng lặp vẫn được giữ nguyên để bạn thử lại an toàn.',
      pendingIntent: fallbackUncertain,
    };
  }
}

/**
 * Kiểm tra môi trường API và dấu vân tay Guest Token trước khi replay/tái dùng `PendingOrderIntent`.
 * - Chặn replay chéo môi trường (VD đơn tạo ở Testing 8001 không bao giờ được gửi vào Dev 8000).
 * - Chặn replay nếu `tnx_guest_token_v1` bị mất hoặc đổi sang token khác (không âm thầm xoay token mới).
 */
function verifyPendingOrderBinding(
  pending: PendingOrderIntent,
  activeApiBaseUrl: string,
  targetStorage: StorageAdapter | null,
): { ok: true; guestToken: string } | { ok: false; result: SubmitOrderResult } {
  if (pending.apiBaseUrl !== activeApiBaseUrl) {
    return {
      ok: false,
      result: {
        ok: false,
        kind: 'environment_mismatch',
        message: `Đơn đang chờ thuộc máy chủ API ${pending.apiBaseUrl}, khác với máy chủ hiện tại (${activeApiBaseUrl}). Hệ thống đã chặn gửi lại để tránh ghi nhầm dữ liệu sang môi trường khác.`,
        pendingIntent: pending,
      },
    };
  }

  let storedToken: string | null = null;
  try {
    storedToken = readStoredGuestToken(targetStorage);
  } catch (err) {
    return {
      ok: false,
      result: {
        ok: false,
        kind: 'guest_session_error',
        message: isGuestSessionError(err)
          ? err.message
          : 'Không thể đọc phiên khách từ LocalStorage để xác minh đơn hàng đang chờ.',
        pendingIntent: pending,
      },
    };
  }

  if (!storedToken || hashGuestTokenForPending(storedToken) !== pending.guestTokenFingerprint) {
    return {
      ok: false,
      result: {
        ok: false,
        kind: 'guest_session_mismatch',
        message:
          'Mã phiên khách của trình duyệt đã thay đổi hoặc bị xóa so với lúc gửi đơn đang chờ. Hệ thống đã chặn tự động gửi lại bằng phiên mới để tránh tạo trùng đơn hàng.',
        pendingIntent: pending,
      },
    };
  }

  return { ok: true, guestToken: storedToken };
}

/**
 * Gửi đơn hàng COD mô phỏng lên `POST /api/v1/orders`.
 * - Bảo đảm khởi tạo & lưu bền vững `X-Guest-Token` trước khi gửi.
 * - Tự động tái sử dụng `Idempotency-Key` nếu payload khớp với ý định đang chờ cùng môi trường & cùng phiên khách.
 * - Nếu tồn tại một đơn `'in_flight'`/`'uncertain'` KHÁC nội dung giỏ hàng hiện tại,
 *   trả về `kind: 'pending_conflict'` để người dùng xác minh/replay đơn cũ trước.
 */
export async function submitOrder(
  params: { cartItems: readonly StoredCartItem[] },
  options: OrderApiOptions = {},
): Promise<SubmitOrderResult> {
  const activeClient = options.client ?? apiClient;
  const activeApiBaseUrl = activeClient.getBaseUrl();
  const targetStorage = resolveStorage(options);
  const payload = buildOrderCreatePayload(params.cartItems);

  if (payload.items.length === 0) {
    return {
      ok: false,
      kind: 'empty_cart',
      message: 'Giỏ hàng của bạn đang trống. Vui lòng chọn sản phẩm trước khi đặt hàng.',
    };
  }

  const payloadSignature = computeOrderPayloadSignature(payload);
  const existingPending = readPendingOrderIntent(targetStorage);

  if (existingPending) {
    const isUncertain =
      existingPending.status === 'in_flight' || existingPending.status === 'uncertain';

    // Nếu đơn đang chờ thuộc môi trường API khác (VD 8001 vs 8000) -> chặn gửi lại sang môi trường hiện tại
    if (existingPending.apiBaseUrl !== activeApiBaseUrl) {
      if (isUncertain) {
        return {
          ok: false,
          kind: 'environment_mismatch',
          message: `Đang tồn tại đơn chờ xác minh thuộc máy chủ ${existingPending.apiBaseUrl}, khác với máy chủ hiện tại (${activeApiBaseUrl}). Hãy chuyển về đúng môi trường để xác minh hoặc bỏ theo dõi phiên chờ trước khi đặt đơn mới.`,
          pendingIntent: existingPending,
        };
      }
      // `retryable_uncommitted` (VD 429 cũ chưa ghi DB) thuộc môi trường khác -> dọn an toàn trước khi tạo đơn mới
      clearPendingOrderIntent(targetStorage);
    } else if (existingPending.payloadSignature === payloadSignature) {
      // Cùng môi trường & cùng nội dung đơn -> kiểm tra Guest Token không đổi rồi tái sử dụng nguyên vẹn Idempotency-Key
      const binding = verifyPendingOrderBinding(existingPending, activeApiBaseUrl, targetStorage);
      if (!binding.ok) {
        return binding.result;
      }
      return executePendingOrderPost(existingPending, binding.guestToken, options, isUncertain);
    } else if (isUncertain) {
      // Còn đơn chưa rõ kết quả với nội dung khác -> KHÔNG ghi đè key cũ
      return {
        ok: false,
        kind: 'pending_conflict',
        message:
          'Bạn đang có một đơn hàng trước đó chưa xác minh được kết quả trên máy chủ. Vui lòng nhấn "Kiểm tra & hoàn tất đơn đang chờ" trước khi đặt đơn mới.',
        pendingIntent: existingPending,
      };
    } else {
      // Trường hợp `retryable_uncommitted` (VD sau 429 đã bị từ chối trước khi ghi DB) và giỏ đã đổi:
      clearPendingOrderIntent(targetStorage);
    }
  }

  let guestToken: string;
  try {
    guestToken = getOrCreateGuestToken({
      storage: targetStorage,
      crypto: options.crypto,
    });
  } catch (err) {
    return {
      ok: false,
      kind: 'guest_session_error',
      message: isGuestSessionError(err)
        ? err.message
        : 'Không thể khởi tạo phiên khách an toàn trên trình duyệt.',
    };
  }

  let idempotencyKey: string;
  try {
    idempotencyKey = generateIdempotencyKey(options.crypto);
  } catch (err) {
    return {
      ok: false,
      kind: 'guest_session_error',
      message: isGuestSessionError(err)
        ? err.message
        : 'Không thể sinh mã chống trùng lặp an toàn cho đơn hàng.',
    };
  }

  const nowIso = (options.now ?? new Date()).toISOString();
  const freshIntent: PendingOrderIntent = {
    idempotencyKey,
    payloadSignature,
    payload,
    status: 'in_flight',
    apiBaseUrl: activeApiBaseUrl,
    guestTokenFingerprint: hashGuestTokenForPending(guestToken),
    createdAt: nowIso,
    lastAttemptAt: nowIso,
  };

  return executePendingOrderPost(freshIntent, guestToken, options, false);
}

/**
 * Xác minh / gửi lại (replay an toàn) đúng ý định đặt hàng đang chờ lưu trong `tnx_pending_order_v1`,
 * kiểm tra khớp chính xác `apiBaseUrl` và dấu vân tay `X-Guest-Token`, giữ nguyên `Idempotency-Key` và `payload`.
 */
export async function retryPendingOrder(
  options: OrderApiOptions = {},
): Promise<SubmitOrderResult> {
  const activeClient = options.client ?? apiClient;
  const activeApiBaseUrl = activeClient.getBaseUrl();
  const targetStorage = resolveStorage(options);
  const existingPending = readPendingOrderIntent(targetStorage);

  if (!existingPending) {
    return {
      ok: false,
      kind: 'empty_cart',
      message: 'Không còn đơn hàng đang chờ xác minh trên trình duyệt này.',
    };
  }

  const binding = verifyPendingOrderBinding(existingPending, activeApiBaseUrl, targetStorage);
  if (!binding.ok) {
    return binding.result;
  }

  const wasPreviouslyUncertain =
    existingPending.status === 'in_flight' || existingPending.status === 'uncertain';

  return executePendingOrderPost(
    existingPending,
    binding.guestToken,
    options,
    wasPreviouslyUncertain,
  );
}

/**
 * Lấy danh sách lịch sử đơn hàng mô phỏng của phiên khách hiện tại từ `GET /api/v1/orders`.
 * Không bao giờ đọc hoặc gộp dữ liệu `tnx_demo_orders_v1` cục bộ cũ.
 */
export async function fetchOrders(
  filters: Partial<OrderHistoryFilterOptions> = {},
  options: OrderApiOptions = {},
): Promise<OrderListOut> {
  const activeClient = options.client ?? apiClient;
  const targetStorage = resolveStorage(options);
  const guestToken = getOrCreateGuestToken({
    storage: targetStorage,
    crypto: options.crypto,
  });

  const query: QueryParams = {};
  const trimmedQ = filters.query?.trim();
  if (trimmedQ) query.q = trimmedQ;
  if (filters.status && filters.status !== 'all') query.status = filters.status;
  if (filters.sort) query.sort = filters.sort;

  const response = await activeClient.get<OrderListOut>('/orders', {
    query,
    headers: {
      'X-Guest-Token': guestToken,
    },
    signal: options.signal,
  });

  return response.data;
}

/**
 * Lấy chi tiết một đơn hàng theo mã từ `GET /api/v1/orders/{order_code}`.
 * Trả `null` CHỈ khi máy chủ trả HTTP 404 (mã không tồn tại hoặc thuộc phiên khách khác).
 * Mọi lỗi mạng/timeout/401/503 đều ném lỗi ra để UI hiển thị trạng thái Lỗi + Thử lại.
 */
export async function fetchOrderByCode(
  orderCode: string,
  options: OrderApiOptions = {},
): Promise<OrderOut | null> {
  const trimmedCode = orderCode.trim();
  if (!trimmedCode) return null;

  const activeClient = options.client ?? apiClient;
  const targetStorage = resolveStorage(options);
  const guestToken = getOrCreateGuestToken({
    storage: targetStorage,
    crypto: options.crypto,
  });

  try {
    const response = await activeClient.get<OrderOut>(
      `/orders/${encodeURIComponent(trimmedCode)}`,
      {
        headers: {
          'X-Guest-Token': guestToken,
        },
        signal: options.signal,
      },
    );
    return response.data;
  } catch (err) {
    if (isApiError(err) && err.kind === 'http' && err.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Xóa toàn bộ lịch sử đơn hàng mô phỏng của phiên khách hiện tại qua `DELETE /api/v1/orders`.
 * - Từ chối chạy nếu còn đơn hàng đang chờ xác minh kết quả (`in_flight` / `uncertain`).
 * - KHÔNG chạm tới giỏ hàng (`tnx_cart_v1`).
 * - KHÔNG hoàn tồn kho và không phải nghiệp vụ hủy đơn.
 */
export async function deleteGuestOrders(
  options: OrderApiOptions = {},
): Promise<OrderDeleteOut> {
  const activeClient = options.client ?? apiClient;
  const activeApiBaseUrl = activeClient.getBaseUrl();
  const targetStorage = resolveStorage(options);

  if (hasUncertainPendingOrder(targetStorage, activeApiBaseUrl)) {
    throw new ApiError({
      kind: 'config',
      message:
        'Bạn đang có một đơn hàng chờ xác minh kết quả. Vui lòng kiểm tra lại đơn ở trang Đặt hàng trước khi xóa lịch sử để tránh mất mã chống trùng lặp.',
    });
  }

  const guestToken = getOrCreateGuestToken({
    storage: targetStorage,
    crypto: options.crypto,
  });

  const response = await activeClient.delete<OrderDeleteOut>('/orders', {
    headers: {
      'X-Guest-Token': guestToken,
    },
    signal: options.signal,
  });

  // Nếu còn key retryable_uncommitted (VD 429 cũ) của cùng môi trường, dọn luôn để không dùng lại key cũ sau khi xóa lịch sử
  const remainingPending = readPendingOrderIntent(targetStorage);
  if (
    remainingPending &&
    remainingPending.status === 'retryable_uncommitted' &&
    remainingPending.apiBaseUrl === activeApiBaseUrl
  ) {
    clearPendingOrderIntent(targetStorage);
  }

  return response.data;
}
