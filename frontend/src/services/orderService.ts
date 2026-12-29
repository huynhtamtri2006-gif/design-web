import type { CoffeeProduct } from '../types/coffee';
import type { StoredCartItem } from '../types/cart';
import type {
  CheckoutFieldName,
  CheckoutFormErrors,
  CheckoutFormInput,
  CreateSimulatedOrderResult,
  DemoOrderRecord,
  DemoOrderStatus,
  LoadedDemoOrdersResult,
  OrderHistoryFilterOptions,
  OrderItemSnapshot,
} from '../types/order';
import type { StorageAdapter } from './cartService';
import {
  findProductAndVariantInCatalog,
  getGrindOptionsForProduct,
  getProductAndVariantByIds,
} from './productService';

export const DEMO_ORDERS_STORAGE_KEY = 'tnx_demo_orders_v1';

const MAX_STORED_DEMO_ORDERS = 20;

const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/;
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
 * Dữ liệu giả lập cho phép người dùng điền nhanh khi kiểm thử giao diện demo.
 */
export const SAMPLE_DEMO_CHECKOUT_FORM: CheckoutFormInput = {
  fullName: 'Nguyễn Minh Mẫu',
  phone: '0912345678',
  email: 'kiemthu.demo@example.com',
  province: 'TP. Hồ Chí Minh',
  address: '12 Đường Minh Họa, Phường 1, Quận 3',
  note: 'Đơn kiểm thử giao diện — không giao hàng thật.',
};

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

export interface CheckoutValidationResult {
  valid: boolean;
  normalized: CheckoutFormInput;
  errors: CheckoutFormErrors;
  firstErrorField: CheckoutFieldName | null;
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

function randomCodeSuffix(length = 4): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';

  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      result += alphabet[bytes[i] % alphabet.length];
    }
    return result;
  }

  for (let i = 0; i < length; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

export function generateDemoOrderCode(
  existingCodes: readonly string[] = [],
  now: Date = new Date(),
): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const existingSet = new Set(existingCodes);

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `TNX-DEMO-${yyyy}${mm}${dd}-${randomCodeSuffix(4)}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  return `TNX-DEMO-${yyyy}${mm}${dd}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidOrderSnapshot(value: unknown): value is OrderItemSnapshot {
  if (!isPlainRecord(value)) return false;
  return (
    typeof value.productId === 'number' &&
    typeof value.productSlug === 'string' &&
    typeof value.productName === 'string' &&
    typeof value.variantId === 'number' &&
    typeof value.sku === 'string' &&
    (value.weightGrams === 250 || value.weightGrams === 500 || value.weightGrams === 1000) &&
    typeof value.grindId === 'string' &&
    typeof value.grindLabel === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    typeof value.unitPrice === 'number' &&
    value.unitPrice >= 0 &&
    typeof value.lineTotal === 'number' &&
    value.lineTotal >= 0
  );
}

function isValidDemoOrderRecord(value: unknown): value is DemoOrderRecord {
  if (!isPlainRecord(value)) return false;
  return (
    typeof value.orderCode === 'string' &&
    value.isSimulated === true &&
    value.status === 'cho_xac_nhan_demo' &&
    typeof value.statusLabel === 'string' &&
    value.paymentMethod === 'cod_simulated' &&
    typeof value.paymentMethodLabel === 'string' &&
    typeof value.createdAt === 'string' &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isValidOrderSnapshot) &&
    typeof value.totalItems === 'number' &&
    typeof value.subtotalAmount === 'number' &&
    typeof value.shippingNote === 'string'
  );
}

export const DEMO_ORDER_STATUS_LABELS: Record<DemoOrderStatus, string> = {
  cho_xac_nhan_demo: 'Chờ xác nhận (mô phỏng)',
};

