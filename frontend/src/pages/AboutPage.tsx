import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Info, MapPin } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { CoffeeImage } from '../components/ui/CoffeeImage';
import { PageBanner } from '../components/ui/PageBanner';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { getOriginRegions } from '../services/productService';

const CORE_VALUES = [
  {
    index: '01',
    title: 'Mộc mạc',
    description:
      'Tập trung vào hương vị tự nhiên của hạt cà phê rang mộc, không tẩm bơ hay hương liệu, trình bày thông tin giản dị và rõ ràng.',
  },
  {
    index: '02',
    title: 'Chậm rãi',
    description:
      'Gìn giữ nhịp thưởng thức thong thả quen thuộc của ly cà phê Việt — từ cách chờ giọt phin rơi đến cách đọc thông số từng dòng hạt.',
  },
  {
    index: '03',
    title: 'Am hiểu',
    description:
      'Diễn giải vùng trồng, mức rang, hồ sơ hương vị và cỡ xay bằng tiếng Việt dễ hiểu để cả người mới lẫn người uống lâu năm dễ chọn đúng gu.',
  },
  {
    index: '04',
    title: 'Chỉn chu',
    description:
      'Minh bạch từng quy cách đóng gói, nguồn ảnh và trạng thái hoàn thiện của dự án — không phóng đại, không dùng số liệu hay lịch sử giả lập.',
  },
];

