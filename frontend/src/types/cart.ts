import type { GrindOptionId } from './coffee';

/**
 * Dữ liệu tối giản lưu trong localStorage (không lưu giá, tồn kho hay thông tin cá nhân).
 * Giá và tồn kho luôn được đồng bộ trực tiếp từ productService.
 */
export interface StoredCartItem {
  productId: number;
  variantId: number;
  grindId: GrindOptionId;
  weightGrams: 250 | 500 | 1000;
  quantity: number;
}

/**
 * Dòng sản phẩm trong giỏ hàng sau khi đồng bộ đầy đủ thông tin, giá và tồn kho từ productService.
 */
export interface ResolvedCartItem {
  key: string;
  productId: number;
  productSlug: string;
  productName: string;
  origin: string;
  imageUrl: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  variantId: number;
  sku: string;
  weightGrams: 250 | 500 | 1000;
  grindId: GrindOptionId;
  grindLabel: string;
  unitPrice: number;
  stockQuantity: number;
  quantity: number;
  lineTotal: number;
}

export interface AddToCartInput {
  productId: number;
  variantId: number;
  grindId: GrindOptionId;
  quantity: number;
}

export type CartActionStatus = 'added' | 'merged' | 'updated' | 'removed' | 'rejected';

export interface CartActionResult {
  ok: boolean;
  status: CartActionStatus;
  message: string;
  itemKey?: string;
  currentQuantity?: number;
}

export interface CartSyncNotice {
  type: 'corrupted_storage' | 'removed_unavailable' | 'adjusted_stock';
  message: string;
}
