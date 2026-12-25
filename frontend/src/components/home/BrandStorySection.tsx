import { ButtonLink } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';
import { ScrollReveal } from '../ui/ScrollReveal';

export function BrandStorySection() {
  return (
    <section
      id="cau-chuyen"
      data-surface="dark"
      className="scroll-mt-16 border-b border-[var(--color-border-dark)] bg-[var(--color-primary)] py-16 text-[var(--color-text-on-dark)] lg:scroll-mt-[76px] lg:py-28"
    >
      <ScrollReveal>
        <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          {/* Cột hình ảnh lớn (7/12) với Image Reveal */}
          <div className="lg:col-span-7">
            <div className="group overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-primary-hover)]">
              <CoffeeImage
                src="/images/story-roast.webp"
                alt="Hạt cà phê rang mộc vừa ra lò đang làm nguội trên khay cùng muỗng đồng và tách gốm"
                width={960}
                height={720}
                loading="lazy"
                decoding="async"
                className="tnx-image-reveal aspect-[4/3] w-full object-cover motion-safe:transition-transform motion-safe:duration-[860ms] motion-safe:ease-[var(--tnx-ease-out-expo)] motion-safe:group-hover:scale-[1.035]"
                fallbackClassName="aspect-[4/3] w-full bg-[var(--color-primary-hover)]"
                fallbackTitle="Mẻ rang mộc tại tiệm"
                fallbackSubtitle="Hình ảnh hạt rang đang tạm gián đoạn."
              />
            </div>
          </div>

          {/* Cột nội dung biên tập đồng bộ với câu chuyện "Hương thơm của những ngày xưa" */}
          <div className="lg:col-span-5">
            <div
              aria-hidden="true"
              className="mb-6 h-[1.5px] w-11 bg-[var(--color-highlight-on-dark)]"
            />

            <h2 className="font-display text-[27px] leading-[1.28] font-normal text-[var(--color-text-on-dark)] sm:text-[36px] lg:text-[40px]">
              &ldquo;Có những hương thơm đưa ta trở về.&rdquo;
            </h2>

            <p className="mt-6 max-w-[44ch] text-[15.5px] leading-[1.82] text-[var(--color-text-on-dark)]/85">
              Giữa nhịp sống vội vàng, vài phút ngồi chờ từng giọt phin rơi chậm lại trở thành
              khoảng lặng dịu êm nhất của buổi sáng. TIỆM NGÀY XƯA chọn hạt cà phê Việt rang mộc,
              xay đúng cỡ cho từng cách pha — gửi gắm trọn vẹn{' '}
              <em className="italic text-[var(--color-highlight-on-dark)]">
                một chút xưa, một chút thơm
              </em>{' '}
              vào góc bàn quen mỗi ngày.
            </p>

            <ul className="mt-8 mb-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-border-dark)] pt-5 text-[13.5px] text-[var(--color-highlight-on-dark)]">
              <li>Chọn hạt rõ vùng</li>
              <li aria-hidden="true">·</li>
              <li>Rang mộc nguyên bản</li>
              <li aria-hidden="true">·</li>
              <li>Xay đúng kiểu pha</li>
            </ul>

            <ButtonLink to="/about" variant="outline-dark" size="lg">
              Đọc câu chuyện của tiệm
            </ButtonLink>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
