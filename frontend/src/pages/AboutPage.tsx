import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, MapPin } from 'lucide-react';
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
      'Giữ trọn mùi hương và vị thật của hạt cà phê rang mộc — không tẩm bơ, không hương liệu nhân tạo, không tô vẽ cầu kỳ.',
  },
  {
    index: '02',
    title: 'Chậm rãi',
    description:
      'Trân trọng khoảng lặng quen thuộc bên ly cà phê phin sáng, nơi mọi vội vàng tạm lắng xuống theo từng giọt cà phê rơi chậm.',
  },
  {
    index: '03',
    title: 'Am hiểu',
    description:
      'Diễn giải vùng trồng, mức rang, hồ sơ hương vị và độ xay bằng tiếng Việt gần gũi để ai cũng dễ dàng chọn được gói hạt hợp gu.',
  },
  {
    index: '04',
    title: 'Chỉn chu',
    description:
      'Chăm chút từ cách chọn hạt, phân tách quy cách đóng gói đến từng lời giới thiệu trung thực, rõ ràng và đáng tin cậy.',
  },
];

export function AboutPage() {
  const regions = useMemo(() => getOriginRegions(), []);

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm — Chủ đề "Hương thơm của những ngày xưa" */}
      <PageBanner
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Về TIỆM NGÀY XƯA' }]}
        eyebrow="Hương thơm của những ngày xưa"
        title="Có những hương thơm đưa ta trở về."
        description="Về với buổi sáng yên ả bên hiên nhà, tiếng nước sôi rót khẽ qua chiếc phin quen và khoảng lặng dịu êm giữa nhịp sống vội vàng hôm nay."
      />

      {/* Chương 1 — Mở đầu: Từ những điều giản dị (Nền Kem Cổ Điển) */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)] py-12 lg:py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <div
                aria-hidden="true"
                className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight)]"
              />
              <h2 className="font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
                Từ những điều giản dị
              </h2>

              <div className="mt-5 max-w-[58ch] space-y-4 text-[15.5px] leading-[1.82] text-[var(--color-text-muted)]">
                <p>
                  Có những buổi sáng chẳng cần điều gì lớn lao. Chỉ là ánh nắng sớm vừa chạm khung
                  cửa, chiếc phin nhôm đặt ngay ngắn trên miệng ly thủy tinh, và làn hơi ấm mang
                  theo mùi cà phê rang mộc khe khẽ lan ra khắp góc bàn quen.
                </p>
                <p>
                  Giữa một ngày đầy những tin nhắn và lịch hẹn nối tiếp nhau, vài phút ngồi chờ từng
                  giọt cà phê rơi chậm lại trở thành điều đáng quý nhất. Không gấp gáp, không ồn ào
                  — chỉ đủ chậm để hít sâu một hơi thơm quen thuộc và lắng nghe chính mình trước khi
                  bắt đầu ngày mới.
                </p>
                <p>
                  <strong className="font-medium text-[var(--color-text)]">TIỆM NGÀY XƯA</strong> ra
                  đời từ chính cảm giác bình dị ấy: giữ lại sự thong thả, ấm áp và chân thật trong
                  từng gói cà phê rang xay Việt Nam.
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
                  Ảnh biên tập minh họa ·{' '}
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

      {/* Chương 2 — Diễn biến & Kết thúc: Hương thơm của những ngày xưa (Nền Xanh Cửa Chớp) */}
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
                Hương thơm của những ngày xưa
              </h2>
              <p className="mt-4 font-display text-[17px] italic text-[var(--color-highlight-on-dark)]">
                &ldquo;Một chút xưa, một chút thơm.&rdquo;
              </p>
            </div>

            <div className="space-y-6 lg:col-span-8">
              <div className="max-w-[66ch] space-y-4 text-[15.5px] leading-[1.84] text-[var(--color-text-on-dark-muted)]">
                <p>
                  Với <strong className="font-medium text-[var(--color-text-on-dark)]">TIỆM NGÀY XƯA</strong>,
                  hoài cổ không có nghĩa là kể một quá khứ xa xôi hay khoác lên mình vẻ cũ kỹ cầu
                  kỳ. Ký ức đẹp nhất của cà phê Việt nằm ngay trong những điều thân thuộc: góc hiên
                  mát rượi sáng sớm, tiếng muỗng chạm nhẹ thành ly và mùi hạt rang thơm mộc chẳng
                  lẫn vào đâu được.
                </p>
                <p>
                  Bởi vậy, tiệm chọn đi con đường gọn gàng và trung thực với hạt cà phê: chỉ tập
                  trung vào cà phê hạt nguyên chất và cà phê rang xay mộc từ những vùng trồng tiêu
                  biểu của Việt Nam — không tẩm bơ, không hương liệu, rang vừa tầm để mỗi giống hạt
                  tự kể câu chuyện của vùng đất nơi nó lớn lên.
                </p>
                <p>
                  <strong className="font-medium italic text-[var(--color-highlight-on-dark)]">
                    &ldquo;Một chút xưa, một chút thơm.&rdquo;
                  </strong>{' '}
                  — <em>một chút xưa</em> trong nhịp thưởng thức khoan thai, ân cần của văn hóa cà
                  phê phin Việt; <em>một chút thơm</em> từ hạt cà phê rang mộc nguyên bản, xay đúng
                  cỡ cho từng cách pha, để mỗi tách cà phê bạn tự tay pha mỗi sáng đều trở thành một
                  khoảng lặng dịu êm giữa ngày dài.
                </p>
              </div>

              <div className="grid gap-6 border-t border-[var(--color-border-dark)] pt-6 sm:grid-cols-2">
                <div>
                  <h3 className="font-display text-[20px] font-medium text-[var(--color-text-on-dark)]">
                    Tinh thần cà phê Việt Nam
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.74] text-[var(--color-text-on-dark-muted)]">
                    Trân trọng trọn vẹn hai sắc thái quen thuộc của hạt cà phê Việt: vị đậm sâu,
                    đắng dịu và hậu ngọt thanh của Robusta cho ly phin truyền thống, cùng hương trái
                    cây thanh sáng của Arabica vùng cao cho pha giấy lọc hay ủ lạnh.
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-[20px] font-medium text-[var(--color-text-on-dark)]">
                    Giữ trọn vị mộc nguyên bản
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.74] text-[var(--color-text-on-dark-muted)]">
                    Ghi rõ vùng trồng, giống hạt, phương pháp sơ chế, mức rang và hồ sơ hương vị
                    bằng tiếng Việt dễ hiểu — giúp cả người mới lẫn người uống lâu năm dễ dàng tìm
                    được tách cà phê đúng gu của mình.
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
              Bốn điều giản dị mà TIỆM NGÀY XƯA luôn giữ trong cách chọn hạt, rang xay và trò chuyện
              cùng người yêu cà phê.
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

      {/* Bốn vùng trồng cà phê Việt Nam trên nền Be ấm */}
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
                Mỗi vùng đất từ Tây Bắc, miền Trung đến Tây Nguyên đều gửi gắm khí hậu, độ cao và
                nét hương rất riêng vào từng hạt cà phê.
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

      {/* Lối dẫn sang Cửa hàng & Ghi chú dự án nhỏ, tinh tế ở cuối trang */}
      <section className="bg-[var(--color-bg)] py-14 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-[58ch]">
              <h2 className="font-display text-[26px] leading-[1.25] font-medium text-[var(--color-text)] sm:text-[32px]">
                Mời bạn chọn một gói hạt hợp gu
              </h2>
              <p className="mt-2.5 text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Khám phá các dòng cà phê nguyên hạt và rang xay mộc theo từng kiểu pha quen thuộc —
                từ chiếc phin sáng sớm đến bình pha giấy lọc hay ủ lạnh dịu mát.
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

          {/* Ghi chú dự án học tập gọn nhẹ, đặt kín đáo ở cuối trang */}
          <p className="mt-12 border-t border-[var(--color-border)] pt-6 text-[12.5px] leading-[1.65] text-[var(--color-text-muted)]">
            Ghi chú: TIỆM NGÀY XƯA hiện là dự án học tập xây dựng thương hiệu và website thương mại
            điện tử với dữ liệu sản phẩm mô phỏng, chưa phải cửa hàng hay xưởng rang vận hành thương
            mại.
          </p>
        </div>
      </section>
    </div>
  );
}
