import { ExternalLink } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';

interface ImageAttributionItem {
  id: string;
  usage: string;
  fileName: string;
  sourceLabel: string;
  sourceUrl?: string;
  author: string;
  licenseLabel: string;
  licenseUrl?: string;
  derivativeLicenseNote?: string;
  modifications: string;
  scopeNote: string;
}

const PRODUCT_IMAGE_ATTRIBUTIONS: ImageAttributionItem[] = [
  {
    id: 'robusta-bmt',
    usage: 'Robusta Buôn Ma Thuột',
    fileName: 'beans-robusta-bmt.webp',
    sourceLabel: 'Wikimedia Commons — File:Hạt Robusta.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:H%E1%BA%A1t_Robusta.jpg',
    author: 'Duyngaodu',
    licenseLabel: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh beans-robusta-bmt.webp sau cắt khung và tối ưu WebP được chia sẻ theo đúng giấy phép CC BY-SA 4.0.',
    modifications:
      'Cắt gọn phần viền gỗ sáng về khung trung tâm 4:5 (800×1000px), giảm nhẹ độ sáng (-6%) và bão hòa (-12%) để đồng bộ tông màu tự nhiên, chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt Robusta rang vừa đậm dùng minh họa giống hạt; không phải ảnh lô hàng thương mại thực tế.',
  },
  {
    id: 'arabica-caudat',
    usage: 'Arabica Cầu Đất',
    fileName: 'beans-arabica-caudat.webp',
    sourceLabel: 'Wikimedia Commons — File:Medium roasted Arabica coffee beans.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Medium_roasted_Arabica_coffee_beans.jpg',
    author: 'Ragesoss',
    licenseLabel: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh beans-arabica-caudat.webp sau cắt khung và tối ưu WebP được chia sẻ theo đúng giấy phép CC BY-SA 3.0.',
    modifications:
      'Cắt khung 4:5 (800×1000px), dịu nhẹ độ sáng (-4%) và bão hòa (-14%) để giữ màu rang vừa tự nhiên, chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt Arabica rang vừa dùng minh họa giống hạt; không xác minh vùng trồng Cầu Đất và không phải ảnh sản phẩm thương mại thực tế.',
  },
  {
    id: 'blend-ngayxua',
    usage: 'Phối Trộn Ngày Xưa (70/30)',
    fileName: 'beans-blend-ngayxua.webp',
    sourceLabel: 'Wikimedia Commons — File:Roasted coffee beans.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Roasted_coffee_beans.jpg',
    author: 'MarkSweep',
    licenseLabel: 'Public domain (Phạm vi công cộng)',
    modifications:
      'Cắt khung 4:5 (800×1000px), cân chỉnh nhẹ sáng (-2%) và bão hòa (-5%), chuyển WebP.',
    scopeNote:
      'Nguồn gốc chỉ ghi nhận là hạt cà phê rang nói chung (không xác nhận tỷ lệ Robusta/Arabica), dùng làm ảnh minh họa tạm thời cho dữ liệu mẫu.',
  },
  {
    id: 'arabica-khesanh',
    usage: 'Arabica Khe Sanh sơ chế mật',
    fileName: 'beans-arabica-khesanh.webp',
    sourceLabel: 'Wikimedia Commons — File:Australian arabica roasted.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Australian_arabica_roasted.jpg',
    author: 'ZELSC',
    licenseLabel: 'CC0 1.0 (Phạm vi công cộng)',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    modifications:
      'Cắt gọn nhẹ phần mép bát trắng về khung trung tâm 4:5 (800×1000px), nâng sáng (+7%) và bão hòa (+8%) giữ sắc rang tự nhiên, chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt Arabica đã rang dùng minh họa giống Arabica; không xác minh vùng Khe Sanh hay phương pháp sơ chế mật.',
  },
  {
    id: 'arabica-sonla-light',
    usage: 'Arabica Sơn La rang sáng',
    fileName: 'beans-arabica-sonla-light.webp',
    sourceLabel: 'Wikimedia Commons — File:Roasted arabica coffee beans Minca.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Roasted_arabica_coffee_beans_Minca.jpg',
    author: 'Roger Burger',
    licenseLabel: 'CC0 1.0 (Phạm vi công cộng)',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    modifications:
      'Cắt khung trung tâm 4:5 (800×1000px), cân nhẹ sáng (+5%), bão hòa (+12%) và tương phản (+2%) để giữ sắc rang sáng tự nhiên, chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt Arabica đã rang (nguồn Wikimedia Commons, CC0 1.0) dùng minh họa giống Arabica rang sáng; không xác minh vùng trồng Sơn La.',
  },
  {
    id: 'robusta-daklak-dark',
    usage: 'Robusta Đắk Lắk rang đậm',
    fileName: 'beans-robusta-daklak-dark.webp',
    sourceLabel: 'Wikimedia Commons — File:Dark Roast Coffee (2016).JPG',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dark_Roast_Coffee_(2016).JPG',
    author: 'Alvintrusty',
    licenseLabel: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh beans-robusta-daklak-dark.webp sau cắt khung và tối ưu WebP được chia sẻ theo đúng giấy phép CC BY-SA 4.0.',
    modifications:
      'Cắt khung trung tâm 4:5 (800×1000px), dịu nhẹ độ sáng (-2%), bão hòa (-6%) và tương phản (-4%), chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt cà phê nguyên hạt rang đậm dùng minh họa mức rang đậm; nguồn gốc không nêu giống hạt hay vùng trồng Đắk Lắk.',
  },
  {
    id: 'arabica-khesanh-medium',
    usage: 'Arabica Khe Sanh rang vừa',
    fileName: 'beans-arabica-khesanh-medium.webp',
    sourceLabel: 'Wikimedia Commons — File:Coffea arabica 005.JPG',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Coffea_arabica_005.JPG',
    author: 'H. Zell',
    licenseLabel: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh beans-arabica-khesanh-medium.webp sau cắt khung và tối ưu WebP được chia sẻ theo đúng giấy phép CC BY-SA 3.0.',
    modifications:
      'Cắt khung trung tâm 4:5 (800×1000px), dịu nhẹ độ sáng (-6%), bão hòa (-10%) và tương phản (-2%), chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt Coffea arabica đã rang dùng minh họa giống Arabica rang vừa; không xác minh vùng trồng Khe Sanh.',
  },
  {
    id: 'blend-5050',
    usage: 'Robusta & Arabica Blend (50/50)',
    fileName: 'beans-blend-5050.webp',
    sourceLabel: 'Wikimedia Commons — File:Dark roasted espresso blend coffee beans 2.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Dark_roasted_espresso_blend_coffee_beans_2.jpg',
    author: 'Ragesoss',
    licenseLabel: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh beans-blend-5050.webp sau cắt khung và tối ưu WebP được chia sẻ theo đúng giấy phép CC BY-SA 3.0.',
    modifications:
      'Cắt khung trung tâm 4:5 (800×1000px), nâng nhẹ độ sáng (+6%), dịu bão hòa (-6%) và tương phản (-2%), chuyển WebP.',
    scopeNote:
      'Ảnh chụp thật hạt cà phê phối trộn pha máy (espresso blend) dùng minh họa dòng phối trộn mẫu; không xác nhận tỷ lệ 50/50 Robusta–Arabica hay vùng trồng Đắk Lắk & Sơn La.',
  },
];

