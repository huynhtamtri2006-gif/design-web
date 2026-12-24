import { Link } from 'react-router-dom';
import { FileText, Info } from 'lucide-react';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { ButtonLink } from '../components/ui/Button';

/**
 * Trang Chính sách giao hàng (/policies/shipping) — Bản dự thảo phục vụ dự án mô phỏng.
 * Không tự đặt mức phí vận chuyển, cam kết giao hàng hay mốc thời gian chưa được xác nhận.
 */
export function ShippingPolicyPage() {
  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)] py-10 lg:py-14">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Chính sách giao hàng' },
            ]}
          />

          <div className="mt-5 inline-flex items-center gap-2 rounded-[var(--badge-radius)] bg-[var(--color-warning-soft)] px-3 py-1 text-[12px] font-medium text-[var(--color-warning)]">
            <FileText className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Chính sách dự thảo · Phục vụ dự án mô phỏng</span>
          </div>

          <h1 className="mt-4 font-display text-[30px] leading-[1.18] font-semibold text-[var(--color-text)] sm:text-[40px]">
            Chính sách giao hàng
          </h1>
          <p className="mt-3 max-w-[65ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
            Tài liệu dưới đây phác thảo khung cấu trúc thông tin giao nhận cho website thương mại
            điện tử TIỆM NGÀY XƯA. Các điều khoản thương mại cụ thể chưa được ban hành chính thức.
          </p>
        </div>
      </section>

      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
          <div
            role="status"
            className="mb-10 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              <strong>Lưu ý bản dự thảo:</strong> Website hiện đang ở giai đoạn phát triển giao diện
              mô phỏng và chưa phát sinh giao hàng thực tế. Các thông số về phạm vi khu vực, thời
              gian dự kiến và biểu phí vận chuyển sẽ chỉ được công bố sau khi hoàn thiện phương án
              vận hành chính thức.
            </p>
          </div>

          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                1. Phạm vi giao hàng
              </h2>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                Dự kiến áp dụng cho các đơn hàng cà phê hạt nguyên chất và cà phê rang xay trong
                phạm vi nội địa Việt Nam. Danh sách khu vực giao trực tiếp và khu vực gửi qua đơn vị
                vận chuyển đối tác hiện <strong className="font-medium text-[var(--color-text)]">đang chờ hoàn thiện</strong>.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                2. Quy trình giao nhận dự kiến
              </h2>
              <ol className="mt-3 max-w-[68ch] list-decimal space-y-2 pl-5 text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                <li>Tiếp nhận và xác nhận quy cách đơn hàng (trọng lượng gói, dạng hạt hoặc độ xay).</li>
                <li>Đóng gói kín giữ hương và bàn giao cho bộ phận giao nhận khi hệ thống vận hành.</li>
                <li>
                  Cập nhật trạng thái đơn hàng theo tiến trình xử lý thực tế (sẽ kết nối qua Backend
                  và trang Tài khoản ở các giai đoạn tiếp theo).
                </li>
              </ol>
              <p className="mt-3 text-[13.5px] text-[var(--color-text-muted)]">
                Quy định đồng kiểm khi nhận hàng và đối tác vận chuyển cụ thể{' '}
                <strong className="font-medium text-[var(--color-text)]">đang chờ xác nhận</strong>.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                3. Thời gian giao hàng dự kiến
              </h2>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                Khung thời gian chuẩn bị mẻ rang và thời gian vận chuyển dự kiến theo từng tuyến địa
                lý hiện <strong className="font-medium text-[var(--color-text)]">chưa được ấn định</strong>{' '}
                trong bản dự thảo này. Tiệm không đưa ra cam kết số ngày giao hàng khi chưa có đơn
                vị vận chuyển và điểm xuất kho thực tế.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                4. Phí vận chuyển
              </h2>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                Biểu phí vận chuyển và điều kiện hỗ trợ phí giao hàng (nếu có) hiện{' '}
                <strong className="font-medium text-[var(--color-text)]">chưa áp dụng trong bản mô phỏng</strong>.
                Tại các trang Giỏ hàng và Đặt hàng mô phỏng, tổng tiền chỉ phản ánh giá hàng tham
                khảo và chưa cộng thêm bất kỳ khoản phí vận chuyển giả lập nào.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                5. Hỗ trợ khi phát sinh vấn đề giao nhận
              </h2>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                Khi đi vào vận hành chính thức, các trường hợp bao bì rách, giao sai quy cách hoặc
                chậm trễ bất thường sẽ được hướng dẫn đối chiếu mã đơn hàng và tiếp nhận qua trang{' '}
                <Link
                  to="/contact"
                  className="tnx-inline-link font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                >
                  Liên hệ
                </Link>{' '}
                cùng quy trình nêu tại{' '}
                <Link
                  to="/policies/returns"
                  className="tnx-inline-link font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                >
                  Chính sách đổi trả (dự thảo)
                </Link>
                .
              </p>
            </article>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/policies/returns" variant="outline" size="md">
              Xem Chính sách đổi trả (dự thảo)
            </ButtonLink>
            <ButtonLink to="/products" variant="primary" size="md">
              Quay lại Cửa hàng
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
