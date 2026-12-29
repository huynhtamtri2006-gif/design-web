import type {
  AddToCartInput,
  CartActionResult,
  CartSyncNotice,
  ResolvedCartItem,
  StoredCartItem,
} from '../types/cart';
import type { CoffeeProduct, GrindOptionId } from '../types/coffee';
import type { OrderCreateItemIn } from '../types/order';
import {
  findProductAndVariantInCatalog,
  formatVnd,
  getAllProducts,
  getGrindOptionsForProduct,
} from './productService';

export const CART_STORAGE_KEY = 'tnx_cart_v1';
export const DEDUCTED_ORDER_CODES_STORAGE_KEY = 'tnx_deducted_orders_v1';
const MAX_TRACKED_DEDUCTED_ORDERS = 20;

const VALID_GRIND_IDS: ReadonlySet<string> = new Set([
  'whole_bean',
  'phin',
  'espresso',
  'pour_over',
  'cold_brew',
]);

const VALID_WEIGHTS: ReadonlySet<number> = new Set([250, 500, 1000]);

export interface StorageAdapter {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export function getCartItemKey(variantId: number, grindId: GrindOptionId): string {
  return `${variantId}::${grindId}`;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getVariantTotalQuantity(
  items: readonly StoredCartItem[],
  variantId: number,
  excludeKey?: string,
): number {
  return items.reduce((sum, item) => {
    if (item.variantId !== variantId) return sum;
    if (excludeKey && getCartItemKey(item.variantId, item.grindId) === excludeKey) return sum;
    return sum + item.quantity;
  }, 0);
}

export interface RawStoredCartResult {
  storedItems: StoredCartItem[];
  notices: CartSyncNotice[];
  wasSanitized: boolean;
}

export interface HydratedCartState {
  storedItems: StoredCartItem[];
  resolvedItems: ResolvedCartItem[];
  notices: CartSyncNotice[];
  wasSanitized: boolean;
}

/**
 * Đọc & kiểm tra cú pháp thuần túy của dữ liệu giỏ hàng lưu trong localStorage
 * mà KHÔNG phụ thuộc danh mục Backend.
 * - Bảo đảm KHÔNG BAO GIỜ xóa nhầm giỏ hàng chỉ vì Backend chưa tải xong hoặc tạm lỗi.
 * - Chỉ dọn các mục hỏng JSON / sai kiểu dữ liệu cơ bản.
 */
export function readRawCartFromStorage(
  storage: StorageAdapter | null = getDefaultStorage(),
): RawStoredCartResult {
  if (!storage) {
    return { storedItems: [], notices: [], wasSanitized: false };
  }

  let rawText: string | null = null;
  try {
    rawText = storage.getItem(CART_STORAGE_KEY);
  } catch {
    return { storedItems: [], notices: [], wasSanitized: false };
  }

  if (!rawText) {
    return { storedItems: [], notices: [], wasSanitized: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    saveCartToStorage([], storage);
    return {
      storedItems: [],
      notices: [
        {
          type: 'corrupted_storage',
          message:
            'Dữ liệu giỏ hàng lưu trên trình duyệt bị lỗi định dạng và đã được đặt lại an toàn.',
        },
      ],
      wasSanitized: true,
    };
  }

  if (!Array.isArray(parsed)) {
    saveCartToStorage([], storage);
    return {
      storedItems: [],
      notices: [
        {
          type: 'corrupted_storage',
          message:
            'Dữ liệu giỏ hàng lưu trước đó không hợp lệ và đã được đặt lại an toàn.',
        },
      ],
      wasSanitized: true,
    };
  }

  const storedItems: StoredCartItem[] = [];
  const indexByKey = new Map<string, number>();
  let hadInvalidEntry = false;

  for (const entry of parsed) {
    if (!isPlainRecord(entry)) {
      hadInvalidEntry = true;
      continue;
    }

    const productId = entry.productId;
    const variantId = entry.variantId;
    const grindId = entry.grindId;
    const rawWeight = entry.weightGrams;
    const rawQuantity = entry.quantity;
    const rawObservedPrice = entry.lastObservedUnitPrice;

    if (
      typeof productId !== 'number' ||
      !Number.isInteger(productId) ||
      productId <= 0 ||
      typeof variantId !== 'number' ||
      !Number.isInteger(variantId) ||
      variantId <= 0 ||
      typeof grindId !== 'string' ||
      !VALID_GRIND_IDS.has(grindId) ||
      typeof rawQuantity !== 'number' ||
      !Number.isInteger(rawQuantity) ||
      rawQuantity <= 0
    ) {
      hadInvalidEntry = true;
      continue;
    }

    const weightGrams: 250 | 500 | 1000 =
      typeof rawWeight === 'number' && VALID_WEIGHTS.has(rawWeight)
        ? (rawWeight as 250 | 500 | 1000)
        : 250;
    if (weightGrams !== rawWeight) {
      hadInvalidEntry = true;
    }

    const lastObservedUnitPrice =
      typeof rawObservedPrice === 'number' &&
      Number.isFinite(rawObservedPrice) &&
      rawObservedPrice > 0
        ? Math.trunc(rawObservedPrice)
        : undefined;

    const typedGrindId = grindId as GrindOptionId;
    const key = getCartItemKey(variantId, typedGrindId);
    const existingIndex = indexByKey.get(key);

    if (existingIndex !== undefined) {
      storedItems[existingIndex] = {
        ...storedItems[existingIndex],
        quantity: storedItems[existingIndex].quantity + rawQuantity,
      };
      hadInvalidEntry = true;
      continue;
    }

    indexByKey.set(key, storedItems.length);
    storedItems.push({
      productId,
      variantId,
      grindId: typedGrindId,
      weightGrams,
      quantity: rawQuantity,
      ...(lastObservedUnitPrice !== undefined ? { lastObservedUnitPrice } : {}),
    });
  }

  const notices: CartSyncNotice[] = [];
  if (hadInvalidEntry) {
    saveCartToStorage(storedItems, storage);
    notices.push({
      type: 'corrupted_storage',
      message: 'Một số dữ liệu giỏ hàng không hợp lệ đã được tự động làm sạch.',
    });
  }

  return {
    storedItems,
    notices,
    wasSanitized: hadInvalidEntry,
  };
}

/**
 * Đối chiếu & hydrate giỏ hàng từ dữ liệu lưu cục bộ với danh mục sản phẩm THẬT từ Product API.
 * - Chỉ chạy SAU KHI tải thành công danh mục từ Backend.
 * - Không bao giờ tin giá hay tồn kho cũ lưu trong trình duyệt.
 * - Phát sinh thông báo cụ thể khi: sản phẩm ngừng bán/không còn tồn tại, tạm hết hàng,
 *   đổi đơn giá so với lần xem trước, hoặc số lượng vượt tồn kho hiện tại.
 */
export function hydrateCartItems(
  rawData: unknown,
  catalog: readonly CoffeeProduct[] = getAllProducts(),
): HydratedCartState {
  if (!Array.isArray(rawData)) {
    return {
      storedItems: [],
      resolvedItems: [],
      notices: [
        {
          type: 'corrupted_storage',
          message:
            'Dữ liệu giỏ hàng lưu trước đó không hợp lệ và đã được đặt lại an toàn.',
        },
      ],
      wasSanitized: true,
    };
  }

  const storedItems: StoredCartItem[] = [];
  const resolvedItems: ResolvedCartItem[] = [];
  const usedByVariant = new Map<number, number>();
  const indexByKey = new Map<string, number>();

  let removedUnavailable = false;
  const outOfStockNames: string[] = [];
  const priceChangeMessages: string[] = [];
  let adjustedStock = false;
  let hadInvalidEntry = false;

  for (const entry of rawData) {
    if (!isPlainRecord(entry)) {
      hadInvalidEntry = true;
      continue;
    }

    const productId = entry.productId;
    const variantId = entry.variantId;
    const grindId = entry.grindId;
    const rawQuantity = entry.quantity;
    const lastObservedUnitPrice =
      typeof entry.lastObservedUnitPrice === 'number' &&
      Number.isFinite(entry.lastObservedUnitPrice) &&
      entry.lastObservedUnitPrice > 0
        ? Math.trunc(entry.lastObservedUnitPrice)
        : undefined;

    if (
      typeof productId !== 'number' ||
      !Number.isInteger(productId) ||
      typeof variantId !== 'number' ||
      !Number.isInteger(variantId) ||
      typeof grindId !== 'string' ||
      typeof rawQuantity !== 'number' ||
      !Number.isInteger(rawQuantity) ||
      rawQuantity <= 0
    ) {
      hadInvalidEntry = true;
      continue;
    }

    const matched = findProductAndVariantInCatalog(catalog, productId, variantId);
    if (!matched || matched.product.isActive === false || matched.variant.isActive === false) {
      removedUnavailable = true;
      continue;
    }

    const { product, variant } = matched;
    const validGrinds = getGrindOptionsForProduct(product);
    const matchedGrind = validGrinds.find((option) => option.id === grindId);
    if (!matchedGrind) {
      removedUnavailable = true;
      continue;
    }

    if (variant.stockQuantity <= 0) {
      const label = `${product.name} (${variant.weightGrams}g)`;
      if (!outOfStockNames.includes(label)) {
        outOfStockNames.push(label);
      }
      continue;
    }

    if (lastObservedUnitPrice !== undefined && lastObservedUnitPrice !== variant.price) {
      priceChangeMessages.push(
        `Đơn giá của ${product.name} (${variant.weightGrams}g) đã cập nhật từ ${formatVnd(lastObservedUnitPrice)} thành ${formatVnd(variant.price)} theo danh mục hiện tại.`,
      );
    }

    const alreadyUsed = usedByVariant.get(variant.id) ?? 0;
    const remainingStock = variant.stockQuantity - alreadyUsed;
    if (remainingStock <= 0) {
      adjustedStock = true;
      continue;
    }

    const safeQuantity = Math.min(rawQuantity, remainingStock);
    if (safeQuantity < rawQuantity) {
      adjustedStock = true;
    }

    const key = getCartItemKey(variant.id, matchedGrind.id);
    const existingIndex = indexByKey.get(key);

    if (existingIndex !== undefined) {
      const mergedQuantity = storedItems[existingIndex].quantity + safeQuantity;
      storedItems[existingIndex] = {
        ...storedItems[existingIndex],
        quantity: mergedQuantity,
        lastObservedUnitPrice: variant.price,
      };
      resolvedItems[existingIndex] = {
        ...resolvedItems[existingIndex],
        quantity: mergedQuantity,
        lineTotal: variant.price * mergedQuantity,
      };
      usedByVariant.set(variant.id, alreadyUsed + safeQuantity);
      hadInvalidEntry = true;
      continue;
    }

    const nextStored: StoredCartItem = {
      productId: product.id,
      variantId: variant.id,
      grindId: matchedGrind.id,
      weightGrams: variant.weightGrams,
      quantity: safeQuantity,
      lastObservedUnitPrice: variant.price,
    };

    const nextResolved: ResolvedCartItem = {
      key,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      origin: product.origin,
      imageUrl: product.imageUrl,
      imageAlt: product.imageAlt,
      imageWidth: product.imageWidth,
      imageHeight: product.imageHeight,
      variantId: variant.id,
      sku: variant.sku,
      weightGrams: variant.weightGrams,
      grindId: matchedGrind.id,
      grindLabel: matchedGrind.label,
      unitPrice: variant.price,
      stockQuantity: variant.stockQuantity,
      quantity: safeQuantity,
      lineTotal: variant.price * safeQuantity,
    };

    indexByKey.set(key, storedItems.length);
    storedItems.push(nextStored);
    resolvedItems.push(nextResolved);
    usedByVariant.set(variant.id, alreadyUsed + safeQuantity);

    if (entry.weightGrams !== variant.weightGrams) {
      hadInvalidEntry = true;
    }
  }

  const notices: CartSyncNotice[] = [];
  if (hadInvalidEntry) {
    notices.push({
      type: 'corrupted_storage',
      message: 'Một số dữ liệu giỏ hàng không hợp lệ đã được tự động làm sạch.',
    });
  }
  if (removedUnavailable) {
    notices.push({
      type: 'removed_unavailable',
      message:
        'Một số sản phẩm hoặc quy cách trong giỏ không còn mở bán trong danh mục nên đã được gỡ khỏi giỏ.',
    });
  }
  if (outOfStockNames.length > 0) {
    notices.push({
      type: 'removed_out_of_stock',
      message: `Sản phẩm đã tạm hết hàng và được gỡ khỏi giỏ: ${outOfStockNames.join(', ')}.`,
    });
  }
  for (const priceMsg of priceChangeMessages) {
    notices.push({
      type: 'price_changed',
      message: priceMsg,
    });
  }
  if (adjustedStock) {
    notices.push({
      type: 'adjusted_stock',
      message: 'Số lượng sản phẩm trong giỏ đã được điều chỉnh khớp với tồn kho hiện có trên máy chủ.',
    });
  }

  const priceMetadataChanged =
    priceChangeMessages.length > 0 ||
    rawData.some(
      (entry) => isPlainRecord(entry) && entry.lastObservedUnitPrice === undefined,
    );

  return {
    storedItems,
    resolvedItems,
    notices,
    wasSanitized:
      hadInvalidEntry ||
      removedUnavailable ||
      outOfStockNames.length > 0 ||
      adjustedStock ||
      priceMetadataChanged,
  };
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function saveCartToStorage(
  items: readonly StoredCartItem[],
  storage: StorageAdapter | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const cleanPayload: StoredCartItem[] = items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      grindId: item.grindId,
      weightGrams: item.weightGrams,
      quantity: item.quantity,
      ...(item.lastObservedUnitPrice !== undefined
        ? { lastObservedUnitPrice: item.lastObservedUnitPrice }
        : {}),
    }));
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(cleanPayload));
    return true;
  } catch {
    return false;
  }
}