const REGION_LANDSCAPE_ATTRIBUTIONS: ImageAttributionItem[] = [
  {
    id: 'region-caudat',
    usage: 'Cảnh quan địa phương — Cầu Đất (Đà Lạt, Lâm Đồng)',
    fileName: 'region-caudat.webp',
    sourceLabel: 'Wikimedia Commons — File:Doi che Cau Dat.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Doi_che_Cau_Dat.jpg',
    author: 'Hmoong',
    licenseLabel: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0',
    modifications:
      'Cắt khung 16:10 (960×600px) lấy trọng tâm đồi xanh và hàng cây, giảm nhẹ bão hòa (-6%) và độ sáng (-3%), chuyển WebP.',
    scopeNote:
      'Ảnh cảnh quan địa phương tại Cầu Đất (đồi chè và cao nguyên Đà Lạt) dùng giới thiệu khí hậu/địa hình vùng — không phải ảnh vườn cà phê riêng của thương hiệu.',
  },
  {
    id: 'region-bmt',
    usage: 'Cảnh quan địa phương — Buôn Ma Thuột (Đắk Lắk)',
    fileName: 'region-bmt.webp',
    sourceLabel: 'Wikimedia Commons — File:Trên cao nguyên Đắk Lắk.JPG',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Tr%C3%AAn_cao_nguy%C3%AAn_%C4%90%E1%BA%AFk_L%E1%BA%AFk.JPG',
    author: 'vi:User:ASM~viwiki',
    licenseLabel: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh region-bmt.webp sau cắt khung và chuyển WebP được chia sẻ theo đúng giấy phép CC BY-SA 3.0.',
    modifications:
      'Cắt khung 16:10 (960×600px) lấy toàn cảnh đồi xanh cao nguyên, giảm nhẹ bão hòa (-4%), chuyển WebP.',
    scopeNote:
      'Ảnh cảnh quan địa phương cao nguyên Đắk Lắk dùng minh họa vùng địa lý — không khẳng định đây là nông trại cung ứng thương mại.',
  },
  {
    id: 'region-sonla',
    usage: 'Cảnh quan địa phương — Sơn La (Tây Bắc)',
    fileName: 'region-sonla.webp',
    sourceLabel: 'Wikimedia Commons — File:Sơn La Province.JPG',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:S%C6%A1n_La_Province.JPG',
    author: '[Tycho]',
    licenseLabel: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh region-sonla.webp sau cắt khung và chuyển WebP được chia sẻ theo đúng giấy phép CC BY-SA 3.0.',
    modifications:
      'Cắt khung 16:10 (960×600px) lấy trọng tâm núi đồi và thung lũng, cân nhẹ độ sáng (-2%), chuyển WebP.',
    scopeNote:
      'Ảnh cảnh quan địa phương tỉnh Sơn La dùng giới thiệu đặc trưng địa hình Tây Bắc — không phải ảnh vườn cà phê thương mại.',
  },
  {
    id: 'region-khesanh',
    usage: 'Cảnh quan địa phương — Khe Sanh (Hướng Hóa, Quảng Trị)',
    fileName: 'region-khesanh.webp',
    sourceLabel: 'Wikimedia Commons — File:Country side on the way to Khe Sanh (15872836353).jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Country_side_on_the_way_to_Khe_Sanh_(15872836353).jpg',
    author: 'Clay Gilliland',
    licenseLabel: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    derivativeLicenseNote:
      'Bản ảnh phái sinh region-khesanh.webp sau cắt khung và chuyển WebP được chia sẻ theo đúng giấy phép CC BY-SA 2.0.',
    modifications:
      'Cắt bỏ thân tre mờ ở mép trái về khung 16:10 (960×600px), dịu nhẹ bão hòa (-8%) và độ sáng (-3%), chuyển WebP.',
    scopeNote:
      'Ảnh cảnh quan vùng quê trên đường vào Khe Sanh (Hướng Hóa, Quảng Trị) dùng minh họa địa hình miền Trung — không phải ảnh vườn cà phê thương mại.',
  },
];