export function formatOrderDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function loadDemoOrdersWithStatus(
  storage: StorageAdapter | null = getDefaultStorage(),
): LoadedDemoOrdersResult {
  if (!storage) {
    return { orders: [], hadInvalidData: false, notice: null };
  }

  let rawText: string | null = null;
  try {
    rawText = storage.getItem(DEMO_ORDERS_STORAGE_KEY);
  } catch {
    return { orders: [], hadInvalidData: false, notice: null };
  }

  if (!rawText) {
    return { orders: [], hadInvalidData: false, notice: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    saveDemoOrdersToStorage([], storage);
    return {
      orders: [],
      hadInvalidData: true,
      notice:
        'Dữ liệu lịch sử đơn hàng mô phỏng lưu trên trình duyệt bị lỗi định dạng và đã được làm sạch an toàn.',
    };
  }

  if (!Array.isArray(parsed)) {
    saveDemoOrdersToStorage([], storage);
    return {
      orders: [],
      hadInvalidData: true,
      notice:
        'Dữ liệu lịch sử đơn hàng mô phỏng lưu trên trình duyệt không hợp lệ và đã được làm sạch an toàn.',
    };
  }

  const validOrders = parsed.filter(isValidDemoOrderRecord);
  const hadInvalidEntries = validOrders.length !== parsed.length;

  if (hadInvalidEntries) {
    saveDemoOrdersToStorage(validOrders, storage);
    return {
      orders: validOrders,
      hadInvalidData: true,
      notice: 'Một số bản ghi đơn hàng mô phỏng không hợp lệ đã được tự động bỏ qua.',
    };
  }

  return {
    orders: validOrders,
    hadInvalidData: false,
    notice: null,
  };
}

export function loadDemoOrdersFromStorage(
  storage: StorageAdapter | null = getDefaultStorage(),
): DemoOrderRecord[] {
  return loadDemoOrdersWithStatus(storage).orders;
}

/**
 * Chỉ xóa khóa lịch sử đơn hàng demo (`tnx_demo_orders_v1`),
 * tuyệt đối không ảnh hưởng tới giỏ hàng (`tnx_cart_v1`) hay dữ liệu localStorage khác.
 */
export function clearDemoOrderHistory(
  storage: StorageAdapter | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    if (typeof storage.removeItem === 'function') {
      storage.removeItem(DEMO_ORDERS_STORAGE_KEY);
    } else {
      storage.setItem(DEMO_ORDERS_STORAGE_KEY, '[]');
    }
    return true;
  } catch {
    return false;
  }
}

export function filterAndSortDemoOrders(
  orders: readonly DemoOrderRecord[],
  options: OrderHistoryFilterOptions,
): DemoOrderRecord[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  const filtered = orders.filter((order) => {
    if (options.status !== 'all' && order.status !== options.status) return false;
    if (normalizedQuery && !order.orderCode.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const timeA = Date.parse(a.createdAt) || 0;
    const timeB = Date.parse(b.createdAt) || 0;
    if (timeA !== timeB) {
      return options.sort === 'newest' ? timeB - timeA : timeA - timeB;
    }
    return a.orderCode.localeCompare(b.orderCode);
  });
}

/**
 * Chỉ lưu các trường không nhạy cảm của đơn hàng mô phỏng vào localStorage.
 * Không bao giờ lưu tên, số điện thoại, email, tỉnh/thành, địa chỉ hay ghi chú cá nhân.
 */
export function saveDemoOrdersToStorage(
  orders: readonly DemoOrderRecord[],
  storage: StorageAdapter | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const cleanOrders: DemoOrderRecord[] = orders.slice(0, MAX_STORED_DEMO_ORDERS).map((order) => ({
      orderCode: order.orderCode,
      isSimulated: true,
      status: order.status,
      statusLabel: order.statusLabel,
      paymentMethod: order.paymentMethod,
      paymentMethodLabel: order.paymentMethodLabel,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        productId: item.productId,
        productSlug: item.productSlug,
        productName: item.productName,
        variantId: item.variantId,
        sku: item.sku,
        weightGrams: item.weightGrams,
        grindId: item.grindId,
        grindLabel: item.grindLabel,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      })),
      totalItems: order.totalItems,
      subtotalAmount: order.subtotalAmount,
      shippingNote: order.shippingNote,
    }));
    storage.setItem(DEMO_ORDERS_STORAGE_KEY, JSON.stringify(cleanOrders));
    return true;
  } catch {
    return false;
  }
}

export function getDemoOrderByCode(
  orderCode: string,
  storage: StorageAdapter | null = getDefaultStorage(),
): DemoOrderRecord | undefined {
  return loadDemoOrdersFromStorage(storage).find((order) => order.orderCode === orderCode);
}

/**
 * Tạo bản ghi đơn hàng mô phỏng trên Frontend:
 * 1. Validate biểu mẫu thông tin nhận hàng.
 * 2. Kiểm tra lại toàn bộ sản phẩm, biến thể, độ xay và tồn kho mẫu từ productService.
 * 3. Tính tổng tiền hoàn toàn từ giá trong productService (không tin giá truyền từ client).
 * 4. Lưu lịch sử đơn hàng demo KHÔNG chứa thông tin cá nhân vào localStorage.
 */