export function loadCartFromStorage(
  storage: StorageAdapter | null = getDefaultStorage(),
  catalog: readonly CoffeeProduct[] = getAllProducts(),
): HydratedCartState {
  if (!storage) {
    return { storedItems: [], resolvedItems: [], notices: [], wasSanitized: false };
  }

  let rawText: string | null = null;
  try {
    rawText = storage.getItem(CART_STORAGE_KEY);
  } catch {
    return { storedItems: [], resolvedItems: [], notices: [], wasSanitized: false };
  }

  if (!rawText) {
    return { storedItems: [], resolvedItems: [], notices: [], wasSanitized: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    saveCartToStorage([], storage);
    return {
      storedItems: [],
      resolvedItems: [],
      notices: [
        {
          type: 'corrupted_storage',
          message:
            'Dữ liệu giỏ hàng lưu trên trình duyệt bị lỗi định dạng và đã được đặt lại an toàn.',
        },
      ],
      wasSanitized: true,
    };
  }

  const hydrated = hydrateCartItems(parsed, catalog);
  if (hydrated.wasSanitized) {
    saveCartToStorage(hydrated.storedItems, storage);
  }

  return hydrated;
}

export function addToCartState(
  currentItems: readonly StoredCartItem[],
  input: AddToCartInput,
  catalog: readonly CoffeeProduct[] = getAllProducts(),
): { items: StoredCartItem[]; result: CartActionResult } {
  const { productId, variantId, grindId, quantity } = input;

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Số lượng thêm vào giỏ cần lớn hơn 0.',
      },
    };
  }

  const matched = findProductAndVariantInCatalog(catalog, productId, variantId);
  if (!matched || matched.product.isActive === false || matched.variant.isActive === false) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Sản phẩm hoặc quy cách này không còn mở bán trong danh mục.',
      },
    };
  }

  const { product, variant } = matched;
  const grindOption = getGrindOptionsForProduct(product).find((option) => option.id === grindId);
  if (!grindOption) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Độ xay bạn chọn không phù hợp với sản phẩm này.',
      },
    };
  }

  if (variant.stockQuantity <= 0) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: `${product.name} (${variant.weightGrams}g) hiện tạm hết hàng.`,
      },
    };
  }

  const key = getCartItemKey(variant.id, grindOption.id);
  const usedByVariant = getVariantTotalQuantity(currentItems, variant.id);
  const availableToAdd = variant.stockQuantity - usedByVariant;

  if (availableToAdd <= 0) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: `Giỏ hàng đã có đủ tối đa ${variant.stockQuantity} gói ${product.name} (${variant.weightGrams}g) theo tồn kho hiện có.`,
      },
    };
  }

  if (quantity > availableToAdd) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: `Bạn đã có ${usedByVariant} gói quy cách ${variant.weightGrams}g trong giỏ — chỉ có thể thêm tối đa ${availableToAdd} gói nữa theo tồn kho hiện có (${variant.stockQuantity} gói).`,
      },
    };
  }

  const existingIndex = currentItems.findIndex(
    (item) => getCartItemKey(item.variantId, item.grindId) === key,
  );

  if (existingIndex >= 0) {
    const nextItems = currentItems.map((item, idx) =>
      idx === existingIndex
        ? {
            ...item,
            quantity: item.quantity + quantity,
            lastObservedUnitPrice: variant.price,
          }
        : item,
    );
    const updatedQty = nextItems[existingIndex].quantity;
    return {
      items: nextItems,
      result: {
        ok: true,
        status: 'merged',
        itemKey: key,
        currentQuantity: updatedQty,
        message: `Đã cộng dồn thêm ${quantity} gói ${product.name} (${variant.weightGrams}g · ${grindOption.label}) — hiện có ${updatedQty} gói trong giỏ.`,
      },
    };
  }

  const nextItem: StoredCartItem = {
    productId: product.id,
    variantId: variant.id,
    grindId: grindOption.id,
    weightGrams: variant.weightGrams,
    quantity,
    lastObservedUnitPrice: variant.price,
  };

  return {
    items: [...currentItems, nextItem],
    result: {
      ok: true,
      status: 'added',
      itemKey: key,
      currentQuantity: quantity,
      message: `Đã thêm ${quantity} gói ${product.name} (${variant.weightGrams}g · ${grindOption.label}) vào giỏ hàng.`,
    },
  };
}