const EDITORIAL_DEMO_ATTRIBUTIONS: ImageAttributionItem[] = [
  {
    id: 'hero-phin',
    usage: 'Ảnh mở đầu (Hero Section)',
    fileName: 'hero-phin.webp',
    sourceLabel: 'Ảnh biên tập demo tạo bằng AI (nội bộ dự án, Giai đoạn 2.1)',
    author: 'Nội bộ dự án TIỆM NGÀY XƯA',
    licenseLabel: 'Sử dụng nội bộ cho bản giới thiệu giao diện',
    modifications: 'Thay đổi kích thước về 1080×810px (4:3) và chuyển định dạng WebP.',
    scopeNote:
      'Ảnh biên tập demo tạo bằng AI — cần thay bằng ảnh chụp phin cà phê thật nếu mở bán thương mại.',
  },
  {
    id: 'story-roast',
    usage: 'Ảnh Câu chuyện TIỆM NGÀY XƯA',
    fileName: 'story-roast.webp',
    sourceLabel: 'Ảnh biên tập demo tạo bằng AI (nội bộ dự án, Giai đoạn 2.1)',
    author: 'Nội bộ dự án TIỆM NGÀY XƯA',
    licenseLabel: 'Sử dụng nội bộ cho bản giới thiệu giao diện',
    modifications: 'Thay đổi kích thước về 960×720px (4:3) và chuyển định dạng WebP.',
    scopeNote:
      'Ảnh biên tập demo tạo bằng AI — cần thay bằng ảnh chụp xưởng rang thật nếu mở bán thương mại.',
  },
];

