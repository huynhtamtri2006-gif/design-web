import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button, ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';
import { isApiError } from '../services/apiClient';
import { isGuestSessionError } from '../services/guestSessionService';
import {
  DEMO_ORDER_STATUS_LABELS,
  PENDING_ORDER_STORAGE_KEY,
  deleteGuestOrders,
  fetchOrders,
  formatOrderDateTime,
  getActiveOrderApiBaseUrl,
  hasUncertainPendingOrder,
} from '../services/orderService';
import { formatVnd } from '../services/productService';
import type {
  DemoOrderStatus,
  OrderHistorySort,
  OrderOut,
  OrderStatusFilter,
} from '../types/order';

const ORDER_SEARCH_DEBOUNCE_MS = 200;

const AVAILABLE_STATUSES: DemoOrderStatus[] = ['cho_xac_nhan_demo'];

export function AccountPage() {
  const [orders, setOrders] = useState<OrderOut[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [hasAnyOrdersInSession, setHasAnyOrdersInSession] = useState(false);
  const [isLoading, setIsLoading] = useState(() => typeof window !== 'undefined');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [searchCode, setSearchCode] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<OrderHistorySort>('newest');
  const [expandedOrderCode, setExpandedOrderCode] = useState<string | null>(null);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [clearFeedback, setClearFeedback] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const activeApiBaseUrl = getActiveOrderApiBaseUrl();
  const [pendingOrderBlocked, setPendingOrderBlocked] = useState<boolean>(() =>
    hasUncertainPendingOrder(undefined, activeApiBaseUrl),
  );

  const requestIdRef = useRef(0);
  const prevSearchRef = useRef<string | null>(null);
  const isDeletingRef = useRef(false);

  const hasActiveFilter = searchCode.trim() !== '' || statusFilter !== 'all';

  // Đồng bộ cảnh báo pending order giữa các tab trình duyệt
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== PENDING_ORDER_STORAGE_KEY) return;
      setPendingOrderBlocked(hasUncertainPendingOrder(undefined, activeApiBaseUrl));
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [activeApiBaseUrl]);

  // Truy vấn lịch sử đơn hàng trực tiếp từ GET /api/v1/orders với AbortController + requestId + debounce 200ms
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    const isTypingChange =
      prevSearchRef.current !== null && prevSearchRef.current !== searchCode;
    prevSearchRef.current = searchCode;
    const delayMs = isTypingChange ? ORDER_SEARCH_DEBOUNCE_MS : 0;

    setIsLoading(true);
    setLoadError(null);

    const timer = window.setTimeout(() => {
      void fetchOrders(
        {
          query: searchCode,
          status: statusFilter,
          sort: sortOrder,
        },
        { signal: controller.signal },
      )
        .then((result) => {
          if (requestId !== requestIdRef.current) return;
          setOrders(result.items);
          setTotalOrders(result.total);
          if (!hasActiveFilter) {
            setHasAnyOrdersInSession(result.total > 0);
          } else if (result.total > 0) {
            setHasAnyOrdersInSession(true);
          }
          setExpandedOrderCode((prev) => {
            if (prev && result.items.some((item) => item.orderCode === prev)) {
              return prev;
            }
            return result.items[0]?.orderCode ?? null;
          });
          setLoadError(null);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (requestId !== requestIdRef.current) return;
          if (isApiError(err) && err.isAborted) return;

          setOrders([]);
          setTotalOrders(0);
          setLoadError(
            isApiError(err) || isGuestSessionError(err)
              ? err.message
              : 'Chưa thể tải lịch sử đơn hàng từ máy chủ. Vui lòng nhấn Thử lại.',
          );
          setIsLoading(false);
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchCode, statusFilter, sortOrder, hasActiveFilter, retryTick]);

  function handleToggleDetail(orderCode: string) {
    setExpandedOrderCode((prev) => (prev === orderCode ? null : orderCode));
  }

  function handleResetOrderFilters() {
    setSearchCode('');
    setStatusFilter('all');
    setSortOrder('newest');
  }

  async function handleConfirmClearHistory() {
    if (isDeletingRef.current) return;

    if (hasUncertainPendingOrder(undefined, activeApiBaseUrl)) {
      setPendingOrderBlocked(true);
      setConfirmClearOpen(false);
      setDeleteError(
        'Bạn đang có một đơn hàng chờ xác minh kết quả. Vui lòng kiểm tra lại ở trang Đặt hàng trước khi xóa lịch sử.',
      );
      return;
    }

    isDeletingRef.current = true;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const deleted = await deleteGuestOrders();
      setOrders([]);
      setTotalOrders(0);
      setHasAnyOrdersInSession(false);
      setExpandedOrderCode(null);
      setConfirmClearOpen(false);
      setSearchCode('');
      setStatusFilter('all');
      setClearFeedback(
        `Đã xóa ${deleted.deletedCount} đơn hàng mô phỏng của phiên khách này khỏi máy chủ. Giỏ hàng hiện tại trên trình duyệt vẫn được giữ nguyên (thao tác này không hoàn tồn kho).`,
      );
    } catch (err) {
      setDeleteError(
        isApiError(err) || isGuestSessionError(err)
          ? err.message
          : 'Chưa thể xóa lịch sử đơn hàng lúc này. Vui lòng thử lại sau.',
      );
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
    }
  }

  const showFilterBar = hasAnyOrdersInSession || hasActiveFilter;

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm */}
      <PageBanner
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Tài khoản khách hàng' }]}
        title="Tài khoản & Lịch sử đơn hàng"
        description="Theo dõi các đơn hàng COD mô phỏng của phiên khách hiện tại được lưu trên máy chủ PostgreSQL."
        aside={
          <div className="flex flex-wrap gap-2.5">
            <ButtonLink to="/products" variant="ivory" size="sm">
              Tiếp tục mua sắm
            </ButtonLink>
            <ButtonLink to="/cart" variant="outline-dark" size="sm">
              Xem giỏ hàng
            </ButtonLink>
          </div>
        }
      />

      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          {/* Thông báo minh bạch về phạm vi phiên khách trên máy chủ */}
          <div className="mb-8 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              <strong>Lưu ý về tài khoản và phiên khách:</strong> Lịch sử đơn hàng mô phỏng dưới đây
              được truy vấn trực tiếp từ máy chủ theo mã phiên khách ẩn danh của trình duyệt này,
              không gắn với tài khoản đăng nhập thật và không lưu thông tin cá nhân (tên, SĐT,
              email, địa chỉ).
            </p>
          </div>

          {/* Cảnh báo khi còn đơn hàng đang chờ xác minh kết quả */}
          {pendingOrderBlocked && (
            <div
              role="status"
              className="tnx-soft-fade mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-warning)]/40 bg-[var(--color-warning-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>
                  Bạn đang có một đơn hàng chờ xác minh kết quả. Chức năng xóa lịch sử được tạm
                  khóa để bảo vệ mã chống trùng lặp — hãy kiểm tra lại tại trang Đặt hàng trước.
                </span>
              </div>
              <ButtonLink to="/checkout" variant="outline" size="sm">
                Kiểm tra đơn đang chờ
              </ButtonLink>
            </div>
          )}

          {/* Thông báo lỗi khi xóa lịch sử */}
          {deleteError && (
            <div
              role="alert"
              aria-live="polite"
              className="tnx-soft-fade mb-6 flex items-start justify-between gap-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-error)]/35 bg-[var(--color-error-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{deleteError}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteError(null)}
                aria-label="Đóng thông báo lỗi xóa lịch sử"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] lg:h-8 lg:w-8"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Thông báo sau khi xóa lịch sử thành công */}
          {clearFeedback && (
            <div
              role="status"
              aria-live="polite"
              className="tnx-soft-fade mb-6 flex items-start justify-between gap-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-success)]/35 bg-[var(--color-success-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{clearFeedback}</span>
              </div>
              <button
                type="button"
                onClick={() => setClearFeedback(null)}
                aria-label="Đóng thông báo xóa lịch sử"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] lg:h-8 lg:w-8"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Bố cục cửa hàng biên tập 2 cột: Trạng thái & Hồ sơ (4/12) + Lịch sử đơn (8/12) */}
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Cột trái: Trạng thái tài khoản + Hồ sơ chuẩn bị cho lộ trình mở rộng */}
            <aside aria-label="Thông tin tài khoản" className="space-y-6 lg:col-span-4">
              {/* Khối 1: Trạng thái tài khoản */}
              <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] border-t-2 border-t-[var(--color-primary)] bg-[var(--color-surface)] p-6">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-primary)]">
                    <User className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[12px] font-medium text-[var(--color-highlight)]">
                      Trạng thái hiện tại
                    </p>
                    <p className="font-display text-[20px] font-medium text-[var(--color-text)]">
                      Phiên khách trải nghiệm
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-[13.5px] leading-[1.68] text-[var(--color-text-muted)]">
                  Đơn hàng mô phỏng của bạn được lưu tách biệt trên máy chủ theo phiên trình duyệt.
                  Chức năng đăng nhập/đăng ký bằng tài khoản thuộc lộ trình mở rộng sau bản MVP.
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  <ButtonLink to="/login" variant="primary" size="md" className="w-full">
                    Xem giao diện Đăng nhập
                  </ButtonLink>
                  <ButtonLink to="/register" variant="outline" size="md" className="w-full">
                    Xem giao diện Đăng ký
                  </ButtonLink>
                </div>
              </div>

              {/* Khối 2: Khu vực hồ sơ */}
              <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-[var(--color-primary)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-[19px] font-medium text-[var(--color-text)]">
                    Hồ sơ khách hàng
                  </h2>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[var(--color-text-muted)]">
                  Phiên bản Mini Full-stack MVP áp dụng chính sách Zero PII — không thu thập hay lưu
                  thông tin cá nhân của người dùng.
                </p>

                <dl className="mt-4 divide-y divide-[var(--color-border)] border-t border-[var(--color-border)] text-[13.5px]">
                  <div className="py-3">
                    <dt className="text-[12px] text-[var(--color-text-muted)]">Chế độ phiên</dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Phiên khách ẩn danh (X-Guest-Token)
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-[12px] text-[var(--color-text-muted)]">Tài khoản đăng nhập</dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Tạm hoãn (Future Roadmap sau V1.0)
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-[12px] text-[var(--color-text-muted)]">
                      Bảo vệ dữ liệu cá nhân
                    </dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Không lưu tên, SĐT, email hoặc địa chỉ
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>

            {/* Cột phải: Lịch sử đơn hàng mô phỏng từ Backend */}
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                <div>
                  <h2 className="font-display text-[25px] font-medium text-[var(--color-text)]">
                    Lịch sử đơn hàng mô phỏng
                  </h2>
                  <p
                    aria-live="polite"
                    className="mt-1 text-[13.5px] text-[var(--color-text-muted)] tabular-nums"
                  >
                    {isLoading
                      ? 'Đang tải lịch sử đơn hàng từ máy chủ...'
                      : loadError
                        ? 'Chưa thể tải lịch sử đơn hàng'
                        : totalOrders === 0
                          ? hasActiveFilter
                            ? '0 đơn hàng khớp bộ lọc hiện tại'
                            : 'Chưa có đơn hàng mô phỏng nào trong phiên này'
                          : `Tìm thấy ${totalOrders} đơn hàng mô phỏng thuộc phiên khách này`}
                  </p>
                </div>

                {hasAnyOrdersInSession && !confirmClearOpen && !loadError && (
                  <button
                    type="button"
                    disabled={pendingOrderBlocked || isDeleting}
                    onClick={() => {
                      setConfirmClearOpen(true);
                      setClearFeedback(null);
                      setDeleteError(null);
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] px-3 text-[13px] font-medium text-[var(--color-text-muted)] transition-[background-color,color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-error-soft)] hover:text-[var(--color-error)] disabled:cursor-not-allowed disabled:opacity-45 motion-safe:active:scale-[0.98] lg:min-h-[36px]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Xóa lịch sử đơn demo</span>
                  </button>
                )}
              </div>

              {/* Hộp xác nhận xóa lịch sử đơn hàng kèm giải thích rõ không hủy đơn / không hoàn tồn kho */}
              {confirmClearOpen && hasAnyOrdersInSession && (
                <div
                  role="alertdialog"
                  aria-labelledby="clear-history-title"
                  aria-describedby="clear-history-desc"
                  className="tnx-soft-fade mt-5 rounded-[var(--card-radius)] border border-[var(--color-error)]/35 bg-[var(--color-error-soft)] p-5"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="flex-1">
                      <h3
                        id="clear-history-title"
                        className="font-display text-[18px] font-medium text-[var(--color-text)]"
                      >
                        Xác nhận xóa toàn bộ lịch sử đơn hàng mô phỏng?
                      </h3>
                      <p
                        id="clear-history-desc"
                        className="mt-1.5 text-[13.5px] leading-[1.65] text-[var(--color-text-muted)]"
                      >
                        Thao tác này sẽ xóa toàn bộ đơn hàng mô phỏng thuộc phiên khách hiện tại
                        khỏi máy chủ và không thể khôi phục. Lưu ý:{' '}
                        <strong className="font-semibold text-[var(--color-text)]">
                          xóa lịch sử không phải nghiệp vụ hủy đơn và không hoàn lại tồn kho mẫu
                        </strong>
                        . Giỏ hàng hiện tại trên trình duyệt sẽ <strong>không bị xóa</strong>.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleConfirmClearHistory()}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--btn-radius)] bg-[var(--color-error)] px-4 text-[14px] font-medium text-[var(--tnx-ivory-paper)] transition-[opacity,transform,scale] duration-[var(--tnx-duration-fast)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 motion-safe:active:scale-[0.98] lg:min-h-[38px]"
                        >
                          {isDeleting ? (
                            <>
                              <Loader2
                                className="h-4 w-4 motion-safe:animate-spin"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span>Đang xóa lịch sử...</span>
                            </>
                          ) : (
                            <span>Xác nhận xóa lịch sử</span>
                          )}
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmClearOpen(false)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Thanh tìm kiếm mã đơn, lọc trạng thái và sắp xếp */}
              {showFilterBar && (
                <div className="mt-5 grid gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label
                      htmlFor="account-order-search"
                      className="mb-1 block text-[12px] font-medium text-[var(--color-text-muted)]"
                    >
                      Tìm theo mã đơn
                    </label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <input
                        id="account-order-search"
                        type="search"
                        value={searchCode}
                        onChange={(e) => setSearchCode(e.target.value)}
                        placeholder="VD: TNX-DEMO-..."
                        className="h-11 w-full rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] pr-9 pl-9 text-[14px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--input-focus-border)]"
                      />
                      {searchCode.trim() !== '' && (
                        <button
                          type="button"
                          onClick={() => setSearchCode('')}
                          aria-label="Xóa từ khóa tìm mã đơn"
                          className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] lg:right-1 lg:h-9 lg:w-9"
                        >
                          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor="account-order-status"
                      className="mb-1 block text-[12px] font-medium text-[var(--color-text-muted)]"
                    >
                      Trạng thái
                    </label>
                    <select
                      id="account-order-status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as OrderStatusFilter)}
                      className="h-11 w-full cursor-pointer rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-[13.5px] text-[var(--color-text)] focus:border-[var(--input-focus-border)]"
                    >
                      <option value="all">Tất cả trạng thái</option>
                      {AVAILABLE_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {DEMO_ORDER_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor="account-order-sort"
                      className="mb-1 block text-[12px] font-medium text-[var(--color-text-muted)]"
                    >
                      Ngày đặt
                    </label>
                    <select
                      id="account-order-sort"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as OrderHistorySort)}
                      className="h-11 w-full cursor-pointer rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-[13.5px] text-[var(--color-text)] focus:border-[var(--input-focus-border)]"
                    >
                      <option value="newest">Mới nhất trước</option>
                      <option value="oldest">Cũ nhất trước</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Trạng thái Loading / Error / Empty / Danh sách đơn hàng */}
              {isLoading ? (
                <div
                  role="status"
                  aria-busy="true"
                  aria-label="Đang tải danh sách lịch sử đơn hàng"
                  className="mt-6 space-y-4"
                >
                  <div className="tnx-skeleton h-28 w-full rounded-[var(--card-radius)]" />
                  <div className="tnx-skeleton h-28 w-full rounded-[var(--card-radius)]" />
                </div>
              ) : loadError ? (
                <div
                  role="alert"
                  className="tnx-soft-fade mt-6 flex flex-col items-start justify-between gap-4 rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="font-display text-[19px] font-medium text-[var(--color-text)]">
                        Chưa thể tải lịch sử đơn hàng
                      </h3>
                      <p className="mt-1 text-[14px] text-[var(--color-text-muted)]">{loadError}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setRetryTick((prev) => prev + 1)}
                    className="shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Thử lại</span>
                  </Button>
                </div>
              ) : orders.length === 0 ? (
                hasActiveFilter ? (
                  <div className="tnx-soft-fade mt-6 flex flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-12 text-center">
                    <Search
                      className="h-7 w-7 text-[var(--color-text-muted)]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 font-display text-[20px] font-medium text-[var(--color-text)]">
                      Không tìm thấy đơn hàng khớp bộ lọc
                    </h3>
                    <p className="mt-1.5 text-[14px] text-[var(--color-text-muted)]">
                      Kiểm tra lại mã đơn hoặc đặt lại bộ lọc để xem toàn bộ lịch sử đơn hàng.
                    </p>
                    <div className="mt-5">
                      <Button variant="outline" size="sm" onClick={handleResetOrderFilters}>
                        Đặt lại tìm kiếm
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="tnx-soft-fade mt-6 flex flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-14 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-primary)]">
                      <FileText className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-[22px] font-medium text-[var(--color-text)]">
                      Chưa có đơn hàng mô phỏng nào
                    </h3>
                    <p className="mt-2 max-w-[46ch] text-[14.5px] leading-[1.7] text-[var(--color-text-muted)]">
                      Khi bạn thêm cà phê vào giỏ và hoàn tất đặt hàng mô phỏng ở trang Checkout,
                      đơn hàng xác nhận từ máy chủ sẽ hiển thị tại đây.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <ButtonLink to="/products" variant="primary" size="md">
                        <span>Khám phá cửa hàng cà phê</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </ButtonLink>
                      <ButtonLink to="/cart" variant="outline" size="md">
                        Xem giỏ hàng
                      </ButtonLink>
                    </div>
                  </div>
                )
              ) : (
                <ol className="mt-6 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {orders.map((order) => {
                    const isExpanded = expandedOrderCode === order.orderCode;
                    const firstItem = order.items[0];
                    const remainingLineCount = order.items.length - 1;
                    const detailPanelId = `order-detail-${order.orderCode}`;

                    return (
                      <li key={order.orderCode} className="py-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-display text-[18px] font-semibold text-[var(--color-primary)] tabular-nums">
                                {order.orderCode}
                              </span>
                              <span className="rounded-[var(--badge-radius)] bg-[var(--color-warning-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--color-warning)]">
                                {order.statusLabel}
                              </span>
                            </div>

                            <p className="text-[13px] text-[var(--color-text-muted)] tabular-nums">
                              Đặt lúc: {formatOrderDateTime(order.createdAt)} ·{' '}
                              {order.paymentMethodLabel}
                            </p>

                            {firstItem && (
                              <p className="text-[14px] text-[var(--color-text)]">
                                <span className="font-medium">{firstItem.productName}</span>{' '}
                                <span className="text-[var(--color-text-muted)] tabular-nums">
                                  ({firstItem.weightGrams}g × {firstItem.quantity})
                                  {remainingLineCount > 0
                                    ? ` và ${remainingLineCount} dòng sản phẩm khác`
                                    : ''}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="flex flex-row items-end justify-between gap-4 sm:flex-col sm:text-right">
                            <div className="tabular-nums">
                              <p className="text-[12px] text-[var(--color-text-muted)]">
                                Tổng ({order.totalItems} gói)
                              </p>
                              <p className="font-display text-[20px] font-semibold text-[var(--color-text)]">
                                {formatVnd(order.totalAmount)}
                              </p>
                            </div>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-expanded={isExpanded}
                              aria-controls={detailPanelId}
                              onClick={() => handleToggleDetail(order.orderCode)}
                            >
                              <span>{isExpanded ? 'Thu gọn chi tiết' : 'Xem chi tiết'}</span>
                              {isExpanded ? (
                                <ChevronUp
                                  className="h-4 w-4"
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronDown
                                  className="h-4 w-4"
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          </div>
                        </div>

                        {/* Chi tiết đơn hàng mở rộng tại chỗ */}
                        {isExpanded && (
                          <div
                            id={detailPanelId}
                            className="tnx-panel-enter mt-5 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                              <h3 className="font-display text-[17px] font-medium text-[var(--color-text)]">
                                Chi tiết đơn hàng {order.orderCode}
                              </h3>
                              <Link
                                to={`/order-confirmation/${encodeURIComponent(order.orderCode)}`}
                                className="tnx-inline-link inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)] lg:min-h-0"
                              >
                                <span>Mở trang xác nhận</span>
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                />
                              </Link>
                            </div>

                            <ul className="divide-y divide-[var(--color-border)] text-[14px]">
                              {order.items.map((item) => (
                                <li
                                  key={`${item.variantId}-${item.grindId}`}
                                  className="flex flex-col justify-between gap-1.5 py-3.5 sm:flex-row sm:items-center"
                                >
                                  <div>
                                    <Link
                                      to={`/products/${item.productSlug}`}
                                      className="font-medium text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:text-[var(--color-primary-bright)]"
                                    >
                                      {item.productName}
                                    </Link>
                                    <p className="text-[12.5px] text-[var(--color-text-muted)] tabular-nums">
                                      Gói {item.weightGrams}g · {item.grindLabel} · Mã {item.sku}
                                    </p>
                                  </div>
                                  <div className="text-left sm:text-right tabular-nums">
                                    <p className="text-[12.5px] text-[var(--color-text-muted)]">
                                      {formatVnd(item.unitPrice)} × {item.quantity}
                                    </p>
                                    <p className="font-semibold text-[var(--color-text)]">
                                      {formatVnd(item.lineTotal)}
                                    </p>
                                  </div>
                                </li>
                              ))}
                            </ul>

                            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--color-border)] pt-3.5 text-[13.5px]">
                              <p className="text-[var(--color-text-muted)]">
                                {order.shippingNote} (Phí giao hàng: {formatVnd(order.shippingFee)})
                              </p>
                              <p className="font-semibold text-[var(--color-primary)] tabular-nums">
                                Tổng thanh toán: {formatVnd(order.totalAmount)}
                              </p>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
