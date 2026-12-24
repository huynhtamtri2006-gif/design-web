import { useLocation, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';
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
      <div className="flex flex-1 flex-col bg-[var(--color-bg)]">
        <PageBanner
          maxWidth="reading"
          breadcrumbs={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Đặt hàng mô phỏng', to: '/checkout' },
            { label: 'Không tìm thấy đơn hàng' },
          ]}
          badge={
            <span className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] border border-[var(--color-accent-on-dark)]/40 bg-[var(--color-accent-on-dark)]/15 px-3 py-1 text-[12px] font-medium text-[var(--color-text-on-dark)]">
              <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Không tìm thấy đơn hàng mô phỏng</span>
            </span>
          }
          title="Mã đơn hàng này không tồn tại trên trình duyệt"
          description="Đơn hàng mô phỏng chỉ được lưu tạm trên trình duyệt hiện tại và chưa kết nối cơ sở dữ liệu máy chủ."
        />

        <section className="flex flex-1 items-center py-12 lg:py-16">
          <div className="mx-auto w-full max-w-[960px] px-4 sm:px-6 lg:px-8">
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
              <p className="max-w-[58ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Nếu bạn vừa xóa dữ liệu trình duyệt hoặc mở liên kết trên thiết bị khác, bản ghi đơn
                hàng demo sẽ không còn khả dụng. Bạn có thể kiểm tra mục Tài khoản hoặc quay về cửa
                hàng để tiếp tục trải nghiệm.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/products" variant="primary" size="md">
                  <span>Tiếp tục mua sắm</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to="/account" variant="outline" size="md">
                  Xem lịch sử đơn demo
                </ButtonLink>
                <ButtonLink to="/" variant="outline" size="md">
                  Quay về Trang chủ
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner xác nhận nền Espresso Đậm kết hợp hiệu ứng Success Checkmark Đồng cổ */}
      <PageBanner
        maxWidth="reading"
        breadcrumbs={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Giỏ hàng', to: '/cart' },
          { label: 'Xác nhận đơn hàng mô phỏng' },
        ]}
        badge={
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="tnx-checkmark-circle flex h-13 w-13 shrink-0 items-center justify-center rounded-full border border-[var(--color-highlight-on-dark)]/55 bg-[var(--color-primary)]/40 text-[var(--color-highlight-on-dark)]"
            >
              <svg
                viewBox="0 0 28 28"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path className="tnx-checkmark-path" d="M6.5 14.5L11.5 19.5L21.5 9.5" />
              </svg>
            </div>
            <span className="inline-block rounded-[var(--badge-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark)]/70 px-3 py-1 text-[12px] font-medium text-[var(--color-highlight-on-dark)]">
              Đơn hàng mô phỏng · Chưa kết nối máy chủ
            </span>
          </div>
        }
        title="Đã tạo bản ghi đơn hàng mô phỏng"
        description="Bản ghi đơn hàng mẫu đã được lưu tạm trên trình duyệt này để bạn đối chiếu quy cách sản phẩm và lịch sử đặt hàng."
        aside={
          <div className="rounded-[var(--tnx-radius-sm)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark)]/75 px-4 py-3 text-left lg:text-right">
            <p className="text-[11.5px] text-[var(--color-text-on-dark-subtle)]">
              Mã đơn hàng mô phỏng
            </p>
            <p className="mt-0.5 font-display text-[20px] font-semibold text-[var(--color-highlight-on-dark)] tabular-nums">
              {order.orderCode}
            </p>
          </div>
        }
      />

      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
          {/* Thông báo trung thực đây là đơn hàng mô phỏng */}
          <div
            role="status"
            className="mb-8 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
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

          <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-9">
            {/* Thông tin mã đơn & trạng thái */}
            <dl className="grid gap-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5 text-[14px] sm:grid-cols-2">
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
            <div className="mt-8">
              <h2 className="font-display text-[21px] font-medium text-[var(--color-text)]">
                Tóm tắt sản phẩm ({order.totalItems} gói)
              </h2>

              <ul className="mt-4 divide-y divide-[var(--color-border)] rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-5">
                {order.items.map((item) => (
                  <li
                    key={`${item.variantId}-${item.grindId}`}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-display text-[17px] font-medium text-[var(--color-text)]">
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
                      <p className="text-[15.5px] font-semibold text-[var(--color-text)]">
                        {formatVnd(item.lineTotal)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--color-border)] pt-5">
                <div>
                  <p className="text-[15px] font-semibold text-[var(--color-text)]">
                    Tổng tiền hàng
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
                    {order.shippingNote}
                  </p>
                </div>
                <p className="font-display text-[28px] font-semibold text-[var(--color-primary)] tabular-nums">
                  {formatVnd(order.subtotalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-6">
              <ButtonLink to="/products" variant="primary" size="md">
                <span>Tiếp tục mua sắm</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink to="/account" variant="outline" size="md">
                Xem lịch sử đơn hàng
              </ButtonLink>
              <ButtonLink to="/" variant="outline" size="md">
                Quay về Trang chủ
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