export function updateCartItemQuantityState(
  currentItems: readonly StoredCartItem[],
  itemKey: string,
  nextQuantity: number,
  catalog: readonly CoffeeProduct[] = getAllProducts(),
): { items: StoredCartItem[]; result: CartActionResult } {
  const targetIndex = currentItems.findIndex(
    (item) => getCartItemKey(item.variantId, item.grindId) === itemKey,
  );

  if (targetIndex < 0) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Không tìm thấy sản phẩm cần cập nhật trong giỏ hàng.',
      },
    };
  }

  const target = currentItems[targetIndex];
  if (!Number.isInteger(nextQuantity)) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Số lượng cập nhật không hợp lệ.',
      },
    };
  }

  if (nextQuantity <= 0) {
    return removeCartItemState(currentItems, itemKey, catalog);
  }

  const matched = findProductAndVariantInCatalog(catalog, target.productId, target.variantId);
  if (!matched || matched.variant.stockQuantity <= 0) {
    const cleaned = currentItems.filter((_, idx) => idx !== targetIndex);
    return {
      items: cleaned,
      result: {
        ok: false,
        status: 'removed',
        itemKey,
        message: 'Biến thể này hiện không còn khả dụng và đã được gỡ khỏi giỏ hàng.',
      },
    };
  }

  const { product, variant } = matched;
  const usedByOtherLines = getVariantTotalQuantity(currentItems, variant.id, itemKey);
  const maxForThisLine = variant.stockQuantity - usedByOtherLines;

  if (nextQuantity > maxForThisLine) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        itemKey,
        currentQuantity: target.quantity,
        message:
          usedByOtherLines > 0
            ? `Quy cách ${variant.weightGrams}g chỉ còn tối đa ${maxForThisLine} gói cho dòng này (vì có ${usedByOtherLines} gói ở độ xay khác trong giỏ).`
            : `Tồn kho hiện có cho ${product.name} (${variant.weightGrams}g) chỉ còn tối đa ${maxForThisLine} gói.`,
      },
    };
  }

  const nextItems = currentItems.map((item, idx) =>
    idx === targetIndex
      ? { ...item, quantity: nextQuantity, lastObservedUnitPrice: variant.price }
      : item,
  );

  return {
    items: nextItems,
    result: {
      ok: true,
      status: 'updated',
      itemKey,
      currentQuantity: nextQuantity,
      message: `Đã cập nhật số lượng ${product.name} (${variant.weightGrams}g) thành ${nextQuantity} gói.`,
    },
  };
}