function AttributionList({ items }: { items: ImageAttributionItem[] }) {
  return (
    <ol className="mt-6 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
      {items.map((item) => (
        <li key={item.id} className="py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-[20px] font-medium text-[var(--color-text)]">
              {item.usage}
            </h3>
            <span className="rounded-[var(--badge-radius)] bg-[var(--color-surface)] px-2.5 py-0.5 text-[12px] text-[var(--color-text-muted)]">
              {item.fileName}
            </span>
          </div>

          <dl className="mt-3.5 grid gap-2 text-[14px] sm:grid-cols-[150px_1fr]">
            <dt className="font-medium text-[var(--color-text)]">Nguồn gốc</dt>
            <dd className="text-[var(--color-text-muted)]">
              {item.sourceUrl ? (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-bright)]"
                >
                  <span>{item.sourceLabel}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </a>
              ) : (
                item.sourceLabel
              )}
            </dd>

            <dt className="font-medium text-[var(--color-text)]">Tác giả</dt>
            <dd className="text-[var(--color-text-muted)]">{item.author}</dd>

            <dt className="font-medium text-[var(--color-text)]">Giấy phép</dt>
            <dd className="text-[var(--color-text-muted)]">
              {item.licenseUrl ? (
                <a
                  href={item.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-bright)]"
                >
                  <span>{item.licenseLabel}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </a>
              ) : (
                item.licenseLabel
              )}
              {item.derivativeLicenseNote && (
                <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                  {item.derivativeLicenseNote}
                </p>
              )}
            </dd>

            <dt className="font-medium text-[var(--color-text)]">Chỉnh sửa</dt>
            <dd className="text-[var(--color-text-muted)]">{item.modifications}</dd>

            <dt className="font-medium text-[var(--color-text)]">Phạm vi minh họa</dt>
            <dd className="text-[var(--color-text-muted)]">{item.scopeNote}</dd>
          </dl>
        </li>
      ))}
    </ol>
  );
}

export function ImageSourcesPage() {
  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      <PageBanner
        maxWidth="reading"
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Nguồn ảnh & bản quyền' }]}
        title="Nguồn ảnh & ghi công bản quyền"
        description="Ghi nhận đầy đủ tác giả, nguồn gốc, giấy phép sử dụng, điều khoản chia sẻ bản phái sinh (CC BY / CC BY-SA) và các chỉnh sửa kỹ thuật cho toàn bộ hình ảnh trên giao diện TIỆM NGÀY XƯA."
      />

      <section className="py-10 lg:py-16">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
          <p className="max-w-[68ch] text-[15px] leading-[1.75] text-[var(--color-text-muted)]">
            Ảnh hạt cà phê và ảnh cảnh quan địa phương đều được dùng với mục đích minh họa cho dự án
            học tập — không đại diện cho lô hàng hay nông trại thương mại thực tế.
          </p>

          <section className="mt-10" aria-labelledby="heading-product-images">
            <h2
              id="heading-product-images"
              className="font-display text-[23px] font-medium text-[var(--color-text)]"
            >
              1. Ảnh chụp hạt cà phê thật (minh họa sản phẩm mẫu)
            </h2>
            <AttributionList items={PRODUCT_IMAGE_ATTRIBUTIONS} />
          </section>

          <section className="mt-12" aria-labelledby="heading-region-images">
            <h2
              id="heading-region-images"
              className="font-display text-[23px] font-medium text-[var(--color-text)]"
            >
              2. Ảnh cảnh quan địa phương 4 vùng trồng
            </h2>
            <AttributionList items={REGION_LANDSCAPE_ATTRIBUTIONS} />
          </section>

          <section className="mt-12" aria-labelledby="heading-editorial-images">
            <h2
              id="heading-editorial-images"
              className="font-display text-[23px] font-medium text-[var(--color-text)]"
            >
              3. Ảnh biên tập demo
            </h2>
            <AttributionList items={EDITORIAL_DEMO_ATTRIBUTIONS} />
          </section>

          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink to="/" variant="outline" size="md">
              Quay về Trang chủ
            </ButtonLink>
            <ButtonLink to="/products" variant="primary" size="md">
              Xem cửa hàng cà phê
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
