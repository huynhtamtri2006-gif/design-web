import { useEffect, useMemo, useState } from 'react';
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
  Search,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button, ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';
import {
  DEMO_ORDERS_STORAGE_KEY,
  DEMO_ORDER_STATUS_LABELS,
  clearDemoOrderHistory,
  filterAndSortDemoOrders,
  formatOrderDateTime,
  loadDemoOrdersWithStatus,
} from '../services/orderService';
import { formatVnd } from '../services/productService';
import type {
  DemoOrderRecord,
  DemoOrderStatus,
  OrderHistorySort,
  OrderStatusFilter,
} from '../types/order';

export function AccountPage() {
  const [initialLoaded] = useState(() => loadDemoOrdersWithStatus());
  const [orders, setOrders] = useState<DemoOrderRecord[]>(initialLoaded.orders);
  const [storageNotice, setStorageNotice] = useState<string | null>(initialLoaded.notice);

  const [searchCode, setSearchCode] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<OrderHistorySort>('newest');
  const [expandedOrderCode, setExpandedOrderCode] = useState<string | null>(
    initialLoaded.orders[0]?.orderCode ?? null,
  );
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearFeedback, setClearFeedback] = useState<string | null>(null);

  // Đồng bộ lịch sử đơn hàng demo nếu có thay đổi từ tab khác trên trình duyệt
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== DEMO_ORDERS_STORAGE_KEY) return;
      const refreshed = loadDemoOrdersWithStatus();
      setOrders(refreshed.orders);
      setStorageNotice(refreshed.notice);
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const availableStatuses = useMemo<DemoOrderStatus[]>(() => {
    const seen = new Set<DemoOrderStatus>();
    for (const order of orders) {
      seen.add(order.status);
    }
    return Array.from(seen);
  }, [orders]);

  const visibleOrders = useMemo(
    () =>
      filterAndSortDemoOrders(orders, {
        query: searchCode,
        status: statusFilter,
        sort: sortOrder,
      }),
    [orders, searchCode, statusFilter, sortOrder],
  );

  function handleToggleDetail(orderCode: string) {
    setExpandedOrderCode((prev) => (prev === orderCode ? null : orderCode));
  }

  function handleResetOrderFilters() {
    setSearchCode('');
    setStatusFilter('all');
    setSortOrder('newest');
  }

  function handleConfirmClearHistory() {
    const countBefore = orders.length;
    clearDemoOrderHistory();
    setOrders([]);
    setExpandedOrderCode(null);
    setConfirmClearOpen(false);
    setStorageNotice(null);
    setSearchCode('');
    setStatusFilter('all');
    setClearFeedback(
      `Đã xóa ${countBefore} bản ghi đơn hàng mô phỏng khỏi trình duyệt này. Giỏ hàng hiện tại của bạn vẫn được giữ nguyên.`,
    );
  }

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm */}
      <PageBanner
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Tài khoản khách hàng' }]}
        title="Tài khoản & Lịch sử đơn hàng"
        description="Theo dõi các bản ghi đơn hàng mô phỏng bạn đã tạo trên trình duyệt này và xem cấu trúc không gian tài khoản chuẩn bị cho giai đoạn kết nối máy chủ."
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
          {/* Thông báo minh bạch về phạm vi lưu trữ cục bộ */}
          <div className="mb-8 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              <strong>Lưu ý về tài khoản và lịch sử đơn:</strong> Chức năng đăng nhập/xác thực chưa
              kết nối máy chủ. Lịch sử đơn hàng mô phỏng dưới đây chỉ được lưu tạm trên trình duyệt
              này, không gắn với tài khoản đã xác thực và không lưu tên, số điện thoại, email hay
              địa chỉ cá nhân của bạn.
            </p>
          </div>

          {/* Cảnh báo nếu dữ liệu lưu trữ bị hỏng/được làm sạch */}
          {storageNotice && (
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
                <span>{storageNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setStorageNotice(null)}
                aria-label="Đóng thông báo làm sạch dữ liệu"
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
            {/* Cột trái: Trạng thái tài khoản + Hồ sơ chuẩn bị cho Backend */}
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
                      Khách trải nghiệm
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-[13.5px] leading-[1.68] text-[var(--color-text-muted)]">
                  Hệ thống đăng nhập, đăng ký và xác thực JWT sẽ được tích hợp khi triển khai
                  Backend FastAPI &amp; PostgreSQL (Giai đoạn 4–5). Bạn có thể xem trước giao diện
                  bên dưới.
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

              {/* Khối 2: Khu vực hồ sơ chuẩn bị cho Backend */}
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
                  Chuẩn bị cho giai đoạn kết nối Backend — chưa lưu thông tin cá nhân trên trình
                  duyệt.
                </p>

                <dl className="mt-4 divide-y divide-[var(--color-border)] border-t border-[var(--color-border)] text-[13.5px]">
                  <div className="py-3">
                    <dt className="text-[12px] text-[var(--color-text-muted)]">Họ và tên</dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">Chưa đăng nhập</dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-[12px] text-[var(--color-text-muted)]">Email tài khoản</dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Chờ tích hợp xác thực (GĐ 4–5)
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-[12px] text-[var(--color-text-muted)]">
                      Sổ địa chỉ nhận hàng
                    </dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Lưu bảo mật tại máy chủ khi mở tài khoản thật
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>

            {/* Cột phải: Lịch sử đơn hàng mô phỏng */}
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
                    {orders.length === 0
                      ? 'Chưa có bản ghi đơn hàng nào'
                      : `Hiển thị ${visibleOrders.length} / ${orders.length} đơn hàng mô phỏng trên trình duyệt này`}
                  </p>
                </div>

                {orders.length > 0 && !confirmClearOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClearOpen(true);
                      setClearFeedback(null);
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] px-3 text-[13px] font-medium text-[var(--color-text-muted)] transition-[background-color,color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-error-soft)] hover:text-[var(--color-error)] motion-safe:active:scale-[0.98] lg:min-h-[36px]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Xóa lịch sử đơn demo</span>
                  </button>
                )}
              </div>

              {/* Hộp xác nhận xóa lịch sử đơn hàng kèm thông báo hậu quả rõ ràng */}
              {confirmClearOpen && orders.length > 0 && (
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
                        Thao tác này sẽ xóa vĩnh viễn toàn bộ{' '}
                        <strong className="font-semibold text-[var(--color-text)]">
                          {orders.length} đơn hàng mô phỏng
                        </strong>{' '}
                        khỏi trình duyệt này và không thể khôi phục. Giỏ hàng hiện tại của bạn cùng
                        các dữ liệu khác sẽ <strong>không bị ảnh hưởng</strong>.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={handleConfirmClearHistory}
                          className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--btn-radius)] bg-[var(--color-error)] px-4 text-[14px] font-medium text-[var(--tnx-ivory-paper)] transition-[opacity,transform,scale] duration-[var(--tnx-duration-fast)] hover:opacity-90 motion-safe:active:scale-[0.98] lg:min-h-[38px]"
                        >
                          Xác nhận xóa lịch sử
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmClearOpen(false)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Thanh tìm kiếm mã đơn, lọc trạng thái hiện có và sắp xếp ngày */}
              {orders.length > 0 && (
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
                      <option value="all">Tất cả ({orders.length})</option>
                      {availableStatuses.map((status) => (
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

              {/* Trạng thái lịch sử trống / không khớp bộ lọc / danh sách đơn hàng */}
              {orders.length === 0 ? (
                <div className="tnx-soft-fade mt-6 flex flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-14 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-primary)]">
                    <FileText className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-[22px] font-medium text-[var(--color-text)]">
                    Chưa có đơn hàng mô phỏng nào
                  </h3>
                  <p className="mt-2 max-w-[46ch] text-[14.5px] leading-[1.7] text-[var(--color-text-muted)]">
                    Khi bạn thêm cà phê vào giỏ và hoàn tất đặt hàng mô phỏng ở trang Checkout, bản
                    ghi đơn hàng sẽ tự động hiển thị tại đây.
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
              ) : visibleOrders.length === 0 ? (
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
                    Kiểm tra lại mã đơn hoặc đặt lại bộ lọc để xem toàn bộ lịch sử đã lưu.
                  </p>
                  <div className="mt-5">
                    <Button variant="outline" size="sm" onClick={handleResetOrderFilters}>
                      Đặt lại tìm kiếm
                    </Button>
                  </div>
                </div>
              ) : (
                <ol className="mt-6 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {visibleOrders.map((order) => {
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
                                {formatVnd(order.subtotalAmount)}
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
                              <p className="text-[var(--color-text-muted)]">{order.shippingNote}</p>
                              <p className="font-semibold text-[var(--color-primary)] tabular-nums">
                                Tổng tiền hàng: {formatVnd(order.subtotalAmount)}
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
