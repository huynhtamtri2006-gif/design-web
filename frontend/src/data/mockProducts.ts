import type {
  CoffeeCategory,
  CoffeeOriginRegion,
  CoffeeProduct,
  TasteGuideProfile,
} from '../types/coffee';

/**
 * DỮ LIỆU SẢN PHẨM MẪU (DEMO DATA) — TIỆM NGÀY XƯA
 * -------------------------------------------------------------------------
 * Phân biệt rõ 3 lớp thông tin:
 * 1. Kiến thức vùng trồng cà phê Việt Nam có căn cứ:
 *    - Buôn Ma Thuột (Đắk Lắk): Chỉ dẫn địa lý số 00004 "Cà phê Buôn Ma Thuột"
 *      (Cục Sở hữu trí tuệ) — giống Robusta, thơm nồng, đắng dịu, thể chất đậm, hậu ngọt thanh.
 *    - Sơn La: Chỉ dẫn địa lý số 00058 "Cà phê Sơn La" (Cục Sở hữu trí tuệ) —
 *      chủ lực Arabica Catimor, chua thanh sáng, đắng nhẹ, hương trái cây, hậu vị kéo dài.
 *    - Cầu Đất (Đà Lạt, Lâm Đồng): vùng trồng Arabica tiêu biểu (chủ lực Catimor,
 *      một phần diện tích nhỏ Bourbon/Typica), chua thanh trái cây, hương hoa, hậu ngọt dịu.
 *    - Khe Sanh (Hướng Hóa, Quảng Trị): chủ lực Arabica Catimor trên đất bazan,
 *      áp dụng sơ chế mật ong (giữ một phần lớp nhầy khi phơi), chua thanh kết hợp hậu ngọt mật.
 * 2. Dữ liệu sản phẩm giả lập (chưa phải giá bán thật hay tồn kho thật):
 *    - Toàn bộ 8 dòng sản phẩm (18 biến thể), giá tham khảo, mã SKU, khối lượng đóng gói,
 *      số lượng tồn kho, điểm cảm quan mẫu và các công thức phối trộn (70/30, 50/50)
 *      đều là dữ liệu mẫu phục vụ Mini Full-stack MVP, đồng bộ 1:1 với `backend/scripts/seed_data.py`.
 * 3. Hình ảnh minh họa nguồn mở (Wikimedia Commons):
 *    - 8 ảnh chụp hạt cà phê thật (đã đồng bộ khung 4:5 800×1000 WebP, không bao bì/logo/AI).
 *    - 4 ảnh cảnh quan địa phương thật của 4 vùng (khung 16:10 960×600 WebP) — phân biệt rõ
 *      ảnh cảnh quan vùng miền với ảnh vườn cà phê thương mại cụ thể.
 *    - Ghi công đầy đủ tác giả, nguồn và giấy phép tại `docs/image-sources.md` và `/image-sources`.
 */

export const SITE_DEMO_NOTICE =
  'Bản giới thiệu giao diện — giá tham khảo, quy cách, tồn kho và công thức phối trộn hiện là dữ liệu mẫu, chưa phải cửa hàng đang mở bán.';

export const COFFEE_CATEGORIES: CoffeeCategory[] = [
  {
    id: 1,
    slug: 'ca-phe-hat',
    name: 'Cà phê hạt nguyên chất',
    formatLabel: 'Nguyên hạt',
    shortDescription:
      'Hạt rang mộc còn nguyên vẹn, giữ hương lâu cho người tự xay ngay trước khi pha.',
    recommendedFor: 'Tự xay theo mọi kiểu pha',
  },
  {
    id: 2,
    slug: 'rang-xay-pha-phin',
    name: 'Rang xay pha phin',
    formatLabel: 'Xay pha phin',
    shortDescription:
      'Cỡ xay vừa đều tay để nước nhỏ giọt chậm, chiết xuất đậm vị cho ly đen đá hoặc sữa đá.',
    recommendedFor: 'Phin nhôm, phin đồng',
  },
  {
    id: 3,
    slug: 'rang-xay-pha-may',
    name: 'Rang xay pha máy',
    formatLabel: 'Xay pha máy',
    shortDescription:
      'Cỡ xay mịn ổn định cho máy pha cà phê gia đình và bình Moka, chiết xuất cân bằng.',
    recommendedFor: 'Máy pha cà phê, bình Moka',
  },
  {
    id: 4,
    slug: 'rang-xay-pour-over',
    name: 'Rang xay pha giấy lọc & ủ lạnh',
    formatLabel: 'Xay lọc & ủ lạnh',
    shortDescription:
      'Cỡ xay thô vừa, mức rang sáng vừa đến vừa để giữ hương trái cây và vị ngọt tự nhiên.',
    recommendedFor: 'Phễu lọc giấy (V60, Kalita), bình ủ lạnh',
  },
];

