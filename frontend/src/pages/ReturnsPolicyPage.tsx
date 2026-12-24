import { Link } from 'react-router-dom';
import { FileText, Info } from 'lucide-react';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { ButtonLink } from '../components/ui/Button';

/**
 * Trang Chính sách đổi trả (/policies/returns) — Bản dự thảo phục vụ dự án mô phỏng.
 * Không tự tạo cam kết hoàn tiền, đổi trả 7 ngày hay thời hạn xử lý chưa được xác nhận.
 */
export function ReturnsPolicyPage() {
  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)] py-10 lg:py-14">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Chính sách đổi trả' },
            ]}
          />

          <div className="mt-5 inline-flex items-center gap-2 rounded-[var(--badge-radius)] bg-[var(--color-warning-soft)] px-3 py-1 text-[12px] font-medium text-[var(--color-warning)]">
            <FileText className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Chính sách dự thảo · Phục vụ dự án mô phỏng</span>
          </div>

          <h1 className="mt-4 font-display text-[30px] leading-[1.18] font-semibold text-[var(--color-text)] sm:text-[40px]">
            Chính sách đổi trả
          </h1>
          <p className="mt-3 max-w-[65ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
            Nội dung bên dưới là khung dự thảo phục vụ hoàn thiện cấu trúc website thương mại điện
            tử TIỆM NGÀY XƯA, chưa phải cam kết đổi trả hay hoàn tiền thương mại chính thức.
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
              <strong>Lưu ý bản dự thảo:</strong> Do dự án chưa vận hành bán hàng thực tế, thời hạn
              tiếp nhận đổi trả, quy định hoàn tiền và thời gian xử lý cụ thể hiện{' '}
              <strong>đang chờ xác nhận</strong> và không được tự ấn định trong tài liệu này.
            </p>
          </div>

          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                1. Điều kiện đổi trả (khung dự kiến)
              </h2>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                Vì cà phê rang xay là sản phẩm thực phẩm nhạy cảm với không khí và độ ẩm, điều kiện
                tiếp nhận dự kiến xoay quanh tình trạng bao bì còn nguyên thông tin đối chiếu và kèm
                mã đơn hàng tương ứng. Các mốc thời hạn cụ thể và phạm vi áp dụng chính thức hiện{' '}
                <strong className="font-medium text-[var(--color-text)]">đang chờ hoàn thiện</strong>.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                2. Trường hợp dự kiến cần hỗ trợ kiểm tra
              </h2>
              <ul className="mt-3 max-w-[68ch] list-disc space-y-2 pl-5 text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                <li>Giao nhầm dòng cà phê, nhầm khối lượng gói (250g / 500g / 1kg) so với đơn đặt.</li>
                <li>Giao sai dạng nguyên hạt hoặc sai cỡ xay đã chọn trong đơn hàng.</li>
                <li>Bao bì bị rách, hở niêm phong hoặc hư hại rõ rệt trong quá trình vận chuyển.</li>
              </ul>
              <p className="mt-3 text-[13.5px] text-[var(--color-text-muted)]">
                Phương án xử lý chi tiết cho từng tình huống (đổi sản phẩm hoặc phương thức hỗ trợ
                khác) hiện <strong className="font-medium text-[var(--color-text)]">chưa ban hành cam kết chính thức</strong>.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                3. Quy trình tiếp nhận yêu cầu dự kiến
              </h2>
              <ol className="mt-3 max-w-[68ch] list-decimal space-y-2 pl-5 text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                <li>Chuẩn bị mã đơn hàng (có thể xem lại trong mục Tài khoản) và mô tả vấn đề gặp phải.</li>
                <li>Gửi thông tin kèm hình ảnh tình trạng gói hàng qua kênh tiếp nhận chính thức khi hệ thống hoạt động.</li>
                <li>Chờ xác nhận đối chiếu thông tin đơn hàng và hướng dẫn bước tiếp theo.</li>
              </ol>
              <p className="mt-3 text-[13.5px] text-[var(--color-text-muted)]">
                Thời hạn phản hồi và thời gian hoàn tất xử lý{' '}
                <strong className="font-medium text-[var(--color-text)]">đang chờ xác nhận</strong>{' '}
                khi triển khai vận hành thực tế.
              </p>
            </article>

            <article className="py-7">
              <h2 className="font-display text-[22px] font-medium text-[var(--color-text)]">
                4. Phương thức liên hệ
              </h2>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
                Thông tin kênh tiếp nhận yêu cầu sẽ được cập nhật đầy đủ tại trang{' '}
                <Link
                  to="/contact"
                  className="tnx-inline-link font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                >
                  Liên hệ
                </Link>{' '}
                khi kết nối máy chủ Backend. Bạn cũng có thể xem lại khung dự thảo giao nhận tại{' '}
                <Link
                  to="/policies/shipping"
                  className="tnx-inline-link font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                >
                  Chính sách giao hàng
                </Link>{' '}
                hoặc kiểm tra các bản ghi đơn hàng mô phỏng tại{' '}
                <Link
                  to="/account"
                  className="tnx-inline-link font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                >
                  Tài khoản
                </Link>
                .
              </p>
            </article>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/contact" variant="outline" size="md">
              Đến trang Liên hệ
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
