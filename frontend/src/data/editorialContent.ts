/**
 * Nội dung biên tập tĩnh của thương hiệu TIỆM NGÀY XƯA (Giai đoạn 5A.1).
 *
 * Lưu ý phạm vi Mini Full-stack MVP:
 * - Bảng `origin_regions` CMS và mô tả biên tập gu pha chưa nằm trong lược đồ PostgreSQL 8 bảng
 *   (thuộc Future Roadmap), nên được tách gọn sang tệp này để tách biệt rõ với dữ liệu sản phẩm
 *   động từ Product REST API ở Giai đoạn 5A.2.
 * - Giữ nguyên 100% văn bản, hình ảnh WebP, chú thích nguồn ảnh và hồ sơ hương vị mặc định.
 */

import type { CoffeeOriginRegion, TasteGuideProfile } from '../types/coffee';

export const COFFEE_ORIGIN_REGIONS: CoffeeOriginRegion[] = [
  {
    id: 'cau-dat',
    regionName: 'Cầu Đất',
    province: 'Đà Lạt, Lâm Đồng',
    signatureBeans: 'Arabica (chủ lực Catimor; một phần nhỏ Bourbon, Typica)',
    tastingCharacter: 'Vị chua thanh trái cây, đắng rất nhẹ, hương hoa và hậu ngọt dịu.',
    storyNote:
      'Khí hậu cao nguyên mát mẻ quanh năm giúp trái cà phê chín chậm, tích lũy độ ngọt và hương thơm tự nhiên.',
    imageUrl: '/images/region-caudat.webp',
    imageAlt: 'Cảnh quan đồi xanh vùng Cầu Đất, gần Đà Lạt, tỉnh Lâm Đồng',
    imageCaption:
      'Ảnh cảnh quan địa phương vùng Cầu Đất, Đà Lạt (không phải ảnh vườn cà phê thương mại) — Ảnh: Hmoong (Wikimedia Commons, CC BY 2.0)',
    imageWidth: 960,
    imageHeight: 600,
  },
  {
    id: 'buon-ma-thuot',
    regionName: 'Buôn Ma Thuột',
    province: 'Đắk Lắk',
    signatureBeans: 'Robusta (Cà phê vối) · Chỉ dẫn địa lý 00004',
    tastingCharacter:
      'Hương thơm nồng, vị đắng dịu, thể chất đậm đà và hậu vị ngọt thanh; khi rang đậm hơn, sắc đắng và độ đậm mạnh thể hiện rõ nét.',
    storyNote:
      'Vùng đất đỏ bazan Đắk Lắk gắn liền với chỉ dẫn địa lý Cà phê Buôn Ma Thuột, nổi bật với giống Robusta đậm vị cho phin truyền thống — từ sắc đắng dịu ở mức rang vừa đậm đến vị đắng rõ của các mẻ rang đậm.',
    imageUrl: '/images/region-bmt.webp',
    imageAlt: 'Cảnh quan cao nguyên xanh vùng Đắk Lắk',
    imageCaption:
      'Ảnh cảnh quan địa phương cao nguyên Đắk Lắk (không phải ảnh vườn cà phê thương mại) — Ảnh: ASM (Wikimedia Commons, CC BY-SA 3.0)',
    imageWidth: 960,
    imageHeight: 600,
  },
  {
    id: 'son-la',
    regionName: 'Sơn La',
    province: 'Tây Bắc',
    signatureBeans: 'Arabica Catimor · Chỉ dẫn địa lý 00058',
    tastingCharacter:
      'Nước màu nâu cánh gián trong, vị chua thanh sáng, đắng nhẹ và hương trái cây tươi — rõ nét hơn khi rang sáng cho pha giấy lọc.',
    storyNote:
      'Vùng trồng Arabica chủ lực ở miền Bắc với biên độ nhiệt ngày đêm rõ rệt, linh hoạt từ dòng Arabica rang sáng (hồ sơ vị mẫu thiên chua thanh, đắng nhẹ cho pha giấy lọc) đến phối trộn cùng Robusta Đắk Lắk.',
    imageUrl: '/images/region-sonla.webp',
    imageAlt: 'Cảnh quan núi đồi và thung lũng xanh tỉnh Sơn La, Tây Bắc',
    imageCaption:
      'Ảnh cảnh quan địa phương tỉnh Sơn La (không phải ảnh vườn cà phê thương mại) — Ảnh: Tycho (Wikimedia Commons, CC BY-SA 3.0)',
    imageWidth: 960,
    imageHeight: 600,
  },
  {
    id: 'khe-sanh',
    regionName: 'Khe Sanh',
    province: 'Hướng Hóa, Quảng Trị',
    signatureBeans: 'Arabica (chủ lực Catimor)',
    tastingCharacter:
      'Vị chua thanh sáng kết hợp hậu ngọt dịu; cân bằng giữa chua và đắng ở mức rang vừa, và đậm hậu ngọt mật khi áp dụng sơ chế mật ong.',
    storyNote:
      'Vùng đất bazan miền Trung có khí hậu mát vùng đồi núi Hướng Hóa, thể hiện trọn nét Arabica qua cả dòng rang vừa cân bằng cho pha máy và giấy lọc lẫn các mẻ sơ chế mật ong đặc trưng.',
    imageUrl: '/images/region-khesanh.webp',
    imageAlt: 'Cảnh quan sườn đồi xanh vùng quê Hướng Hóa trên đường vào Khe Sanh, Quảng Trị',
    imageCaption:
      'Ảnh cảnh quan địa phương vùng Khe Sanh, Quảng Trị (không phải ảnh vườn cà phê thương mại) — Ảnh: Clay Gilliland (Wikimedia Commons, CC BY-SA 2.0)',
    imageWidth: 960,
    imageHeight: 600,
  },
];

