import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Info,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { Button, ButtonLink } from '../components/ui/Button';
import { CoffeeImage } from '../components/ui/CoffeeImage';
import { PageBanner } from '../components/ui/PageBanner';
import { useCart } from '../context/CartContext';
import {
  EMPTY_CHECKOUT_FORM,
  PENDING_ORDER_STORAGE_KEY,
  SAMPLE_DEMO_CHECKOUT_FORM,
  buildOrderCreatePayload,
  clearPendingOrderIntent,
  computeOrderPayloadSignature,
  getActiveOrderApiBaseUrl,
  readPendingOrderIntent,
  retryPendingOrder,
  stashTransientConfirmedOrder,
  submitOrder,
  validateCheckoutForm,
} from '../services/orderService';
import { formatVnd } from '../services/productService';
import type {
  CheckoutFieldName,
  CheckoutFormErrors,
  CheckoutFormInput,
  OrderCreateItemIn,
  OrderOut,
  PendingOrderIntent,
} from '../types/order';

export function CheckoutPage() {
  const navigate = useNavigate();
  const {
    storedItems,
    items,
    totalItems,
    totalAmount,
    catalogStatus,
    catalogError,
    isCartVerified,
    refreshCatalog,
    removeOrderedItems,
  } = useCart();

  const [form, setForm] = useState<CheckoutFormInput>(EMPTY_CHECKOUT_FORM);
  const [errors, setErrors] = useState<CheckoutFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<PendingOrderIntent | null>(() =>
    readPendingOrderIntent(),
  );
  const [confirmAbandonPending, setConfirmAbandonPending] = useState(false);

  // Khóa đồng bộ ngăn double-click gửi trùng POST /api/v1/orders
  const isSubmittingRef = useRef(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const provinceRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  // Đồng bộ trạng thái pending order nếu có thay đổi từ tab khác
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== PENDING_ORDER_STORAGE_KEY) return;
      setPendingOrder(readPendingOrderIntent());
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const hasStoredItems = storedItems.length > 0;
  const isVerifyingCart =
    hasStoredItems && (catalogStatus === 'loading' || catalogStatus === 'idle');
  const isVerificationError = hasStoredItems && catalogStatus === 'error';

  const currentCartSignature = useMemo(
    () => computeOrderPayloadSignature(buildOrderCreatePayload(storedItems)),
    [storedItems],
  );

  const activeApiBaseUrl = useMemo(() => getActiveOrderApiBaseUrl(), []);

  const hasUncertainPending =
    pendingOrder !== null &&
    (pendingOrder.status === 'in_flight' || pendingOrder.status === 'uncertain');

  const isPendingEnvironmentMismatch =
    hasUncertainPending &&
    pendingOrder !== null &&
    pendingOrder.apiBaseUrl !== activeApiBaseUrl;

  const isPendingDifferentFromCart =
    hasUncertainPending &&
    pendingOrder !== null &&
    pendingOrder.payloadSignature !== currentCartSignature;

  const pendingTotalPacks = useMemo(
    () =>
      pendingOrder
        ? pendingOrder.payload.items.reduce((sum, line) => sum + line.quantity, 0)
        : 0,
    [pendingOrder],
  );

  function focusField(field: CheckoutFieldName | null | undefined) {
    if (!field) return;
    const map: Record<CheckoutFieldName, HTMLElement | null> = {
      fullName: fullNameRef.current,
      phone: phoneRef.current,
      email: emailRef.current,
      province: provinceRef.current,
      address: addressRef.current,
      note: noteRef.current,
    };
    const element = map[field];
    if (element) {
      element.focus();
    }
  }

  function handleFieldChange(field: CheckoutFieldName, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  }

  function handleFieldBlur(field: CheckoutFieldName) {
    const trimmed = form[field].trim();
    if (trimmed !== form[field]) {
      setForm((prev) => ({ ...prev, [field]: trimmed }));
    }
    if (errors[field]) {
      const check = validateCheckoutForm({ ...form, [field]: trimmed });
      setErrors((prev) => ({ ...prev, [field]: check.errors[field] }));
    }
  }

  function handleFillSampleData() {
    setForm(SAMPLE_DEMO_CHECKOUT_FORM);
    setErrors({});
    setSubmitError(null);
  }

  function finalizeOrderSuccess(outcome: {
    order: OrderOut;
    replayed: boolean;
    submittedItems: OrderCreateItemIn[];
  }) {
    // 1. Trừ giỏ hàng idempotent theo orderCode — không bao giờ trừ lặp khi phục hồi hoặc nhận replay 2 lần
    removeOrderedItems(outcome.submittedItems, outcome.order.orderCode);
    setPendingOrder(null);
    setConfirmAbandonPending(false);

    // 2. Đồng bộ tồn kho danh mục sống ở nền — nếu refreshCatalog lỗi, tuyệt đối KHÔNG báo đơn thất bại
    void refreshCatalog().catch(() => undefined);

    // 3. Truyền bản xem trước 1 lần qua bộ nhớ RAM (không lưu vào history.state) và chuyển sang trang xác nhận
    stashTransientConfirmedOrder(outcome.order, outcome.replayed);
    navigate(`/order-confirmation/${encodeURIComponent(outcome.order.orderCode)}`, {
      replace: true,
    });
  }

  async function handleRetryPendingOrder() {
    if (isSubmittingRef.current || !pendingOrder) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setConfirmAbandonPending(false);

    try {
      const outcome = await retryPendingOrder();
      if (outcome.ok) {
        finalizeOrderSuccess(outcome);
        return;
      }

      setPendingOrder(readPendingOrderIntent());
      setSubmitError(outcome.message);
      if (outcome.shouldRefreshCatalog) {
        void refreshCatalog().catch(() => undefined);
      }
    } catch {
      setPendingOrder(readPendingOrderIntent());
      setSubmitError(
        'Chưa thể xác minh đơn hàng đang chờ lúc này. Giỏ hàng và mã chống trùng lặp vẫn được giữ nguyên để bạn thử lại an toàn.',
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleAbandonPendingOrder() {
    clearPendingOrderIntent();
    setPendingOrder(null);
    setConfirmAbandonPending(false);
    setSubmitError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current || !isCartVerified) return;

    if (isPendingDifferentFromCart) {
      setSubmitError(
        'Bạn đang có một đơn hàng trước đó chưa rõ kết quả trên máy chủ. Vui lòng nhấn "Kiểm tra & hoàn tất đơn đang chờ" ở khung phía trên trước khi đặt đơn mới.',
      );
      return;
    }

    const validation = validateCheckoutForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setSubmitError(
        'Vui lòng kiểm tra lại các trường thông tin còn thiếu hoặc chưa đúng định dạng.',
      );
      focusField(validation.firstErrorField);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Tuyệt đối không gửi PII từ biểu mẫu hoặc giá Frontend lên Backend — chỉ gửi variantId, grindCode, quantity
      const outcome = await submitOrder({
        cartItems: storedItems,
      });

      if (outcome.ok) {
        finalizeOrderSuccess(outcome);
        return;
      }

      setPendingOrder(readPendingOrderIntent());
      setSubmitError(outcome.message);
      if (outcome.shouldRefreshCatalog) {
        void refreshCatalog().catch(() => undefined);
      }
    } catch {
      setPendingOrder(readPendingOrderIntent());
      setSubmitError(
        'Có sự cố khi gửi yêu cầu đặt hàng. Giỏ hàng và mã chống trùng lặp vẫn được giữ nguyên để bạn thử lại an toàn.',
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm */}
      <PageBanner
        breadcrumbs={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Giỏ hàng', to: '/cart' },
          { label: 'Đặt hàng mô phỏng' },
        ]}
        title="Đặt hàng mô phỏng"
        description="Hoàn tất thông tin nhận hàng giả lập và xác nhận đơn COD mô phỏng trực tiếp với máy chủ."
        aside={
          <ButtonLink to="/cart" variant="outline-dark" size="sm">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Quay lại giỏ hàng</span>
          </ButtonLink>
        }
      />

      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          {/* Khung phục hồi đơn hàng đang chờ xác minh sau reload / timeout / mất mạng */}
          {hasUncertainPending && pendingOrder && (
            <div
              role="alert"
              className="tnx-soft-fade mb-8 rounded-[var(--card-radius)] border border-[var(--color-warning)]/45 bg-[var(--color-warning-soft)] p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-warning)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <h2 className="font-display text-[20px] font-medium text-[var(--color-text)]">
                    Đang có một đơn hàng chờ xác minh kết quả ({pendingTotalPacks} gói)
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-[1.65] text-[var(--color-text-muted)]">
                    Yêu cầu đặt hàng trước đó bị gián đoạn trước khi nhận phản hồi (do tải lại
                    trang, hết thời gian chờ hoặc mất mạng). Hệ thống vẫn giữ nguyên mã chống trùng
                    lặp để bạn kiểm tra và hoàn tất an toàn mà <strong>không tạo đơn trùng</strong>.
                  </p>
                  {isPendingEnvironmentMismatch ? (
                    <p className="mt-1.5 text-[13.5px] font-medium text-[var(--color-error)]">
                      Đơn đang chờ thuộc máy chủ API {pendingOrder.apiBaseUrl}, không khớp với máy
                      chủ hiện tại ({activeApiBaseUrl}). Hệ thống đã khóa gửi lại để tránh ghi nhầm
                      sang cơ sở dữ liệu khác.
                    </p>
                  ) : isPendingDifferentFromCart ? (
                    <p className="mt-1.5 text-[13.5px] font-medium text-[var(--color-text)]">
                      Giỏ hàng hiện tại khác với nội dung đơn đang chờ — vui lòng xác minh đơn cũ
                      trước khi đặt đơn mới.
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      disabled={isSubmitting || isPendingEnvironmentMismatch}
                      onClick={() => void handleRetryPendingOrder()}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2
                            className="h-4 w-4 motion-safe:animate-spin"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Đang xác minh đơn hàng...</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          <span>Kiểm tra &amp; hoàn tất đơn đang chờ</span>
                        </>
                      )}
                    </Button>

                    {!confirmAbandonPending ? (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => setConfirmAbandonPending(true)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center text-[13px] font-medium text-[var(--color-text-muted)] underline underline-offset-4 hover:text-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-0"
                      >
                        Bỏ theo dõi phiên chờ này
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 rounded-[var(--tnx-radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-bg)] px-3 py-2 text-[13px]">
                        <span className="text-[var(--color-text)]">
                          Nếu đơn trước đã lưu trên máy chủ, bạn vẫn có thể xem trong mục Tài
                          khoản. Xác nhận bỏ theo dõi?
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleAbandonPendingOrder}
                        >
                          Xác nhận bỏ
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmAbandonPending(false)}
                        >
                          Giữ lại
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Khóa đặt hàng khi chưa xác minh được giỏ hàng với Backend hoặc giỏ trống */}
          {isVerifyingCart ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="Đang xác minh giỏ hàng trước khi đặt hàng"
              className="mx-auto max-w-[720px] rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
            >
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                Đang xác minh giá và tồn kho giỏ hàng...
              </h2>
              <p className="mt-2 text-[14px] text-[var(--color-text-muted)]">
                Vui lòng chờ trong giây lát để hệ thống đối chiếu {totalItems} sản phẩm với danh
                mục máy chủ trước khi đặt hàng.
              </p>
              <div className="mt-5 space-y-3">
                <div className="tnx-skeleton h-14 w-full rounded-[var(--tnx-radius-sm)]" />
                <div className="tnx-skeleton h-14 w-full rounded-[var(--tnx-radius-sm)]" />
              </div>
            </div>
          ) : isVerificationError ? (
            <div
              role="alert"
              className="tnx-soft-fade mx-auto max-w-[720px] rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:p-8"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                    Chưa thể đặt hàng do chưa xác minh được giỏ hàng
                  </h2>
                  <p className="mt-2 text-[14.5px] leading-[1.65] text-[var(--color-text-muted)]">
                    {catalogError ??
                      'Không thể kết nối máy chủ để xác minh giá và tồn kho hiện tại.'}
                  </p>
                  <p className="mt-2 text-[13.5px] leading-[1.6] text-[var(--color-text)]">
                    Giỏ hàng của bạn vẫn được giữ nguyên trên trình duyệt. Hãy nhấn Thử lại để đồng
                    bộ trước khi tiếp tục.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => void refreshCatalog()}
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>Thử lại</span>
                    </Button>
                    <ButtonLink to="/cart" variant="outline" size="md">
                      Quay lại giỏ hàng
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="tnx-soft-fade mx-auto flex max-w-[680px] flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-16 text-center sm:px-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-primary)]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-[26px] font-medium text-[var(--color-text)]">
                Giỏ hàng đang trống — chưa thể đặt hàng
              </h2>
              <p className="mt-2.5 max-w-[48ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Vui lòng chọn ít nhất một sản phẩm cà phê còn hàng từ cửa hàng trước khi tiến hành
                đặt hàng mô phỏng.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <ButtonLink to="/products" variant="primary" size="md">
                  Khám phá cửa hàng cà phê
                </ButtonLink>
                <ButtonLink to="/cart" variant="outline" size="md">
                  Xem giỏ hàng
                </ButtonLink>
              </div>
            </div>
          ) : (
            <form
              id="checkout-form"
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12"
            >
              {/* Khu vực 1 — Thông tin nhận hàng & Phương thức thanh toán (7/12) */}
              <div className="space-y-8 lg:col-span-7">
                {/* Nhắc bảo mật thông tin cá nhân trên bản demo */}
                <div className="flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-[var(--color-text)]">
                      Lưu ý bảo mật bản demo — vui lòng dùng thông tin giả lập
                    </p>
                    <p className="mt-1 text-[var(--color-text-muted)]">
                      Đơn hàng mô phỏng được lưu trên máy chủ với giá và tồn kho từ PostgreSQL,
                      nhưng không thanh toán hay giao hàng thật. Không nhập số điện thoại, email hay
                      địa chỉ cá nhân thật — các trường thông tin cá nhân trên biểu mẫu không được
                      gửi lên máy chủ và không lưu vào trình duyệt.
                    </p>
                  </div>
                </div>

                {/* Thông báo lỗi tổng nếu có */}
                {submitError && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="tnx-soft-fade flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-error)]/35 bg-[var(--color-error-soft)] p-4 text-[14px] text-[var(--color-text)]"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <p>{submitError}</p>
                  </div>
                )}

                {/* Biểu mẫu thông tin nhận hàng */}
                <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] pb-5">
                    <div>
                      <p className="text-[12px] font-medium text-[var(--color-highlight)]">
                        Bước 01
                      </p>
                      <h2 className="mt-1 font-display text-[23px] font-medium text-[var(--color-text)]">
                        Thông tin nhận hàng
                      </h2>
                      <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                        Các mục có dấu{' '}
                        <span className="font-semibold text-[var(--color-error)]">*</span> là bắt
                        buộc (chỉ kiểm tra trên trình duyệt, không gửi lên máy chủ).
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleFillSampleData}
                      disabled={isSubmitting}
                    >
                      Điền dữ liệu mẫu kiểm thử
                    </Button>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    {/* Họ và tên */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-fullName"
                        className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                      >
                        Họ và tên{' '}
                        <span className="text-[var(--color-error)]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        ref={fullNameRef}
                        id="checkout-fullName"
                        name="fullName"
                        type="text"
                        required
                        autoComplete="off"
                        value={form.fullName}
                        onChange={(e) => handleFieldChange('fullName', e.target.value)}
                        onBlur={() => handleFieldBlur('fullName')}
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? 'checkout-fullName-error' : undefined}
                        placeholder="VD: Nguyễn Minh Mẫu"
                        className={`h-11 w-full rounded-[var(--input-radius)] border bg-[var(--input-bg)] px-3.5 text-[15px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] sm:text-[14px] ${
                          errors.fullName
                            ? 'border-[var(--input-error-border)] focus:border-[var(--input-error-border)]'
                            : 'border-[var(--input-border)] focus:border-[var(--input-focus-border)]'
                        }`}
                      />
                      {errors.fullName && (
                        <p
                          id="checkout-fullName-error"
                          className="mt-1.5 flex items-start gap-1.5 text-[13px] text-[var(--color-error)]"
                        >
                          <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{errors.fullName}</span>
                        </p>
                      )}
                    </div>

                    {/* Số điện thoại */}
                    <div>
                      <label
                        htmlFor="checkout-phone"
                        className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                      >
                        Số điện thoại{' '}
                        <span className="text-[var(--color-error)]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        ref={phoneRef}
                        id="checkout-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        required
                        autoComplete="off"
                        value={form.phone}
                        onChange={(e) => handleFieldChange('phone', e.target.value)}
                        onBlur={() => handleFieldBlur('phone')}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'checkout-phone-error' : undefined}
                        placeholder="VD: 0912345678"
                        className={`h-11 w-full rounded-[var(--input-radius)] border bg-[var(--input-bg)] px-3.5 text-[15px] text-[var(--color-text)] tabular-nums transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] sm:text-[14px] ${
                          errors.phone
                            ? 'border-[var(--input-error-border)] focus:border-[var(--input-error-border)]'
                            : 'border-[var(--input-border)] focus:border-[var(--input-focus-border)]'
                        }`}
                      />
                      {errors.phone && (
                        <p
                          id="checkout-phone-error"
                          className="mt-1.5 flex items-start gap-1.5 text-[13px] text-[var(--color-error)]"
                        >
                          <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{errors.phone}</span>
                        </p>
                      )}
                    </div>

                    {/* Email (không bắt buộc) */}
                    <div>
                      <label
                        htmlFor="checkout-email"
                        className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                      >
                        Email{' '}
                        <span className="text-[12.5px] font-normal text-[var(--color-text-muted)]">
                          (không bắt buộc)
                        </span>
                      </label>
                      <input
                        ref={emailRef}
                        id="checkout-email"
                        name="email"
                        type="email"
                        autoComplete="off"
                        value={form.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        onBlur={() => handleFieldBlur('email')}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'checkout-email-error' : undefined}
                        placeholder="VD: demo@example.com"
                        className={`h-11 w-full rounded-[var(--input-radius)] border bg-[var(--input-bg)] px-3.5 text-[15px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] sm:text-[14px] ${
                          errors.email
                            ? 'border-[var(--input-error-border)] focus:border-[var(--input-error-border)]'
                            : 'border-[var(--input-border)] focus:border-[var(--input-focus-border)]'
                        }`}
                      />
                      {errors.email && (
                        <p
                          id="checkout-email-error"
                          className="mt-1.5 flex items-start gap-1.5 text-[13px] text-[var(--color-error)]"
                        >
                          <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>

                    {/* Tỉnh/Thành phố */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-province"
                        className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                      >
                        Tỉnh / Thành phố{' '}
                        <span className="text-[var(--color-error)]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        ref={provinceRef}
                        id="checkout-province"
                        name="province"
                        type="text"
                        required
                        autoComplete="off"
                        value={form.province}
                        onChange={(e) => handleFieldChange('province', e.target.value)}
                        onBlur={() => handleFieldBlur('province')}
                        aria-invalid={Boolean(errors.province)}
                        aria-describedby={errors.province ? 'checkout-province-error' : undefined}
                        placeholder="VD: TP. Hồ Chí Minh, Hà Nội, Đà Nẵng..."
                        className={`h-11 w-full rounded-[var(--input-radius)] border bg-[var(--input-bg)] px-3.5 text-[15px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] sm:text-[14px] ${
                          errors.province
                            ? 'border-[var(--input-error-border)] focus:border-[var(--input-error-border)]'
                            : 'border-[var(--input-border)] focus:border-[var(--input-focus-border)]'
                        }`}
                      />
                      {errors.province && (
                        <p
                          id="checkout-province-error"
                          className="mt-1.5 flex items-start gap-1.5 text-[13px] text-[var(--color-error)]"
                        >
                          <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{errors.province}</span>
                        </p>
                      )}
                    </div>

                    {/* Địa chỉ giao hàng */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-address"
                        className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                      >
                        Địa chỉ giao hàng{' '}
                        <span className="text-[var(--color-error)]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        ref={addressRef}
                        id="checkout-address"
                        name="address"
                        type="text"
                        required
                        autoComplete="off"
                        value={form.address}
                        onChange={(e) => handleFieldChange('address', e.target.value)}
                        onBlur={() => handleFieldBlur('address')}
                        aria-invalid={Boolean(errors.address)}
                        aria-describedby={errors.address ? 'checkout-address-error' : undefined}
                        placeholder="Số nhà, tên đường, phường/xã (dùng địa chỉ giả lập)"
                        className={`h-11 w-full rounded-[var(--input-radius)] border bg-[var(--input-bg)] px-3.5 text-[15px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] sm:text-[14px] ${
                          errors.address
                            ? 'border-[var(--input-error-border)] focus:border-[var(--input-error-border)]'
                            : 'border-[var(--input-border)] focus:border-[var(--input-focus-border)]'
                        }`}
                      />
                      {errors.address && (
                        <p
                          id="checkout-address-error"
                          className="mt-1.5 flex items-start gap-1.5 text-[13px] text-[var(--color-error)]"
                        >
                          <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{errors.address}</span>
                        </p>
                      )}
                    </div>

                    {/* Ghi chú đơn hàng (không bắt buộc) */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-note"
                        className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                      >
                        Ghi chú đơn hàng{' '}
                        <span className="text-[12.5px] font-normal text-[var(--color-text-muted)]">
                          (không bắt buộc)
                        </span>
                      </label>
                      <textarea
                        ref={noteRef}
                        id="checkout-note"
                        name="note"
                        rows={3}
                        value={form.note}
                        onChange={(e) => handleFieldChange('note', e.target.value)}
                        onBlur={() => handleFieldBlur('note')}
                        aria-invalid={Boolean(errors.note)}
                        aria-describedby={errors.note ? 'checkout-note-error' : undefined}
                        placeholder="VD: Ghi chú cỡ xay hoặc khung giờ nhận giả lập..."
                        className={`w-full rounded-[var(--input-radius)] border bg-[var(--input-bg)] px-3.5 py-2.5 text-[15px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] sm:text-[14px] ${
                          errors.note
                            ? 'border-[var(--input-error-border)] focus:border-[var(--input-error-border)]'
                            : 'border-[var(--input-border)] focus:border-[var(--input-focus-border)]'
                        }`}
                      />
                      {errors.note && (
                        <p
                          id="checkout-note-error"
                          className="mt-1.5 flex items-start gap-1.5 text-[13px] text-[var(--color-error)]"
                        >
                          <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{errors.note}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Phương thức thanh toán — Chỉ COD mô phỏng */}
                <fieldset className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 sm:p-8">
                  <legend className="sr-only">Phương thức thanh toán</legend>
                  <p className="text-[12px] font-medium text-[var(--color-highlight)]">Bước 02</p>
                  <h2 className="mt-1 font-display text-[23px] font-medium text-[var(--color-text)]">
                    Phương thức thanh toán
                  </h2>

                  <label className="mt-4 flex cursor-pointer items-start gap-3.5 rounded-[var(--tnx-radius-sm)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod_simulated"
                      checked
                      readOnly
                      className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Truck
                          className="h-4 w-4 text-[var(--color-primary)]"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <span className="text-[14.5px] font-semibold text-[var(--color-text)]">
                          COD — Thanh toán khi nhận hàng (mô phỏng)
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-[1.6] text-[var(--color-text-muted)]">
                        Phiên bản MVP chỉ hỗ trợ đặt hàng mô phỏng COD. Không tích hợp ví điện tử,
                        thẻ ngân hàng hay mã QR chuyển khoản và không yêu cầu chuyển tiền thật.
                      </p>
                    </div>
                  </label>
                </fieldset>
              </div>

              {/* Khu vực 2 — Tóm tắt đơn hàng (5/12) */}
              <aside aria-label="Tóm tắt đơn hàng" className="lg:col-span-5">
                <div className="sticky top-[96px] rounded-[var(--card-radius)] border border-[var(--color-border)] border-t-2 border-t-[var(--color-primary)] bg-[var(--color-surface)] p-6 sm:p-7">
                  <div className="flex items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
                    <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                      Tóm tắt đơn hàng
                    </h2>
                    <span className="text-[13px] text-[var(--color-text-muted)] tabular-nums">
                      {totalItems} sản phẩm
                    </span>
                  </div>

                  <ul className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
                    {items.map((item) => (
                      <li key={item.key} className="flex gap-3.5 py-4">
                        <div className="w-16 shrink-0 overflow-hidden rounded-[var(--tnx-radius-xs)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-bg)]">
                          <CoffeeImage
                            src={item.imageUrl}
                            alt={item.imageAlt}
                            width={item.imageWidth}
                            height={item.imageHeight}
                            loading="lazy"
                            decoding="async"
                            compactFallback
                            className="aspect-[4/5] w-full object-cover"
                            fallbackClassName="aspect-[4/5] w-full"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-1 text-[13.5px]">
                          <div>
                            <p className="font-display text-[15.5px] font-medium text-[var(--color-text)]">
                              {item.productName}
                            </p>
                            <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)] tabular-nums">
                              Gói {item.weightGrams}g · {item.grindLabel}
                            </p>
                          </div>
                          <div className="mt-1 flex items-baseline justify-between gap-2 tabular-nums">
                            <span className="text-[12.5px] text-[var(--color-text-muted)]">
                              {formatVnd(item.unitPrice)} × {item.quantity}
                            </span>
                            <span className="font-semibold text-[var(--color-text)]">
                              {formatVnd(item.lineTotal)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-4 space-y-2.5 text-[14px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[var(--color-text-muted)]">Tổng số lượng</dt>
                      <dd className="font-medium text-[var(--color-text)] tabular-nums">
                        {totalItems} gói
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[var(--color-text-muted)]">Phí giao hàng</dt>
                      <dd className="text-[13px] text-[var(--color-text-muted)]">
                        0₫ (chưa tính trong bản mô phỏng)
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-[var(--color-border)] pt-4">
                    <span className="text-[15px] font-semibold text-[var(--color-text)]">
                      Tổng tiền dự kiến
                    </span>
                    <span className="font-display text-[26px] font-semibold text-[var(--color-primary)] tabular-nums">
                      {formatVnd(totalAmount)}
                    </span>
                  </div>

                  <p className="mt-3 flex items-start gap-2 text-[12px] leading-[1.6] text-[var(--color-text-muted)]">
                    <Info
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>
                      Tổng tiền chính thức và tồn kho sẽ được máy chủ xác minh lại từ PostgreSQL khi
                      bạn bấm xác nhận đặt hàng.
                    </span>
                  </p>

                  <div className="mt-6 flex flex-col gap-3">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={
                        isSubmitting ||
                        !isCartVerified ||
                        items.length === 0 ||
                        isPendingDifferentFromCart ||
                        isPendingEnvironmentMismatch
                      }
                      className="w-full"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2
                            className="h-4 w-4 motion-safe:animate-spin"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Đang đặt hàng...</span>
                        </>
                      ) : (
                        <span>Xác nhận đặt hàng (mô phỏng)</span>
                      )}
                    </Button>

                    <ButtonLink to="/cart" variant="outline" size="md" className="w-full">
                      Chỉnh sửa giỏ hàng
                    </ButtonLink>
                  </div>
                </div>
              </aside>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
