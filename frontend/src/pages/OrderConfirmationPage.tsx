import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info, RotateCcw } from 'lucide-react';
import { Button, ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';
import { isApiError } from '../services/apiClient';
import { isGuestSessionError } from '../services/guestSessionService';
import {
  consumeTransientConfirmedOrder,
  fetchOrderByCode,
  formatOrderDateTime,
} from '../services/orderService';
import { formatVnd } from '../services/productService';
import type { OrderOut } from '../types/order';

type ConfirmationStatus = 'loading' | 'ready' | 'not_found' | 'error';

export function OrderConfirmationPage() {
  const { orderCode } = useParams();

  // Chỉ nhận bản xem trước 1 lần trong RAM khi vừa điều hướng SPA từ Checkout.
  // Khi tải lại trang (F5) hoặc mở tab mới, RAM được làm mới nên trang LUÔN xác thực qua GET /api/v1/orders/{order_code}.
  const [initialHandoff] = useState(() =>
    orderCode ? consumeTransientConfirmedOrder(orderCode) : null,
  );

  const [status, setStatus] = useState<ConfirmationStatus>(() => {
    if (initialHandoff) return 'ready';
    return orderCode ? 'loading' : 'not_found';
  });
  const [order, setOrder] = useState<OrderOut | null>(initialHandoff?.order ?? null);
  const [replayed, setReplayed] = useState<boolean>(Boolean(initialHandoff?.replayed));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const requestIdRef = useRef(0);
  const skipLoadingFlashRef = useRef(Boolean(initialHandoff));

  // Luôn gọi GET /api/v1/orders/{order_code} để xác thực quyền sở hữu phiên khách và trạng thái tồn tại thực tế
  useEffect(() => {
    if (!orderCode) {
      setOrder(null);
      setStatus('not_found');
      setErrorMessage(null);
      return undefined;
    }

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    const keepPreviewWhileVerifying =
      skipLoadingFlashRef.current &&
      retryTick === 0 &&
      initialHandoff?.order.orderCode === orderCode;
    skipLoadingFlashRef.current = false;

    if (!keepPreviewWhileVerifying) {
      setStatus('loading');
      setReplayed(false);
    }
    setErrorMessage(null);

    void fetchOrderByCode(orderCode, { signal: controller.signal })
      .then((loadedOrder) => {
        if (requestId !== requestIdRef.current) return;
        if (!loadedOrder) {
          setOrder(null);
          setStatus('not_found');
          return;
        }
        setOrder(loadedOrder);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (requestId !== requestIdRef.current) return;
        if (isApiError(err) && err.isAborted) return;

        setOrder(null);
        setStatus('error');
        setErrorMessage(
          isApiError(err) || isGuestSessionError(err)
            ? err.message
            : 'Chưa thể tải thông tin đơn hàng từ máy chủ. Vui lòng nhấn Thử lại.',
        );
      });

    return () => {
      controller.abort();
    };
  }, [orderCode, initialHandoff, retryTick]);

  if (status === 'loading') {
    return (
      <div
        className="flex flex-1 flex-col bg-[var(--color-bg)]"
        role="status"
        aria-busy="true"
        aria-label="Đang tải thông tin xác nhận đơn hàng"
      >
        <PageBanner
          maxWidth="reading"
          breadcrumbs={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Đặt hàng mô phỏng', to: '/checkout' },
            { label: 'Đang tải đơn hàng...' },
          ]}
          title="Đang tải thông tin đơn hàng"
          description="Hệ thống đang truy vấn dữ liệu xác nhận đơn hàng từ máy chủ cho phiên khách hiện tại."
        />

        <section className="py-10 lg:py-14">
          <div className="mx-auto max-w-[960px] space-y-5 px-4 sm:px-6 lg:px-8">
            <div className="tnx-skeleton h-14 w-full rounded-[var(--tnx-radius-sm)]" />
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-9">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="tnx-skeleton h-16 rounded-[var(--tnx-radius-sm)]" />
                <div className="tnx-skeleton h-16 rounded-[var(--tnx-radius-sm)]" />
              </div>
              <div className="mt-6 space-y-3">
                <div className="tnx-skeleton h-16 rounded-[var(--tnx-radius-sm)]" />
                <div className="tnx-skeleton h-16 rounded-[var(--tnx-radius-sm)]" />
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-1 flex-col bg-[var(--color-bg)]">
        <PageBanner
          maxWidth="reading"
          breadcrumbs={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Tài khoản', to: '/account' },
            { label: 'Chưa thể tải đơn hàng' },
          ]}
          badge={
            <span className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] border border-[var(--color-accent-on-dark)]/40 bg-[var(--color-accent-on-dark)]/15 px-3 py-1 text-[12px] font-medium text-[var(--color-text-on-dark)]">
              <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Chưa thể kết nối máy chủ</span>
            </span>
          }
          title="Chưa thể tải thông tin đơn hàng"
          description="Không thể kết nối tới máy chủ để truy vấn chi tiết đơn hàng lúc này."
        />

        <section className="flex flex-1 items-center py-12 lg:py-16">
          <div className="mx-auto w-full max-w-[960px] px-4 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="tnx-soft-fade rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:p-10"
            >
              <p className="max-w-[58ch] text-[15px] leading-[1.7] text-[var(--color-text)]">
                {errorMessage ?? 'Đã xảy ra lỗi khi tải đơn hàng. Vui lòng thử lại.'}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setRetryTick((prev) => prev + 1)}
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Thử lại</span>
                </Button>
                <ButtonLink to="/account" variant="outline" size="md">
                  Xem lịch sử đơn hàng
                </ButtonLink>
                <ButtonLink to="/products" variant="outline" size="md">
                  Quay lại cửa hàng
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (status === 'not_found' || !order) {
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
              <span>404 · Không tìm thấy đơn hàng mô phỏng</span>
            </span>
          }
          title="Không tìm thấy đơn hàng thuộc phiên khách này"
          description="Mã đơn hàng không tồn tại, đã được xóa khỏi lịch sử hoặc không thuộc phiên duyệt web hiện tại."
        />

        <section className="flex flex-1 items-center py-12 lg:py-16">
          <div className="mx-auto w-full max-w-[960px] px-4 sm:px-6 lg:px-8">
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
              <p className="max-w-[58ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Mỗi trình duyệt sử dụng một mã phiên khách riêng để bảo vệ quyền xem đơn hàng. Nếu
                bạn đã xóa dữ liệu trình duyệt, xóa lịch sử đơn hoặc mở liên kết từ thiết bị khác,
                đơn hàng sẽ không hiển thị.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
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
              Đơn hàng COD mô phỏng · Đã xác nhận bởi máy chủ
            </span>
          </div>
        }
        title="Đặt hàng mô phỏng thành công"
        description="Bản ghi đơn hàng và tồn kho đã được máy chủ xác minh, lưu trữ nguyên tử trong PostgreSQL theo phiên khách hiện tại."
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
          {/* Thông báo trung thực về đơn mô phỏng + trạng thái replay idempotent (nếu có) */}
          <div
            role="status"
            className="mb-8 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p>
                Đây là <strong>đơn hàng COD mô phỏng</strong> thuộc dự án học tập TIỆM NGÀY XƯA —
                giá bán, tổng tiền và tồn kho được tính trực tiếp từ cơ sở dữ liệu PostgreSQL, chưa
                phát sinh thanh toán hay giao hàng thật và không lưu thông tin cá nhân của bạn.
              </p>
              {replayed && (
                <p className="font-medium text-[var(--color-primary)]">
                  Hệ thống đã khôi phục chính xác bản ghi đơn hàng đã tạo trước đó nhờ mã chống
                  trùng lặp (không trừ tồn kho hai lần).
                </p>
              )}
            </div>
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
                  Thời điểm xác nhận
                </dt>
                <dd className="mt-1 font-medium text-[var(--color-text)] tabular-nums">
                  {formatOrderDateTime(order.createdAt)}
                </dd>
              </div>

              <div>
                <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                  Trạng thái đơn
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

            {/* Tóm tắt sản phẩm snapshot trong đơn */}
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

              <dl className="mt-5 space-y-2 border-t border-[var(--color-border)] pt-5 text-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--color-text-muted)]">Tạm tính tiền hàng</dt>
                  <dd className="font-medium text-[var(--color-text)] tabular-nums">
                    {formatVnd(order.subtotalAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--color-text-muted)]">Phí giao hàng</dt>
                  <dd className="text-[13.5px] text-[var(--color-text-muted)] tabular-nums">
                    {formatVnd(order.shippingFee)} · {order.shippingNote}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--color-border)] pt-4">
                <p className="text-[15px] font-semibold text-[var(--color-text)]">
                  Tổng thanh toán (COD mô phỏng)
                </p>
                <p className="font-display text-[28px] font-semibold text-[var(--color-primary)] tabular-nums">
                  {formatVnd(order.totalAmount)}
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
