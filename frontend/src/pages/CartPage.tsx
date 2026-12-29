import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Button, ButtonLink } from '../components/ui/Button';
import { CoffeeImage } from '../components/ui/CoffeeImage';
import { PageBanner } from '../components/ui/PageBanner';
import { useCart } from '../context/CartContext';
import { formatVnd } from '../services/productService';
import type { CartActionResult } from '../types/cart';

export function CartPage() {
  const {
    storedItems,
    items,
    totalItems,
    totalAmount,
    syncNotices,
    catalogStatus,
    catalogError,
    isCartVerified,
    refreshCatalog,
    updateQuantity,
    removeItem,
    clearCart,
    dismissSyncNotices,
    getVariantQuantityInCart,
  } = useCart();

  const hasStoredItems = storedItems.length > 0;
  const isVerifyingCart = hasStoredItems && (catalogStatus === 'loading' || catalogStatus === 'idle');
  const isVerificationError = hasStoredItems && catalogStatus === 'error';

  const [actionFeedback, setActionFeedback] = useState<{
    tick: number;
    result: CartActionResult;
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  function handleUpdateQuantity(itemKey: string, nextQuantity: number) {
    const result = updateQuantity(itemKey, nextQuantity);
    setActionFeedback((prev) => ({ tick: (prev?.tick ?? 0) + 1, result }));
    setConfirmClearOpen(false);
  }

  function handleRemoveItem(itemKey: string) {
    const result = removeItem(itemKey);
    setActionFeedback((prev) => ({ tick: (prev?.tick ?? 0) + 1, result }));
    setConfirmClearOpen(false);
  }

  function handleConfirmClearCart() {
    clearCart();
    setConfirmClearOpen(false);
    setActionFeedback((prev) => ({
      tick: (prev?.tick ?? 0) + 1,
      result: {
        ok: true,
        status: 'removed',
        message: 'Đã xóa toàn bộ sản phẩm trong giỏ hàng.',
      },
    }));
  }

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm đồng bộ phong cách Dark Cinematic Luxury */}
      <PageBanner
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Giỏ hàng' }]}
        title="Giỏ hàng của bạn"
        description="Kiểm tra lại khối lượng, độ xay và số lượng từng gói cà phê trước khi chuyển sang bước đặt hàng mô phỏng."
        aside={
          <p
            aria-live="polite"
            className="text-[14px] text-[var(--color-text-on-dark-muted)] tabular-nums"
          >
            Hiện có{' '}
            <strong className="font-semibold text-[var(--color-highlight-on-dark)]">
              {totalItems}
            </strong>{' '}
            sản phẩm trong giỏ
          </p>
        }
      />

      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          {/* Thông báo đồng bộ / làm sạch dữ liệu localStorage hoặc biến thể không còn tồn tại */}
          {syncNotices.length > 0 && (
            <div
              role="status"
              aria-live="polite"
              className="tnx-soft-fade mb-6 flex items-start justify-between gap-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-warning)]/35 bg-[var(--color-warning-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <ul className="space-y-1">
                  {syncNotices.map((notice, idx) => (
                    <li key={`${notice.type}-${idx}`}>{notice.message}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={dismissSyncNotices}
                aria-label="Đóng thông báo cập nhật giỏ hàng"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] lg:h-9 lg:w-9"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Thông báo kết quả thao tác cập nhật/xóa thực tế */}
          {actionFeedback && (
            <div
              key={actionFeedback.tick}
              role={actionFeedback.result.ok ? 'status' : 'alert'}
              aria-live="polite"
              className={`tnx-soft-fade mb-6 flex items-start justify-between gap-4 rounded-[var(--tnx-radius-sm)] border p-4 text-[13.5px] leading-[1.6] text-[var(--color-text)] ${
                actionFeedback.result.ok
                  ? 'border-[var(--color-success)]/35 bg-[var(--color-success-soft)]'
                  : 'border-[var(--color-error)]/35 bg-[var(--color-error-soft)]'
              }`}
            >
              <div className="flex items-start gap-3">
                {actionFeedback.result.ok ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                <span>{actionFeedback.result.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                aria-label="Đóng thông báo"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] lg:h-8 lg:w-8"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Trạng thái Đang xác minh / Lỗi xác minh / Giỏ hàng trống / Giỏ hàng đã đồng bộ */}
          {isVerifyingCart ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="Đang đồng bộ giá và tồn kho giỏ hàng từ máy chủ"
              className="mx-auto max-w-[760px] rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8"
            >
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                Đang đồng bộ giá và tồn kho giỏ hàng...
              </h2>
              <p className="mt-2 text-[14px] text-[var(--color-text-muted)]">
                Hệ thống đang kiểm tra lại giá bán và tồn kho hiện tại từ máy chủ cho {totalItems}{' '}
                sản phẩm bạn đã chọn.
              </p>
              <div className="mt-6 space-y-4">
                <div className="tnx-skeleton h-20 w-full rounded-[var(--tnx-radius-sm)]" />
                <div className="tnx-skeleton h-20 w-full rounded-[var(--tnx-radius-sm)]" />
              </div>
            </div>
          ) : isVerificationError ? (
            <div
              role="alert"
              className="tnx-soft-fade mx-auto max-w-[760px] rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:p-8"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                    Chưa thể xác minh giá và tồn kho giỏ hàng
                  </h2>
                  <p className="mt-2 text-[14.5px] leading-[1.65] text-[var(--color-text-muted)]">
                    {catalogError ??
                      'Không thể kết nối máy chủ để kiểm tra danh mục sản phẩm hiện tại.'}
                  </p>
                  <p className="mt-2 text-[13.5px] leading-[1.6] text-[var(--color-text)]">
                    Giỏ hàng gồm <strong className="tabular-nums">{storedItems.length} dòng</strong>{' '}
                    (<strong className="tabular-nums">{totalItems} gói</strong>) của bạn vẫn được
                    giữ nguyên trên trình duyệt và chưa bị xóa. Vui lòng thử lại để xác minh trước
                    khi đặt hàng.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => void refreshCatalog()}
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>Thử lại</span>
                    </Button>
                    <Button type="button" variant="outline" size="md" disabled>
                      <span>Tiến hành đặt hàng</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="tnx-soft-fade mx-auto flex max-w-[680px] flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-16 text-center sm:px-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-primary)]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div
                aria-hidden="true"
                className="mt-5 h-[1.5px] w-9 bg-[var(--color-highlight)]/60"
              />
              <h2 className="mt-4 font-display text-[26px] font-medium text-[var(--color-text)]">
                Giỏ hàng của bạn đang trống
              </h2>
              <p className="mt-2.5 max-w-[46ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Hãy chọn một gói cà phê hạt nguyên chất hoặc rang xay theo đúng kiểu pha quen thuộc
                để bắt đầu trải nghiệm đặt hàng tại TIỆM NGÀY XƯA.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <ButtonLink to="/products" variant="primary" size="md">
                  <span>Tiếp tục mua sắm</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to="/" variant="outline" size="md">
                  Quay về Trang chủ
                </ButtonLink>
              </div>
            </div>
          ) : (
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
              {/* Cột trái (8/12): Danh sách sản phẩm trong giỏ tinh giản */}
              <div className="lg:col-span-8">
                <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {items.map((item) => {
                    const otherLinesSameVariant = getVariantQuantityInCart(
                      item.variantId,
                      item.key,
                    );
                    const maxForLine = Math.max(1, item.stockQuantity - otherLinesSameVariant);

                    return (
                      <li key={item.key} className="py-6 sm:py-7">
                        <div className="flex flex-col gap-5 sm:flex-row">
                          {/* Ảnh sản phẩm đồng bộ khung 4:5 viền mảnh */}
                          <Link
                            to={`/products/${item.productSlug}`}
                            className="group block w-24 shrink-0 overflow-hidden rounded-[var(--tnx-radius-xs)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-surface)] sm:w-28"
                            aria-label={`Xem chi tiết ${item.productName}`}
                          >
                            <CoffeeImage
                              src={item.imageUrl}
                              alt={item.imageAlt}
                              width={item.imageWidth}
                              height={item.imageHeight}
                              loading="lazy"
                              decoding="async"
                              compactFallback
                              className="aspect-[4/5] w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[var(--tnx-ease-out-expo)] motion-safe:group-hover:scale-[1.045]"
                              fallbackClassName="aspect-[4/5] w-full"
                            />
                          </Link>

                          {/* Thông tin + Điều khiển số lượng + Thành tiền */}
                          <div className="flex flex-1 flex-col justify-between gap-4">
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                              <div>
                                <p className="text-[12px] text-[var(--color-highlight)]">
                                  {item.origin}
                                </p>
                                <h2 className="mt-0.5 font-display text-[21px] leading-[1.28] font-medium text-[var(--color-text)]">
                                  <Link
                                    to={`/products/${item.productSlug}`}
                                    className="transition-colors duration-[var(--tnx-duration-hover)] hover:text-[var(--color-primary-bright)]"
                                  >
                                    {item.productName}
                                  </Link>
                                </h2>
                                <p className="mt-1.5 text-[13px] text-[var(--color-text-muted)] tabular-nums">
                                  Gói {item.weightGrams}g · {item.grindLabel} · Mã {item.sku}
                                </p>
                              </div>

                              <div className="sm:text-right">
                                <p className="text-[12px] text-[var(--color-text-muted)]">
                                  Đơn giá
                                </p>
                                <p className="text-[15px] font-medium text-[var(--color-text)] tabular-nums">
                                  {formatVnd(item.unitPrice)}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)]/70 pt-4">
                              {/* Bộ tăng/giảm số lượng + Xóa */}
                              <div className="flex flex-wrap items-center gap-3">
                                <div className="inline-flex items-center rounded-[var(--btn-radius)] border border-[var(--color-control-border)] bg-[var(--color-bg)]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateQuantity(item.key, item.quantity - 1)
                                    }
                                    disabled={item.quantity <= 1}
                                    aria-label={`Giảm số lượng ${item.productName} ${item.weightGrams}g`}
                                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-40 lg:h-9 lg:w-9"
                                  >
                                    <Minus
                                      className="h-4 w-4"
                                      strokeWidth={1.5}
                                      aria-hidden="true"
                                    />
                                  </button>
                                  <output
                                    aria-label={`Số lượng ${item.productName} ${item.weightGrams}g`}
                                    className="min-w-[40px] text-center text-[14px] font-semibold text-[var(--color-text)] tabular-nums"
                                  >
                                    {item.quantity}
                                  </output>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateQuantity(item.key, item.quantity + 1)
                                    }
                                    disabled={item.quantity >= maxForLine}
                                    aria-label={`Tăng số lượng ${item.productName} ${item.weightGrams}g`}
                                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-40 lg:h-9 lg:w-9"
                                  >
                                    <Plus
                                      className="h-4 w-4"
                                      strokeWidth={1.5}
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(item.key)}
                                  aria-label={`Xóa ${item.productName} (${item.weightGrams}g · ${item.grindLabel}) khỏi giỏ hàng`}
                                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] px-3 text-[13px] font-medium text-[var(--color-text-muted)] transition-[background-color,color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-error-soft)] hover:text-[var(--color-error)] motion-safe:active:scale-[0.98] lg:min-h-[36px]"
                                >
                                  <Trash2
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                  />
                                  <span>Xóa</span>
                                </button>
                              </div>

                              {/* Thành tiền từng dòng */}
                              <div className="text-right">
                                <p className="text-[12px] text-[var(--color-text-muted)]">
                                  Thành tiền
                                </p>
                                <p
                                  key={`${item.key}-${item.lineTotal}`}
                                  className="tnx-soft-fade font-display text-[19px] font-semibold text-[var(--color-text)] tabular-nums"
                                >
                                  {formatVnd(item.lineTotal)}
                                </p>
                              </div>
                            </div>

                            {/* Ghi chú giới hạn tồn kho mẫu rõ ràng khi chạm trần */}
                            {item.quantity >= maxForLine && (
                              <p className="text-[12px] text-[var(--color-text-muted)] tabular-nums">
                                {otherLinesSameVariant > 0
                                  ? `Đã đạt mức tối đa ${maxForLine} gói cho độ xay này (cùng dùng tồn kho mẫu ${item.stockQuantity} gói với ${otherLinesSameVariant} gói ở độ xay khác).`
                                  : `Đã đạt mức tối đa ${item.stockQuantity} gói theo tồn kho mẫu.`}
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Thanh hành động dưới danh sách */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <Link
                    to="/products"
                    className="tnx-inline-link inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)] lg:min-h-0"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Tiếp tục mua sắm</span>
                  </Link>

                  {!confirmClearOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-muted)] underline underline-offset-4 hover:text-[var(--color-error)] lg:min-h-0"
                    >
                      Xóa toàn bộ giỏ hàng
                    </button>
                  ) : (
                    <div className="tnx-soft-fade flex flex-wrap items-center gap-2 rounded-[var(--tnx-radius-sm)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] px-3.5 py-2 text-[13px]">
                      <span className="text-[var(--color-text)]">Xác nhận xóa toàn bộ giỏ?</span>
                      <button
                        type="button"
                        onClick={handleConfirmClearCart}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--btn-radius)] bg-[var(--color-error)] px-3 font-medium text-[var(--tnx-ivory-paper)] hover:opacity-90 lg:min-h-[32px]"
                      >
                        Xóa tất cả
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearOpen(false)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--btn-radius)] border border-[var(--color-control-border)] bg-[var(--color-bg)] px-3 font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)] lg:min-h-[32px]"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Cột phải (4/12): Khối tóm tắt đơn hàng nổi bật trên nền Be ấm */}
              <aside aria-label="Tóm tắt giỏ hàng" className="lg:col-span-4">
                <div className="sticky top-[96px] rounded-[var(--card-radius)] border border-[var(--color-border)] border-t-2 border-t-[var(--color-primary)] bg-[var(--color-surface)] p-6 sm:p-7">
                  <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                    Tóm tắt giỏ hàng
                  </h2>

                  <dl className="mt-5 space-y-3 border-y border-[var(--color-border)] py-5 text-[14px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[var(--color-text-muted)]">Tổng số lượng</dt>
                      <dd className="font-medium text-[var(--color-text)] tabular-nums">
                        {totalItems} sản phẩm ({items.length} dòng)
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[var(--color-text-muted)]">Tạm tính</dt>
                      <dd
                        key={`subtotal-${totalAmount}`}
                        className="tnx-soft-fade font-medium text-[var(--color-text)] tabular-nums"
                      >
                        {formatVnd(totalAmount)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[var(--color-text-muted)]">Phí vận chuyển</dt>
                      <dd className="text-[13px] text-[var(--color-text-muted)]">
                        Chưa áp dụng (mô phỏng)
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <span className="text-[15px] font-semibold text-[var(--color-text)]">
                      Tổng tiền hàng
                    </span>
                    <span
                      key={`total-${totalAmount}`}
                      aria-live="polite"
                      className="tnx-soft-fade font-display text-[28px] font-semibold text-[var(--color-primary)] tabular-nums"
                    >
                      {formatVnd(totalAmount)}
                    </span>
                  </div>

                  <p className="mt-3 text-[12.5px] leading-[1.6] text-[var(--color-text-muted)]">
                    Giá và tồn kho được đồng bộ trực tiếp theo danh mục hiện tại từ máy chủ. Chưa
                    bao gồm phí vận chuyển và chưa áp dụng mã giảm giá.
                  </p>

                  <div className="mt-6 flex flex-col gap-3">
                    {isCartVerified ? (
                      <ButtonLink to="/checkout" variant="primary" size="lg" className="w-full">
                        <span>Tiến hành đặt hàng</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </ButtonLink>
                    ) : (
                      <Button type="button" variant="primary" size="lg" disabled className="w-full">
                        <span>Tiến hành đặt hàng</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </Button>
                    )}
                    <ButtonLink to="/products" variant="outline" size="md" className="w-full">
                      Tiếp tục mua sắm
                    </ButtonLink>
                  </div>

                  <p className="mt-4 border-t border-[var(--color-border)] pt-3.5 text-[12px] leading-[1.6] text-[var(--color-text-muted)]">
                    Bước tiếp theo là đặt hàng mô phỏng (COD) — chưa tích hợp thanh toán trực tuyến
                    thật.
                  </p>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