export const TASTE_GUIDE_PROFILES: TasteGuideProfile[] = [
  {
    id: 'phin',
    title: 'Phin truyền thống',
    subtitle: 'Đậm đà, sánh vừa · hợp đen đá hoặc sữa đá',
    vesselNote: 'Chiết xuất chậm từng giọt qua phin nhôm truyền thống.',
    grindRecommendation: 'Xay vừa cho phin (cỡ đường cát mịn)',
    roastRecommendation: 'Rang vừa đậm',
    flavorSummary:
      'Đậm vị, đắng dịu, ít chua và hậu ngọt thanh — gần gũi với khẩu vị cà phê phin Việt.',
    acidity: 1,
    bitterness: 4,
    body: 5,
    recommendedProductSlug: 'robusta-buon-ma-thuot-rang-moc',
  },
  {
    id: 'espresso',
    title: 'Pha máy cân bằng',
    subtitle: 'Hài hòa giữa độ đậm và hương thơm dịu nhẹ',
    vesselNote: 'Áp suất cao giúp lớp crema dày, gọn vị khi uống đen hay pha sữa tươi.',
    grindRecommendation: 'Xay mịn cho máy pha hoặc bình Moka',
    roastRecommendation: 'Rang vừa',
    flavorSummary:
      'Cân bằng giữa thể chất đậm của Robusta và vị dịu của Arabica, uống với sữa tươi hoặc uống đen đều gọn vị.',
    acidity: 2,
    bitterness: 3,
    body: 4,
    recommendedProductSlug: 'phoi-tron-ngay-xua-son-la-dak-lak',
  },
  {
    id: 'pour_over',
    title: 'Pha giấy lọc thanh sáng',
    subtitle: 'Trong trẻo · nổi rõ vị chua thanh và hương hoa quả',
    vesselNote: 'Rót nước chậm qua phễu giấy lọc để giữ tách cà phê trong và sáng hương.',
    grindRecommendation: 'Xay thô vừa cho phễu lọc giấy',
    roastRecommendation: 'Rang sáng vừa đến vừa',
    flavorSummary: 'Vị chua thanh nhẹ, ít đắng, cảm nhận rõ mùi hương tự nhiên của hạt Arabica.',
    acidity: 4,
    bitterness: 2,
    body: 3,
    recommendedProductSlug: 'arabica-cau-dat-da-lat',
  },
  {
    id: 'cold_brew',
    title: 'Ủ lạnh êm dịu',
    subtitle: 'Mượt mát · giảm vị đắng gắt, dễ uống trong ngày',
    vesselNote: 'Ủ chậm trong nước mát nhiều giờ cho tách cà phê dịu êm, ít gắt.',
    grindRecommendation: 'Xay thô cho bình ủ lạnh (cỡ muối biển)',
    roastRecommendation: 'Rang vừa',
    flavorSummary:
      'Chiết xuất chậm bằng nước mát giúp tách cà phê mượt dịu, hậu ngọt sạch và dễ uống.',
    acidity: 3,
    bitterness: 1,
    body: 3,
    recommendedProductSlug: 'arabica-cau-dat-da-lat',
  },
];
