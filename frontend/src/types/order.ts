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
 * Request DTO gửi lên `POST /api/v1/orders` — khớp chặt `OrderCreateItemIn` & `OrderCreateIn`.
 * TUYỆT ĐỐI KHÔNG chứa giá bán, phí vận chuyển, tổng tiền hay PII khách hàng.
 */
export interface OrderCreateItemIn {
  variantId: number;
  grindCode: GrindOptionId;
  quantity: number;
}

export interface OrderCreateIn {
  items: OrderCreateItemIn[];
  paymentMethod: PaymentMethod;
}

/**
 * Snapshot sản phẩm tại thời điểm đặt hàng mô phỏng — khớp 1:1 `OrderItemOut` ở Backend.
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

export type OrderItemOut = OrderItemSnapshot;

/**
 * Response DTO chặt khớp 1:1 với `OrderOut` trong `backend/app/schemas/order.py`.
 * Không chứa `guest_session_hash`, `idempotency_key` hay `request_fingerprint`.
 */
export interface OrderOut {
  orderCode: string;
  isSimulated: true;
  status: DemoOrderStatus;
  statusLabel: string;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  createdAt: string;
  items: OrderItemOut[];
  totalItems: number;
  subtotalAmount: number;
  shippingFee: 0;
  totalAmount: number;
  shippingNote: string;
}

/** Wrapper response của `POST /api/v1/orders` (`201 Created` hoặc `200 OK` replay). */
export interface OrderCreatedOut {
  order: OrderOut;
  replayed: boolean;
}

/** Wrapper response của `GET /api/v1/orders`. */
export interface OrderListOut {
  items: OrderOut[];
  total: number;
}

/** Wrapper response của `DELETE /api/v1/orders`. */
export interface OrderDeleteOut {
  deletedCount: number;
}

/**
 * Bản ghi đơn hàng mô phỏng dùng trong UI giai đoạn chuyển tiếp (tương thích cả dữ liệu cục bộ cũ
 * và `OrderOut` từ Backend ở 5A.3). TUYỆT ĐỐI KHÔNG chứa PII người dùng.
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
  shippingFee?: number;
  totalAmount?: number;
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