export function removeCartItemState(
  currentItems: readonly StoredCartItem[],
  itemKey: string,
  catalog: readonly CoffeeProduct[] = getAllProducts(),
): { items: StoredCartItem[]; result: CartActionResult } {
  const target = currentItems.find(
    (item) => getCartItemKey(item.variantId, item.grindId) === itemKey,
  );

  if (!target) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Sản phẩm không còn trong giỏ hàng.',
      },
    };
  }

  const matched = findProductAndVariantInCatalog(catalog, target.productId, target.variantId);
  const nextItems = currentItems.filter(
    (item) => getCartItemKey(item.variantId, item.grindId) !== itemKey,
  );

  return {
    items: nextItems,
    result: {
      ok: true,
      status: 'removed',
      itemKey,
      message: matched
        ? `Đã xóa ${matched.product.name} (${matched.variant.weightGrams}g) khỏi giỏ hàng.`
        : 'Đã xóa sản phẩm khỏi giỏ hàng.',
    },
  };
}

export function getCartTotals(items: readonly ResolvedCartItem[]): {
  totalItems: number;
  totalAmount: number;
} {
  return items.reduce(
    (acc, item) => ({
      totalItems: acc.totalItems + item.quantity,
      totalAmount: acc.totalAmount + item.lineTotal,
    }),
    { totalItems: 0, totalAmount: 0 },
  );
}