export function createSimulatedOrder(params: {
  form: CheckoutFormInput;
  cartItems: readonly StoredCartItem[];
  catalog?: readonly CoffeeProduct[];
  storage?: StorageAdapter | null;
  now?: Date;
}): CreateSimulatedOrderResult {
  const { form, cartItems, catalog, storage = getDefaultStorage(), now = new Date() } = params;

  const validation = validateCheckoutForm(form);
  if (!validation.valid) {
    return {
      ok: false,
      reason: 'validation_error',
      message: 'Vui lòng kiểm tra lại các trường thông tin còn thiếu hoặc chưa đúng định dạng.',
      fieldErrors: validation.errors,
      firstErrorField: validation.firstErrorField,
    };
  }

  if (cartItems.length === 0) {
    return {
      ok: false,
      reason: 'empty_cart',
      message: 'Giỏ hàng của bạn đang trống. Vui lòng chọn sản phẩm trước khi đặt hàng.',
    };
  }

  const snapshots: OrderItemSnapshot[] = [];
  const usedByVariant = new Map<number, number>();

  for (const item of cartItems) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return {
        ok: false,
        reason: 'inventory_error',
        message: 'Số lượng sản phẩm trong giỏ không hợp lệ. Vui lòng kiểm tra lại giỏ hàng.',
      };
    }

    const matched = catalog
      ? findProductAndVariantInCatalog(catalog, item.productId, item.variantId)
      : getProductAndVariantByIds(item.productId, item.variantId);
    if (!matched) {
      return {
        ok: false,
        reason: 'inventory_error',
        message:
          'Một sản phẩm hoặc quy cách trong giỏ không còn tồn tại trong danh mục. Vui lòng quay lại giỏ hàng để cập nhật.',
      };
    }

    const { product, variant } = matched;
    const matchedGrind = getGrindOptionsForProduct(product).find(
      (option) => option.id === item.grindId,
    );
    if (!matchedGrind) {
      return {
        ok: false,
        reason: 'inventory_error',
        message: `Độ xay đã chọn không còn phù hợp với ${product.name}. Vui lòng kiểm tra lại giỏ hàng.`,
      };
    }

    if (variant.stockQuantity <= 0) {
      return {
        ok: false,
        reason: 'inventory_error',
        message: `${product.name} (${variant.weightGrams}g) hiện đã tạm hết hàng. Vui lòng gỡ khỏi giỏ trước khi đặt hàng.`,
      };
    }

    const nextVariantTotal = (usedByVariant.get(variant.id) ?? 0) + item.quantity;
    if (nextVariantTotal > variant.stockQuantity) {
      return {
        ok: false,
        reason: 'inventory_error',
        message: `Tổng số lượng ${product.name} (${variant.weightGrams}g) trong giỏ (${nextVariantTotal} gói) vượt quá tồn kho mẫu hiện có (${variant.stockQuantity} gói).`,
      };
    }
    usedByVariant.set(variant.id, nextVariantTotal);

    snapshots.push({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: variant.id,
      sku: variant.sku,
      weightGrams: variant.weightGrams,
      grindId: matchedGrind.id,
      grindLabel: matchedGrind.label,
      quantity: item.quantity,
      unitPrice: variant.price,
      lineTotal: variant.price * item.quantity,
    });
  }

  const existingOrders = loadDemoOrdersFromStorage(storage);
  const orderCode = generateDemoOrderCode(
    existingOrders.map((item) => item.orderCode),
    now,
  );

  const totalItems = snapshots.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalAmount = snapshots.reduce((sum, item) => sum + item.lineTotal, 0);

  const order: DemoOrderRecord = {
    orderCode,
    isSimulated: true,
    status: 'cho_xac_nhan_demo',
    statusLabel: 'Chờ xác nhận (mô phỏng)',
    paymentMethod: 'cod_simulated',
    paymentMethodLabel: 'COD — Thanh toán khi nhận hàng (mô phỏng)',
    createdAt: now.toISOString(),
    items: snapshots,
    totalItems,
    subtotalAmount,
    shippingNote: 'Chưa tính phí giao hàng trong bản mô phỏng.',
  };

  saveDemoOrdersToStorage([order, ...existingOrders], storage);

  return {
    ok: true,
    order,
  };
}