export const MOCK_PRODUCTS: CoffeeProduct[] = [
  {
    id: 101,
    slug: 'robusta-buon-ma-thuot-rang-moc',
    name: 'Robusta Buôn Ma Thuột',
    categorySlug: 'rang-xay-pha-phin',
    format: 'ground',
    origin: 'Buôn Ma Thuột, Đắk Lắk',
    originCodes: ['buon-ma-thuot'],
    beanType: '100% Robusta',
    processMethod: 'Sơ chế khô tự nhiên',
    roastLevel: 'dark',
    roastLabel: 'Rang vừa đậm',
    acidityScore: 1,
    bitternessScore: 4,
    bodyScore: 5,
    flavorNotes: ['Hương thơm nồng', 'Đắng dịu', 'Hậu ngọt thanh'],
    recommendedBrews: ['phin', 'espresso'],
    shortDescription:
      'Thể chất đậm đà, vị đắng dịu và hậu ngọt thanh — phù hợp cho tách cà phê phin sáng quen thuộc.',
    imageUrl: '/images/beans-robusta-bmt.webp',
    imageAlt: 'Ảnh chụp cận cảnh hạt cà phê Robusta rang vừa đậm minh họa cho Robusta Buôn Ma Thuột',
    imageCaption: 'Ảnh minh họa hạt Robusta rang vừa đậm',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1011, sku: 'TNX-BMT-250', weightGrams: 250, price: 145000, stockQuantity: 18 },
      { id: 1012, sku: 'TNX-BMT-500', weightGrams: 500, price: 275000, stockQuantity: 10 },
      { id: 1013, sku: 'TNX-BMT-1000', weightGrams: 1000, price: 520000, stockQuantity: 4 },
    ],
  },
  {
    id: 102,
    slug: 'arabica-cau-dat-da-lat',
    name: 'Arabica Cầu Đất',
    categorySlug: 'ca-phe-hat',
    format: 'whole_bean',
    origin: 'Cầu Đất, Đà Lạt',
    originCodes: ['cau-dat'],
    beanType: '100% Arabica',
    processMethod: 'Sơ chế ướt',
    roastLevel: 'medium',
    roastLabel: 'Rang vừa',
    acidityScore: 4,
    bitternessScore: 2,
    bodyScore: 3,
    flavorNotes: ['Chua thanh trái cây', 'Hương hoa nhẹ', 'Hậu ngọt dịu'],
    recommendedBrews: ['pour_over', 'cold_brew'],
    shortDescription:
      'Chua thanh nhẹ như trái cây chín, ít đắng và hậu ngọt dịu, phù hợp người thích vị thanh sáng.',
    imageUrl: '/images/beans-arabica-caudat.webp',
    imageAlt: 'Ảnh chụp cận cảnh hạt cà phê Arabica rang vừa minh họa cho Arabica Cầu Đất',
    imageCaption: 'Ảnh minh họa hạt Arabica rang vừa',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1021, sku: 'TNX-CD-250', weightGrams: 250, price: 185000, stockQuantity: 14 },
      { id: 1022, sku: 'TNX-CD-500', weightGrams: 500, price: 350000, stockQuantity: 7 },
    ],
  },
  {
    id: 103,
    slug: 'phoi-tron-ngay-xua-son-la-dak-lak',
    name: 'Phối Trộn Ngày Xưa (70/30)',
    categorySlug: 'rang-xay-pha-may',
    format: 'ground',
    origin: 'Đắk Lắk & Sơn La',
    originCodes: ['dak-lak', 'son-la'],
    beanType: 'Công thức dự kiến: 70% Robusta · 30% Arabica',
    processMethod: 'Sơ chế khô và sơ chế ướt',
    roastLevel: 'medium',
    roastLabel: 'Rang vừa',
    acidityScore: 2,
    bitternessScore: 3,
    bodyScore: 4,
    flavorNotes: ['Đậm vừa', 'Hương dịu nhẹ', 'Hậu cân bằng'],
    recommendedBrews: ['espresso', 'phin'],
    shortDescription:
      'Công thức phối trộn dự kiến gồm 70% Robusta và 30% Arabica, cân bằng độ đậm và hương thơm cho pha máy lẫn phin sữa.',
    imageUrl: '/images/beans-blend-ngayxua.webp',
    imageAlt: 'Ảnh chụp cận cảnh hạt cà phê rang minh họa cho dòng Phối Trộn Ngày Xưa (70/30)',
    imageCaption: 'Ảnh minh họa hạt cà phê rang',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1031, sku: 'TNX-BLD-250', weightGrams: 250, price: 165000, stockQuantity: 22 },
      { id: 1032, sku: 'TNX-BLD-500', weightGrams: 500, price: 315000, stockQuantity: 9 },
      { id: 1033, sku: 'TNX-BLD-1000', weightGrams: 1000, price: 590000, stockQuantity: 5 },
    ],
  },
  {
    id: 104,
    slug: 'arabica-khe-sanh-honey',
    name: 'Arabica Khe Sanh sơ chế mật',
    categorySlug: 'rang-xay-pour-over',
    format: 'ground',
    origin: 'Khe Sanh, Quảng Trị',
    originCodes: ['khe-sanh'],
    beanType: '100% Arabica Catimor',
    processMethod: 'Sơ chế mật ong',
    roastLevel: 'light',
    roastLabel: 'Rang sáng vừa',
    acidityScore: 4,
    bitternessScore: 1,
    bodyScore: 3,
    flavorNotes: ['Trái cây chín', 'Chua thanh', 'Hậu ngọt mật'],
    recommendedBrews: ['pour_over', 'cold_brew'],
    shortDescription:
      'Giữ lại một phần lớp nhầy tự nhiên khi phơi, mang đến vị chua thanh và hậu ngọt mật khi pha giấy lọc hoặc ủ lạnh.',
    imageUrl: '/images/beans-arabica-khesanh.webp',
    imageAlt: 'Ảnh chụp cận cảnh hạt cà phê Arabica rang minh họa cho Arabica Khe Sanh sơ chế mật',
    imageCaption: 'Ảnh minh họa hạt Arabica rang',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      // Minh họa trạng thái Out of Stock (tạm hết hàng) theo Design System
      { id: 1041, sku: 'TNX-KS-250', weightGrams: 250, price: 195000, stockQuantity: 0 },
      { id: 1042, sku: 'TNX-KS-500', weightGrams: 500, price: 370000, stockQuantity: 0 },
    ],
  },
  {
    id: 105,
    slug: 'arabica-son-la-rang-sang',
    name: 'Arabica Sơn La rang sáng',
    categorySlug: 'ca-phe-hat',
    format: 'whole_bean',
    origin: 'Sơn La',
    originCodes: ['son-la'],
    beanType: '100% Arabica',
    processMethod: 'Chưa công bố (dữ liệu mẫu)',
    roastLevel: 'light',
    roastLabel: 'Rang sáng',
    acidityScore: 5,
    bitternessScore: 1,
    bodyScore: 2,
    flavorNotes: ['Chua thanh sáng', 'Đắng nhẹ', 'Thể chất gọn'],
    recommendedBrews: ['pour_over'],
    shortDescription:
      'Hồ sơ hương vị mẫu thiên về vị chua thanh, đắng nhẹ và thể chất gọn — phù hợp pha giấy lọc từ hạt Arabica nguyên hạt rang sáng.',
    imageUrl: '/images/beans-arabica-sonla-light.webp',
    imageAlt:
      'Ảnh chụp cận cảnh hạt cà phê Arabica rang sáng–vừa minh họa cho Arabica Sơn La rang sáng',
    imageCaption: 'Ảnh minh họa hạt Arabica rang sáng–vừa',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1051, sku: 'TNX-SL-250', weightGrams: 250, price: 175000, stockQuantity: 20 },
      { id: 1052, sku: 'TNX-SL-500', weightGrams: 500, price: 330000, stockQuantity: 12 },
    ],
  },
  {
    id: 106,
    slug: 'robusta-dak-lak-rang-dam',
    name: 'Robusta Đắk Lắk rang đậm',
    categorySlug: 'ca-phe-hat',
    format: 'whole_bean',
    origin: 'Đắk Lắk',
    originCodes: ['dak-lak'],
    beanType: '100% Robusta',
    processMethod: 'Chưa công bố (dữ liệu mẫu)',
    roastLevel: 'dark',
    roastLabel: 'Rang đậm',
    acidityScore: 1,
    bitternessScore: 5,
    bodyScore: 5,
    flavorNotes: ['Đắng rõ', 'Đậm mạnh', 'Ít chua'],
    recommendedBrews: ['phin'],
    shortDescription:
      'Hồ sơ hương vị mẫu đậm mạnh, vị đắng rõ và ít chua nhờ mức rang đậm — phù hợp pha phin truyền thống từ hạt Robusta nguyên hạt.',
    imageUrl: '/images/beans-robusta-daklak-dark.webp',
    imageAlt:
      'Ảnh chụp cận cảnh hạt cà phê nguyên hạt rang đậm minh họa cho Robusta Đắk Lắk rang đậm',
    imageCaption: 'Ảnh minh họa hạt cà phê nguyên hạt rang đậm',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1061, sku: 'TNX-DL-250', weightGrams: 250, price: 150000, stockQuantity: 25 },
      { id: 1062, sku: 'TNX-DL-500', weightGrams: 500, price: 280000, stockQuantity: 15 },
    ],
  },
  {
    id: 107,
    slug: 'arabica-khe-sanh-rang-vua',
    name: 'Arabica Khe Sanh rang vừa',
    categorySlug: 'ca-phe-hat',
    format: 'whole_bean',
    origin: 'Khe Sanh, Quảng Trị',
    originCodes: ['khe-sanh'],
    beanType: '100% Arabica',
    processMethod: 'Chưa công bố (dữ liệu mẫu)',
    roastLevel: 'medium',
    roastLabel: 'Rang vừa',
    acidityScore: 3,
    bitternessScore: 2,
    bodyScore: 3,
    flavorNotes: ['Chua và đắng cân bằng', 'Thể chất vừa', 'Dễ uống'],
    recommendedBrews: ['espresso', 'pour_over'],
    shortDescription:
      'Hồ sơ hương vị mẫu cân bằng giữa vị chua và đắng ở mức rang vừa — linh hoạt cho cả pha máy lẫn pha giấy lọc từ hạt Arabica nguyên hạt.',
    imageUrl: '/images/beans-arabica-khesanh-medium.webp',
    imageAlt:
      'Ảnh chụp cận cảnh hạt cà phê Arabica rang vừa minh họa cho Arabica Khe Sanh rang vừa',
    imageCaption: 'Ảnh minh họa hạt Arabica rang vừa',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1071, sku: 'TNX-KSM-250', weightGrams: 250, price: 190000, stockQuantity: 16 },
      { id: 1072, sku: 'TNX-KSM-500', weightGrams: 500, price: 360000, stockQuantity: 8 },
    ],
  },
  {
    id: 108,
    slug: 'robusta-arabica-blend-50-50',
    name: 'Robusta & Arabica Blend (50/50)',
    categorySlug: 'ca-phe-hat',
    format: 'whole_bean',
    origin: 'Đắk Lắk & Sơn La',
    originCodes: ['dak-lak', 'son-la'],
    beanType: 'Công thức mẫu: 50% Robusta · 50% Arabica',
    processMethod: 'Chưa công bố (dữ liệu mẫu)',
    roastLevel: 'medium',
    roastLabel: 'Rang vừa',
    acidityScore: 2,
    bitternessScore: 3,
    bodyScore: 4,
    flavorNotes: ['Đậm vừa cân bằng', 'Đắng dịu', 'Chua nhẹ hài hòa'],
    recommendedBrews: ['espresso', 'phin'],
    shortDescription:
      'Công thức phối trộn mẫu gồm 50% Robusta và 50% Arabica ở mức rang vừa, cân bằng giữa độ đậm, vị đắng và độ chua nhẹ cho pha máy lẫn pha phin.',
    imageUrl: '/images/beans-blend-5050.webp',
    imageAlt:
      'Ảnh chụp cận cảnh hạt cà phê phối trộn rang minh họa cho Robusta & Arabica Blend (50/50)',
    imageCaption: 'Ảnh minh họa hạt cà phê phối trộn rang',
    imageWidth: 800,
    imageHeight: 1000,
    isFeatured: true,
    variants: [
      { id: 1081, sku: 'TNX-BLD50-250', weightGrams: 250, price: 170000, stockQuantity: 18 },
      { id: 1082, sku: 'TNX-BLD50-500', weightGrams: 500, price: 320000, stockQuantity: 10 },
    ],
  },
];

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
