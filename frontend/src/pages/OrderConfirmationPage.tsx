import { useLocation, useParams } from 'react-router-dom';
import { AlertCircle, Info } from 'lucide-react';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { ButtonLink } from '../components/ui/Button';
import { formatOrderDateTime, getDemoOrderByCode } from '../services/orderService';
import { formatVnd } from '../services/productService';
import type { DemoOrderRecord } from '../types/order';

interface ConfirmationLocationState {
  order?: DemoOrderRecord;
}

export function OrderConfirmationPage() {
  const { orderCode } = useParams();
  const location = useLocation();
  const state = location.state as ConfirmationLocationState | null;

  const orderFromState =
    state?.order && (!orderCode || state.order.orderCode === orderCode) ? state.order : undefined;
  const order = orderFromState ?? (orderCode ? getDemoOrderByCode(orderCode) : undefined);

  if (!order) {
    return (
      <div className="flex flex-1 items-center bg-[var(--color-bg)] py-14 lg:py-20">
        <div className="mx-auto w-full max-w-[760px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Đặt hàng mô phỏng', to: '/checkout' },
              { label: 'Không tìm thấy đơn hàng' },
            ]}
          />

          <div className="mt-6 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] bg-[var(--color-error-soft)] px-3 py-1 text-[12px] font-medium text-[var(--color-error)]">
              <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Không tìm thấy đơn hàng mô phỏng</span>
            </div>

            <h1 className="mt-4 font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
              Mã đơn hàng này không tồn tại trên trình duyệt
            </h1>

            <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
              Đơn hàng mô phỏng chỉ được lưu tạm trên trình duyệt hiện tại và chưa kết nối cơ sở dữ
              liệu máy chủ. Bạn có thể quay về cửa hàng để tiếp tục trải nghiệm.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/products" variant="primary" size="md">
                Tiếp tục mua sắm
              </ButtonLink>
              <ButtonLink to="/" variant="outline" size="md">
                Quay về Trang chủ
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[var(--color-bg)] py-10 lg:py-16">
      <div className="mx-auto max-w-[840px] px-4 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Giỏ hàng', to: '/cart' },
            { label: 'Xác nhận đơn hàng mô phỏng' },
          ]}
        />

        <div className="mt-6 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
          {/* Hiệu ứng Success Checkmark nhẹ (tôn trọng prefers-reduced-motion) */}
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div
              aria-hidden="true"
              className="tnx-checkmark-circle flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary)]/25 bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
            >
              <svg
                viewBox="0 0 28 28"
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path className="tnx-checkmark-path" d="M6.5 14.5L11.5 19.5L21.5 9.5" />
              </svg>
            </div>

            <div>
              <span className="inline-block rounded-[var(--badge-radius)] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-primary)]">
                Đơn hàng mô phỏng · Chưa kết nối máy chủ
              </span>
              <h1 className="mt-2 font-display text-[28px] leading-[1.2] font-semibold text-[var(--color-text)] sm:text-[34px]">
                Đã tạo bản ghi đơn hàng mô phỏng
              </h1>
            </div>
          </div>

          {/* Thông báo trung thực đây là đơn hàng mô phỏng */}
          <div
            role="status"
            className="mt-6 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              Đây là <strong>đơn hàng mô phỏng trên Frontend</strong> phục vụ kiểm thử giao diện —
              chưa phát sinh thanh toán thật, chưa giao hàng thật và chưa được xác minh bởi máy chủ.
              Thông tin cá nhân bạn nhập ở bước trước không được lưu vào trình duyệt.
            </p>
          </div>

          {/* Thông tin mã đơn & trạng thái */}
          <dl className="mt-6 grid gap-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-[14px] sm:grid-cols-2">
            <div>
              <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Mã đơn hàng mô phỏng
              </dt>
              <dd className="mt-1 text-[16px] font-semibold text-[var(--color-primary)] tabular-nums">
                {order.orderCode}
              </dd>
            </div>

            <div>
              <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Thời điểm tạo
              </dt>
              <dd className="mt-1 font-medium text-[var(--color-text)] tabular-nums">
                {formatOrderDateTime(order.createdAt)}
              </dd>
            </div>

            <div>
              <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Trạng thái đơn demo
              </dt>
              <dd className="mt-1 inline-flex rounded-[var(--badge-radius)] bg-[var(--color-warning-soft)] px-2.5 py-0.5 text-[12.5px] font-medium text-[var(--color-warning)]">
                {order.statusLabel}
              </dd>
            </div>

            <div>
              <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Phương thức thanh toán
              </dt>
              <dd className="mt-1 font-medium text-[var(--color-text)]">
                {order.paymentMethodLabel}
              </dd>
            </div>
          </dl>

          {/* Tóm tắt sản phẩm trong đơn */}
          <div className="mt-7">
            <h2 className="font-display text-[20px] font-medium text-[var(--color-text)]">
              Tóm tắt sản phẩm ({order.totalItems} gói)
            </h2>

            <ul className="mt-4 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] bg-[var(--color-bg)] px-5">
              {order.items.map((item) => (
                <li
                  key={`${item.variantId}-${item.grindId}`}
                  className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-display text-[16px] font-medium text-[var(--color-text)]">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[var(--color-text-muted)] tabular-nums">
                      Gói {item.weightGrams}g · {item.grindLabel} · Mã {item.sku}
                    </p>
                  </div>
                  <div className="text-left sm:text-right tabular-nums">
                    <p className="text-[13px] text-[var(--color-text-muted)]">
                      {formatVnd(item.unitPrice)} × {item.quantity}
                    </p>
                    <p className="text-[15px] font-semibold text-[var(--color-text)]">
                      {formatVnd(item.lineTotal)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-[15px] font-semibold text-[var(--color-text)]">Tổng tiền hàng</p>
                <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
                  {order.shippingNote}
                </p>
              </div>
              <p className="font-display text-[26px] font-semibold text-[var(--color-primary)] tabular-nums">
                {formatVnd(order.subtotalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-6">
            <ButtonLink to="/products" variant="primary" size="md">
              Tiếp tục mua sắm
            </ButtonLink>
            <ButtonLink to="/" variant="outline" size="md">
              Quay về Trang chủ
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