/**
 * Chỉ trừ các dòng hàng / số lượng thuộc đơn đã được Backend xác nhận thành công.
 * Bảo toàn toàn bộ sản phẩm mới được người dùng thêm vào giỏ trong lúc chờ xử lý đơn.
 */
export function subtractOrderedItemsFromCartState(
  currentItems: readonly StoredCartItem[],
  orderedItems: readonly OrderCreateItemIn[],
): StoredCartItem[] {
  const remainingToSubtract = new Map<string, number>();

  for (const ordered of orderedItems) {
    if (!Number.isInteger(ordered.quantity) || ordered.quantity <= 0) continue;
    const key = getCartItemKey(ordered.variantId, ordered.grindCode);
    remainingToSubtract.set(key, (remainingToSubtract.get(key) ?? 0) + ordered.quantity);
  }

  if (remainingToSubtract.size === 0) {
    return [...currentItems];
  }

  const nextItems: StoredCartItem[] = [];
  for (const item of currentItems) {
    const key = getCartItemKey(item.variantId, item.grindId);
    const toDeduct = remainingToSubtract.get(key) ?? 0;
    if (toDeduct <= 0) {
      nextItems.push(item);
      continue;
    }

    const leftover = item.quantity - toDeduct;
    if (leftover > 0) {
      nextItems.push({ ...item, quantity: leftover });
      remainingToSubtract.set(key, 0);
    } else {
      remainingToSubtract.set(key, toDeduct - item.quantity);
    }
  }

  return nextItems;
}