export function AboutPage() {
  const regions = useMemo(() => getOriginRegions(), []);

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm đồng bộ phong cách Dark Cinematic Luxury */}
      <PageBanner
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Về TIỆM NGÀY XƯA' }]}
        eyebrow="“Một chút xưa, một chút thơm.”"
        title="Giữ lại nhịp chậm và hương thơm mộc của cà phê Việt Nam."
        description="TIỆM NGÀY XƯA (Tiem Ngay Xua Coffee) là dự án thương hiệu cà phê rang mộc tập trung vào hai dòng sản phẩm cốt lõi: cà phê hạt nguyên chất và cà phê rang xay theo từng kiểu pha quen thuộc."
      />

      {/* Phần mở đầu biên tập trên nền Kem cổ điển */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)] py-12 lg:py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <div
                aria-hidden="true"
                className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight)]"
              />
              <h2 className="font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
                Một dự án học tập đặt sự trung thực lên trước
              </h2>
              <p className="mt-4 max-w-[58ch] text-[15.5px] leading-[1.8] text-[var(--color-text-muted)]">
                Thay vì dựng nên câu chuyện gia truyền hay những con số khó kiểm chứng,{' '}
                <strong className="font-medium text-[var(--color-text)]">TIỆM NGÀY XƯA</strong> chọn
                cách bắt đầu gọn gàng từ việc tôn trọng đặc trưng thật của hạt cà phê Việt Nam —
                minh bạch từ vùng trồng, giống hạt, sơ chế, mức rang cho đến nguồn gốc từng bức ảnh
                minh họa.
              </p>

              <div
                role="status"
                className="mt-6 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)]"
              >
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p>
                  <strong>Ghi chú minh bạch:</strong> Đây là dự án thương hiệu và website thương
                  mại điện tử đang trong quá trình xây dựng và mô phỏng học tập — chưa phải cửa hàng
                  hay xưởng rang đang vận hành thương mại.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <figure className="m-0">
                <div className="overflow-hidden rounded-[var(--tnx-radius-xs)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-surface)]">
                  <CoffeeImage
                    src="/images/story-roast.webp"
                    alt="Hạt cà phê rang mộc đang làm nguội trên khay cùng muỗng đồng và tách gốm"
                    width={960}
                    height={720}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    className="aspect-[4/3] w-full object-cover"
                    fallbackClassName="aspect-[4/3] w-full"
                    fallbackTitle="Hạt cà phê rang mộc"
                    fallbackSubtitle="Hình ảnh biên tập đang tạm gián đoạn."
                  />
                </div>
                <figcaption className="mt-2.5 text-[12px] text-[var(--color-text-muted)]">
                  Ảnh biên tập minh họa dự án ·{' '}
                  <Link
                    to="/image-sources"
                    className="text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-bright)]"
                  >
                    Xem nguồn ảnh
                  </Link>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Ý nghĩa tên thương hiệu & Slogan — Nền Xanh Cửa Chớp đồng bộ nhịp Trang chủ */}
      <section
        data-surface="dark"
        className="border-b border-[var(--color-border-dark)] bg-[var(--color-primary)] py-14 text-[var(--color-text-on-dark)] lg:py-20"
      >
        <ScrollReveal>
          <div className="mx-auto grid max-w-[1280px] gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
            <div className="lg:col-span-4">
              <div
                aria-hidden="true"
                className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight-on-dark)]"
              />
              <h2 className="font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text-on-dark)] sm:text-[34px]">
                Ý nghĩa tên gọi &amp; lời nhắn gửi
              </h2>
            </div>

            <div className="space-y-6 lg:col-span-8">
              <div className="max-w-[66ch] space-y-4 text-[15.5px] leading-[1.82] text-[var(--color-text-on-dark-muted)]">
                <p>
                  <strong className="font-medium text-[var(--color-text-on-dark)]">
                    TIỆM NGÀY XƯA
                  </strong>{' '}
                  không tìm cách kể một quá khứ giả lập hay mượn danh truyền thống lâu đời. Tên gọi
                  này xuất phát từ cảm giác thân thuộc của khoảnh khắc ngồi bên tách cà phê sáng —
                  khi mọi thứ lắng lại đủ lâu để nghe mùi thơm tự nhiên của hạt rang.
                </p>
                <p>
                  Lời nhắn{' '}
                  <strong className="font-medium italic text-[var(--color-highlight-on-dark)]">
                    &ldquo;Một chút xưa, một chút thơm.&rdquo;
                  </strong>{' '}
                  gói gọn hai điều dự án hướng đến: <em>một chút xưa</em> trong sự điềm đạm, gọn
                  gàng và gần gũi của văn hóa cà phê phin Việt; <em>một chút thơm</em> từ hạt cà phê
                  rang mộc nguyên bản, xay đúng độ cho từng dụng cụ pha.
                </p>
              </div>

              <div className="grid gap-6 border-t border-[var(--color-border-dark)] pt-6 sm:grid-cols-2">
                <div>
                  <h3 className="font-display text-[20px] font-medium text-[var(--color-text-on-dark)]">
                    Tinh thần cà phê Việt Nam
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.72] text-[var(--color-text-on-dark-muted)]">
                    Trân trọng cả hai sắc thái quen thuộc của hạt cà phê trồng tại Việt Nam: vị đậm
                    đà, hậu ngọt thanh của Robusta cho ly phin truyền thống và hương trái cây thanh
                    sáng của Arabica vùng cao cho pha giấy lọc hay ủ lạnh.
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-[20px] font-medium text-[var(--color-text-on-dark)]">
                    Định hướng phát triển
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.72] text-[var(--color-text-on-dark-muted)]">
                    Bắt đầu tinh gọn từ cà phê hạt nguyên chất và cà phê rang xay với thông số minh
                    bạch (vùng trồng, giống hạt, sơ chế, mức rang, hồ sơ hương vị), xây dựng cấu trúc
                    dữ liệu sạch để sẵn sàng mở rộng hệ thống đặt hàng và phân tích dữ liệu ở các
                    giai đoạn sau.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4 Giá trị cốt lõi trên nền Kem */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)] py-14 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-[58ch]">
            <div
              aria-hidden="true"
              className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight)]"
            />
            <h2 className="font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
              Giá trị cốt lõi
            </h2>
            <p className="mt-3 text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
              Bốn nguyên tắc dẫn đường cho cách TIỆM NGÀY XƯA chọn lọc thông tin sản phẩm, thiết kế
              trải nghiệm và trò chuyện với người uống cà phê.
            </p>
          </div>

          <dl className="mt-10 grid gap-8 border-t border-[var(--color-border)] pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_VALUES.map((item) => (
              <div key={item.title} className="space-y-2.5">
                <p className="text-[12px] font-medium text-[var(--color-highlight)] tabular-nums">
                  {item.index}
                </p>
                <dt className="font-display text-[22px] font-medium text-[var(--color-primary)]">
                  {item.title}
                </dt>
                <dd className="text-[14px] leading-[1.72] text-[var(--color-text-muted)]">
                  {item.description}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Các vùng trồng cà phê tham chiếu trên nền Be ấm */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)] py-14 lg:py-20">
        <ScrollReveal>
          <div className="mx-auto grid max-w-[1280px] gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
            <div className="lg:col-span-4">
              <div
                aria-hidden="true"
                className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight)]"
              />
              <h2 className="font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
                Bốn vùng trồng cà phê Việt Nam
              </h2>
              <p className="mt-3 text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Danh mục mẫu của tiệm được xây dựng dựa trên đặc trưng tự nhiên của bốn vùng trồng
                tiêu biểu trải dài từ Tây Bắc, miền Trung đến Tây Nguyên.
              </p>

              <figure className="mt-6 m-0">
                <div className="overflow-hidden rounded-[var(--tnx-radius-xs)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-bg)]">
                  <CoffeeImage
                    src="/images/hero-phin.webp"
                    alt="Phin cà phê nhỏ giọt chậm trên bàn gỗ trong ánh nắng sớm"
                    width={1080}
                    height={810}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover"
                    fallbackClassName="aspect-[4/3] w-full"
                    fallbackTitle="Phin cà phê Việt Nam"
                  />
                </div>
              </figure>
            </div>

            <div className="lg:col-span-8">
              <ol className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                {regions.map((region) => (
                  <li key={region.id} className="py-6">
                    <div className="grid gap-5 sm:grid-cols-12 sm:items-start sm:gap-7">
                      <div className="sm:col-span-4">
                        <div className="overflow-hidden rounded-[var(--tnx-radius-xs)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-bg)]">
                          <CoffeeImage
                            src={region.imageUrl}
                            alt={region.imageAlt}
                            width={region.imageWidth}
                            height={region.imageHeight}
                            loading="lazy"
                            decoding="async"
                            compactFallback
                            className="aspect-[16/10] w-full object-cover"
                            fallbackClassName="aspect-[16/10] w-full"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-8">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-[21px] font-medium text-[var(--color-text)]">
                            {region.regionName}
                          </h3>
                          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-primary)]">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            <span>{region.province}</span>
                          </p>
                        </div>

                        <p className="mt-1.5 text-[13px] font-medium text-[var(--color-highlight)]">
                          {region.signatureBeans}
                        </p>
                        <p className="mt-2 text-[14px] leading-[1.7] text-[var(--color-text-muted)]">
                          {region.storyNote}
                        </p>
                        <div className="mt-3">
                          <Link
                            to={`/products?origin=${region.id}`}
                            className="tnx-inline-link group inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)] lg:min-h-0"
                          >
                            <span>Xem cà phê vùng {region.regionName}</span>
                            <ChevronRight
                              className="h-3.5 w-3.5 motion-safe:transition-transform motion-safe:duration-[var(--tnx-duration-hover)] motion-safe:group-hover:translate-x-0.5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Lối dẫn sang Cửa hàng & Chọn gu */}
      <section className="bg-[var(--color-bg)] py-14 lg:py-20">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-[58ch]">
            <h2 className="font-display text-[26px] leading-[1.25] font-medium text-[var(--color-text)] sm:text-[32px]">
              Khám phá danh mục hạt rang &amp; cà phê xay mộc
            </h2>
            <p className="mt-2.5 text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
              Lọc theo dạng nguyên hạt, kiểu pha quen thuộc, mức rang hoặc vùng trồng để tìm dòng cà
              phê hợp vị của bạn.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <ButtonLink to="/products" variant="primary" size="lg">
              <span>Đến trang Cửa hàng</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </ButtonLink>
            <ButtonLink to="/#chon-gu" variant="outline" size="lg">
              Tìm gu cà phê
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
