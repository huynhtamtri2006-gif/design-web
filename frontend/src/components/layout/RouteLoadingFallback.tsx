/**
 * Màn hình chờ khi tải mã nguồn trang theo cơ chế React.lazy (N16).
 * Khớp chiều cao và cấu trúc Banner Espresso Đậm + Nền Kem để tránh nhảy bố cục (CLS).
 */
export function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải nội dung trang"
      className="flex min-h-[65vh] flex-1 flex-col bg-[var(--color-bg)]"
    >
      {/* Khung chờ Banner nền Espresso Đậm */}
      <div className="border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-10 lg:py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="h-3.5 w-36 rounded-[2px] bg-[var(--color-text-on-dark)]/12 motion-safe:animate-pulse" />
          <div className="mt-6 h-[1.5px] w-9 bg-[var(--color-highlight-on-dark)]/50" />
          <div className="mt-4 h-9 w-64 max-w-[80%] rounded-[2px] bg-[var(--color-text-on-dark)]/15 motion-safe:animate-pulse sm:h-11 sm:w-80" />
          <div className="mt-3.5 h-4 w-96 max-w-full rounded-[2px] bg-[var(--color-text-on-dark)]/10 motion-safe:animate-pulse" />
        </div>
      </div>

      {/* Khung chờ nội dung nền Kem cổ điển */}
      <div className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-28 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)]/75 motion-safe:animate-pulse" />
            <div className="h-28 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)]/75 motion-safe:animate-pulse" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-52 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)]/75 motion-safe:animate-pulse" />
          </div>
        </div>
        <span className="sr-only">Đang tải nội dung trang TIỆM NGÀY XƯA...</span>
      </div>
    </div>
  );
}