function readDeductedOrderCodes(storage: StorageAdapter | null): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(DEDUCTED_ORDER_CODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0);
  } catch {
    return [];
  }
}

/**
 * Trừ giỏ hàng mang tính idempotent theo `orderCode`:
 * mỗi `orderCode` đã xác nhận chỉ được phép trừ khỏi giỏ hàng tối đa MỘT lần duy nhất,
 * ngăn trừ lặp nhiều lần khi phục hồi hoặc khi nhiều tab cùng nhận replay 200 OK.
 */
export function deductOrderedItemsOnce(params: {
  currentItems: readonly StoredCartItem[];
  orderedItems: readonly OrderCreateItemIn[];
  orderCode: string;
  storage?: StorageAdapter | null;
}): { items: StoredCartItem[]; deducted: boolean } {
  const { currentItems, orderedItems, orderCode, storage = getDefaultStorage() } = params;
  const trimmedCode = orderCode.trim();

  if (trimmedCode) {
    const seen = readDeductedOrderCodes(storage);
    if (seen.includes(trimmedCode)) {
      return { items: [...currentItems], deducted: false };
    }

    const nextItems = subtractOrderedItemsFromCartState(currentItems, orderedItems);
    saveCartToStorage(nextItems, storage);

    if (storage) {
      try {
        const updatedSeen = [trimmedCode, ...seen].slice(0, MAX_TRACKED_DEDUCTED_ORDERS);
        storage.setItem(DEDUCTED_ORDER_CODES_STORAGE_KEY, JSON.stringify(updatedSeen));
      } catch {
        // Không làm hỏng luồng xác nhận đơn nếu bộ nhớ lưu dấu bị hạn chế
      }
    }
    return { items: nextItems, deducted: true };
  }

  const nextItems = subtractOrderedItemsFromCartState(currentItems, orderedItems);
  saveCartToStorage(nextItems, storage);
  return { items: nextItems, deducted: true };
}
