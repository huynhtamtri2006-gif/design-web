import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Clock,
  Info,
  Lock,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Button, ButtonLink } from '../components/ui/Button';

/**
 * Trang Liên hệ (/contact).
 * - Không bịa số điện thoại, email, địa chỉ, giờ mở cửa hay bản đồ Google Maps.
 * - Biểu mẫu ở trạng thái xem trước (khóa gửi) cho đến khi có Backend xử lý thực tế.
 * - Không nhận hay lưu thông tin cá nhân, không tạo thông báo gửi liên hệ thành công giả.
 */
export function ContactPage() {
  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Phần đầu trang biên tập */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)] py-10 lg:py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Liên hệ' }]} />

          <div className="mt-5 max-w-[64ch]">
            <h1 className="font-display text-[30px] leading-[1.18] font-semibold text-[var(--color-text)] sm:text-[40px]">
              Liên hệ TIỆM NGÀY XƯA
            </h1>
            <p className="mt-3 text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
              Trang thông tin liên hệ và hướng dẫn hỗ trợ khách hàng thuộc bản giới thiệu giao diện.
              Các kênh liên lạc chính thức và tính năng gửi tin nhắn sẽ được kích hoạt khi dự án kết
              nối máy chủ Backend.
            </p>
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-14">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-8">
          {/* Cột trái (5/12): Thông tin liên hệ trung thực + Hướng dẫn hỗ trợ + Liên kết chính sách */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
              <h2 className="font-display text-[21px] font-medium text-[var(--color-text)]">
                Thông tin liên hệ dự kiến
              </h2>
              <p className="mt-2 text-[13.5px] leading-[1.65] text-[var(--color-text-muted)]">
                Dự án hiện ở giai đoạn mô phỏng giao diện nên chưa công bố thông tin kinh doanh
                chính thức.
              </p>

              <dl className="mt-5 divide-y divide-[var(--color-border)] border-t border-[var(--color-border)] text-[14px]">
                <div className="flex items-start gap-3 py-3.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                      Địa chỉ cửa hàng / xưởng rang
                    </dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Chưa công bố — sẽ cập nhật khi có địa điểm vận hành thực tế.
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3.5">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                      Số điện thoại hỗ trợ
                    </dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Chưa công bố trong bản mô phỏng.
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3.5">
                  <Mail
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                      Hộp thư điện tử
                    </dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Đang chờ thiết lập khi tích hợp hệ thống Backend.
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--color-text-muted)]">
                      Khung giờ tiếp nhận
                    </dt>
                    <dd className="mt-0.5 text-[var(--color-text)]">
                      Sẽ công bố chính thức khi mở vận hành.
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Hướng dẫn hỗ trợ & liên kết chính sách */}
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6">
              <h2 className="font-display text-[20px] font-medium text-[var(--color-text)]">
                Hướng dẫn &amp; Chính sách liên quan
              </h2>
              <p className="mt-2 text-[13.5px] leading-[1.65] text-[var(--color-text-muted)]">
                Trong thời gian bản mô phỏng chưa có kênh tiếp nhận trực tuyến, bạn có thể tham khảo
                trực tiếp các mục hỗ trợ sẵn có trên website:
              </p>

              <ul className="mt-4 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] text-[14px]">
                <li>
                  <Link
                    to="/policies/shipping"
                    className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 font-medium text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:text-[var(--color-primary-bright)]"
                  >
                    <span>Chính sách giao hàng (dự thảo)</span>
                    <ChevronRight
                      className="h-4 w-4 text-[var(--color-primary)] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/policies/returns"
                    className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 font-medium text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:text-[var(--color-primary-bright)]"
                  >
                    <span>Chính sách đổi trả (dự thảo)</span>
                    <ChevronRight
                      className="h-4 w-4 text-[var(--color-primary)] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/account"
                    className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 font-medium text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:text-[var(--color-primary-bright)]"
                  >
                    <span>Tra cứu lịch sử đơn hàng mô phỏng</span>
                    <ChevronRight
                      className="h-4 w-4 text-[var(--color-primary)] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/image-sources"
                    className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 font-medium text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:text-[var(--color-primary-bright)]"
                  >
                    <span>Nguồn ảnh &amp; ghi công bản quyền</span>
                    <ChevronRight
                      className="h-4 w-4 text-[var(--color-primary)] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Cột phải (7/12): Giao diện biểu mẫu liên hệ ở trạng thái xem trước an toàn */}
          <div className="lg:col-span-7">
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] bg-[var(--color-primary-soft)] px-3 py-1 text-[12px] font-medium text-[var(--color-primary)]">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Biểu mẫu xem trước · Chờ kết nối Backend</span>
              </div>

              <h2 className="mt-4 font-display text-[24px] font-medium text-[var(--color-text)] sm:text-[28px]">
                Gửi lời nhắn cho tiệm
              </h2>

              <div
                role="status"
                className="mt-4 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
              >
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p>
                  Chức năng tiếp nhận biểu mẫu liên hệ sẽ được xử lý qua Backend FastAPI ở giai đoạn
                  sau. Biểu mẫu bên dưới đang để ở chế độ <strong>xem trước và khóa gửi</strong> để
                  không thu thập hay lưu dữ liệu cá nhân của bạn trên trình duyệt, cũng không hiển
                  thị thông báo gửi thành công giả.
                </p>
              </div>

              <form
                onSubmit={(event) => event.preventDefault()}
                aria-describedby="contact-preview-note"
                className="mt-6 space-y-5 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 sm:p-6"
              >
                <p id="contact-preview-note" className="sr-only">
                  Biểu mẫu liên hệ đang ở trạng thái xem trước và tạm khóa gửi cho đến khi kết nối
                  máy chủ Backend.
                </p>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-fullName"
                      className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                    >
                      Họ và tên
                    </label>
                    <input
                      id="contact-fullName"
                      type="text"
                      disabled
                      placeholder="Tạm khóa cho đến khi có Backend"
                      className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      disabled
                      placeholder="email@example.com"
                      className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                  >
                    Chủ đề
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    disabled
                    placeholder="VD: Tư vấn chọn độ xay, hỏi về dòng hạt..."
                    className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block text-[14px] font-medium text-[var(--color-text)]"
                  >
                    Nội dung liên hệ
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    disabled
                    placeholder="Biểu mẫu sẽ mở nhập liệu khi tích hợp API tiếp nhận liên hệ..."
                    className="w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button type="submit" variant="primary" size="md" disabled>
                    Gửi lời nhắn (Chờ kết nối Backend)
                  </Button>
                  <ButtonLink to="/products" variant="outline" size="md">
                    Xem cửa hàng cà phê
                  </ButtonLink>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
