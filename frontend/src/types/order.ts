import type { GrindOptionId } from './coffee';

/**
 * Chỉ triển khai duy nhất COD mô phỏng ở Giai đoạn 2.2C (không ví điện tử, thẻ hay QR).
 */
export type PaymentMethod = 'cod_simulated';

export type DemoOrderStatus = 'cho_xac_nhan_demo';

export type OrderHistorySort = 'newest' | 'oldest';

export type OrderStatusFilter = 'all' | DemoOrderStatus;

export interface OrderHistoryFilterOptions {
  query: string;
  status: OrderStatusFilter;
  sort: OrderHistorySort;
}

export interface LoadedDemoOrdersResult {
  orders: DemoOrderRecord[];
  hadInvalidData: boolean;
  notice: string | null;
}

export interface CheckoutFormInput {
  fullName: string;
  phone: string;
  email: string;
  province: string;
  address: string;
  note: string;
}

export type CheckoutFieldName = keyof CheckoutFormInput;

export type CheckoutFormErrors = Partial<Record<CheckoutFieldName, string>>;

/**
 * Snapshot sản phẩm tại thời điểm đặt hàng mô phỏng (khớp cấu trúc order_items của Giai đoạn 4).
 * Không chứa thông tin cá nhân nhạy cảm.
 */
export interface OrderItemSnapshot {
  productId: number;
  productSlug: string;
  productName: string;
  variantId: number;
  sku: string;
  weightGrams: 250 | 500 | 1000;
  grindId: GrindOptionId;
  grindLabel: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/**
 * Bản ghi đơn hàng mô phỏng lưu cục bộ cho trang xác nhận & chuẩn bị Giai đoạn 2.2D.
 * TUYỆT ĐỐI KHÔNG chứa tên, số điện thoại, email, tỉnh/thành hay địa chỉ của người dùng.
 */
export interface DemoOrderRecord {
  orderCode: string;
  isSimulated: true;
  status: DemoOrderStatus;
  statusLabel: string;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  createdAt: string;
  items: OrderItemSnapshot[];
  totalItems: number;
  subtotalAmount: number;
  shippingNote: string;
}

export type CreateSimulatedOrderResult =
  | {
      ok: true;
      order: DemoOrderRecord;
    }
  | {
      ok: false;
      reason: 'validation_error' | 'empty_cart' | 'inventory_error';
      message: string;
      fieldErrors?: CheckoutFormErrors;
      firstErrorField?: CheckoutFieldName | null;
    };
