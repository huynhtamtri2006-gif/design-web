import type {
  AddToCartInput,
  CartActionResult,
  CartSyncNotice,
  ResolvedCartItem,
  StoredCartItem,
} from '../types/cart';
import type { GrindOptionId } from '../types/coffee';
import {
  getGrindOptionsForProduct,
  getProductAndVariantByIds,
} from './productService';

export const CART_STORAGE_KEY = 'tnx_cart_v1';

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

export interface HydratedCartState {
  storedItems: StoredCartItem[];
  resolvedItems: ResolvedCartItem[];
  notices: CartSyncNotice[];
  wasSanitized: boolean;
}

/**
 * Kiểm tra tính hợp lệ của dữ liệu giỏ hàng và đồng bộ giá + tồn kho thực tế từ productService.
 * - Loại bỏ mục hỏng cấu trúc, biến thể không còn tồn tại hoặc đã tạm hết hàng.
 * - Gộp dòng trùng (cùng variantId + grindId) và điều chỉnh số lượng không vượt tồn kho mẫu.
 */
export function hydrateCartItems(rawData: unknown): HydratedCartState {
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

    const matched = getProductAndVariantByIds(productId, variantId);
    if (!matched) {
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
      removedUnavailable = true;
      continue;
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
        'Một số biến thể trong giỏ không còn tồn tại hoặc đã tạm hết hàng nên đã được gỡ khỏi giỏ.',
    });
  }
  if (adjustedStock) {
    notices.push({
      type: 'adjusted_stock',
      message: 'Số lượng sản phẩm trong giỏ đã được điều chỉnh khớp với tồn kho mẫu hiện có.',
    });
  }

  return {
    storedItems,
    resolvedItems,
    notices,
    wasSanitized: hadInvalidEntry || removedUnavailable || adjustedStock,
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
    }));
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(cleanPayload));
    return true;
  } catch {
    return false;
  }
}

export function loadCartFromStorage(
  storage: StorageAdapter | null = getDefaultStorage(),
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

  const hydrated = hydrateCartItems(parsed);
  if (hydrated.wasSanitized) {
    saveCartToStorage(hydrated.storedItems, storage);
  }

  return hydrated;
}

export function addToCartState(
  currentItems: readonly StoredCartItem[],
  input: AddToCartInput,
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

  const matched = getProductAndVariantByIds(productId, variantId);
  if (!matched) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: 'Sản phẩm hoặc quy cách này không còn tồn tại trong danh mục.',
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
        message: `Giỏ hàng đã có đủ tối đa ${variant.stockQuantity} gói ${product.name} (${variant.weightGrams}g) theo tồn kho mẫu.`,
      },
    };
  }

  if (quantity > availableToAdd) {
    return {
      items: [...currentItems],
      result: {
        ok: false,
        status: 'rejected',
        message: `Bạn đã có ${usedByVariant} gói quy cách ${variant.weightGrams}g trong giỏ — chỉ có thể thêm tối đa ${availableToAdd} gói nữa theo tồn kho mẫu (${variant.stockQuantity} gói).`,
      },
    };
  }

  const existingIndex = currentItems.findIndex(
    (item) => getCartItemKey(item.variantId, item.grindId) === key,
  );

  if (existingIndex >= 0) {
    const nextItems = currentItems.map((item, idx) =>
      idx === existingIndex ? { ...item, quantity: item.quantity + quantity } : item,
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
    return removeCartItemState(currentItems, itemKey);
  }

  const matched = getProductAndVariantByIds(target.productId, target.variantId);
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
            : `Tồn kho mẫu cho ${product.name} (${variant.weightGrams}g) chỉ còn tối đa ${maxForThisLine} gói.`,
      },
    };
  }

  const nextItems = currentItems.map((item, idx) =>
    idx === targetIndex ? { ...item, quantity: nextQuantity } : item,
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

  const matched = getProductAndVariantByIds(target.productId, target.variantId);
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
