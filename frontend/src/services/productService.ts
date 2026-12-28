import {
  COFFEE_CATEGORIES,
  COFFEE_ORIGIN_REGIONS,
  MOCK_PRODUCTS,
  TASTE_GUIDE_PROFILES,
} from '../data/mockProducts';
import type {
  BeanTypeFilter,
  BrewMethodId,
  CatalogFilters,
  CategorySlug,
  CoffeeCategory,
  CoffeeFormat,
  CoffeeOriginRegion,
  CoffeeProduct,
  GrindOption,
  OriginCode,
  ProductVariant,
  RoastLevel,
  SensoryScore,
  TasteGuideProfile,
  TastePreferenceVector,
  TasteRecommendationCandidate,
  TasteRecommendationResult,
} from '../types/coffee';

const BREW_METHOD_LABELS: Record<BrewMethodId, string> = {
  phin: 'Phin',
  espresso: 'Pha máy',
  pour_over: 'Pha giấy lọc',
  cold_brew: 'Ủ lạnh',
};

const FORMAT_LABELS: Record<CoffeeFormat, string> = {
  whole_bean: 'Nguyên hạt',
  ground: 'Rang xay sẵn',
};

const ROAST_LABELS: Record<RoastLevel, string> = {
  light: 'Rang sáng',
  medium: 'Rang vừa',
  dark: 'Rang đậm',
};

const BEAN_TYPE_LABELS: Record<BeanTypeFilter, string> = {
  robusta: '100% Robusta',
  arabica: '100% Arabica',
  blend: 'Phối trộn Robusta & Arabica',
};

const ORIGIN_FILTER_OPTIONS: Array<{ value: OriginCode; label: string }> = [
  { value: 'cau-dat', label: 'Cầu Đất' },
  { value: 'buon-ma-thuot', label: 'Buôn Ma Thuột' },
  { value: 'dak-lak', label: 'Đắk Lắk' },
  { value: 'son-la', label: 'Sơn La' },
  { value: 'khe-sanh', label: 'Khe Sanh' },
];

const GRIND_DETAIL_BY_BREW: Record<BrewMethodId, { label: string; hint: string }> = {
  phin: {
    label: 'Xay vừa — Pha phin',
    hint: 'Cỡ đường cát mịn, nước nhỏ giọt chậm và đậm vị cho phin nhôm, phin đồng.',
  },
  espresso: {
    label: 'Xay mịn — Pha máy / Moka',
    hint: 'Cỡ xay mịn ổn định, phù hợp máy pha cà phê gia đình và bình Moka.',
  },
  pour_over: {
    label: 'Xay thô vừa — Pha giấy lọc',
    hint: 'Cỡ đường cát vừa cho phễu lọc giấy (V60, Kalita), giữ hương trái cây thanh sáng.',
  },
  cold_brew: {
    label: 'Xay thô — Ủ lạnh (Cold Brew)',
    hint: 'Cỡ muối biển thô giúp chiết xuất chậm êm dịu, hạn chế vị đắng gắt.',
  },
};

/**
 * Số lượng sản phẩm hiện có trong giỏ hàng (Giai đoạn 2.2A chưa triển khai giỏ hàng nên luôn là 0).
 */
export const INITIAL_CART_ITEM_COUNT = 0;

export function getFormatLabel(format: CoffeeFormat): string {
  return FORMAT_LABELS[format];
}

export function getRoastLabel(roast: RoastLevel): string {
  return ROAST_LABELS[roast];
}

export function getBeanTypeLabel(beanType: BeanTypeFilter): string {
  return BEAN_TYPE_LABELS[beanType];
}

export function getBrewMethodLabel(method: BrewMethodId): string {
  return BREW_METHOD_LABELS[method];
}

export function getBrewMethodLabels(methods: BrewMethodId[]): string[] {
  return methods.map((method) => BREW_METHOD_LABELS[method]);
}

export function getOriginFilterOptions(): Array<{ value: OriginCode; label: string }> {
  return ORIGIN_FILTER_OPTIONS;
}

export function getOriginRegionLabel(originId: OriginCode): string {
  const matched = ORIGIN_FILTER_OPTIONS.find((item) => item.value === originId);
  return matched ? matched.label : originId;
}

export function getOriginIdForProduct(product: CoffeeProduct): OriginCode | null {
  return product.originCodes[0] ?? null;
}

function classifyProductBeanType(product: CoffeeProduct): BeanTypeFilter {
  const normalized = product.beanType.toLowerCase();
  const hasRobusta = normalized.includes('robusta');
  const hasArabica = normalized.includes('arabica');
  if (hasRobusta && hasArabica) return 'blend';
  if (hasRobusta) return 'robusta';
  return 'arabica';
}

function matchesSearchQuery(product: CoffeeProduct, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;

  const searchableText = [
    product.name,
    product.origin,
    product.beanType,
    product.processMethod,
    product.roastLabel,
    getFormatLabel(product.format),
    ...getBrewMethodLabels(product.recommendedBrews),
    ...product.recommendedBrews.map((method) => method.replace('_', ' ')),
    ...product.recommendedBrews.map((method) => method.replace('_', '-')),
    product.shortDescription,
    ...product.flavorNotes,
  ]
    .join(' ')
    .toLowerCase();

  return searchableText.includes(normalizedQuery);
}

/**
 * Lớp dịch vụ dữ liệu (Service Layer) cho Frontend.
 * Giai đoạn 2: đọc từ Mock Data chuẩn TypeScript.
 * Giai đoạn 5: chỉ cần thay phần thân các hàm này bằng lời gọi API FastAPI,
 * không phải sửa cấu trúc component UI.
 */

export function getCategories(): CoffeeCategory[] {
  return COFFEE_CATEGORIES;
}

export function getAllProducts(): CoffeeProduct[] {
  return MOCK_PRODUCTS;
}

export function getFeaturedProducts(options?: {
  category?: CategorySlug | 'all';
  query?: string;
}): CoffeeProduct[] {
  const category = options?.category ?? 'all';
  const normalizedQuery = options?.query?.trim().toLowerCase() ?? '';

  return MOCK_PRODUCTS.filter((product) => {
    if (category === 'all' && !normalizedQuery && !product.isFeatured) return false;

    // N9: Không lọc cứng theo 1 categorySlug duy nhất khi sản phẩm phù hợp nhiều kiểu pha
    if (category === 'ca-phe-hat' && product.format !== 'whole_bean') return false;
    if (category === 'rang-xay-pha-phin' && !product.recommendedBrews.includes('phin')) {
      return false;
    }
    if (category === 'rang-xay-pha-may' && !product.recommendedBrews.includes('espresso')) {
      return false;
    }
    if (
      category === 'rang-xay-pour-over' &&
      !product.recommendedBrews.includes('pour_over') &&
      !product.recommendedBrews.includes('cold_brew')
    ) {
      return false;
    }

    return matchesSearchQuery(product, normalizedQuery);
  });
}

export function getFilteredCatalogProducts(filters: CatalogFilters): CoffeeProduct[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const filtered = MOCK_PRODUCTS.filter((product) => {
    if (!matchesSearchQuery(product, normalizedQuery)) return false;

    if (filters.origin !== 'all') {
      if (!product.originCodes.includes(filters.origin)) return false;
    }

    if (filters.beanType !== 'all' && classifyProductBeanType(product) !== filters.beanType) {
      return false;
    }

    if (filters.format !== 'all' && product.format !== filters.format) {
      return false;
    }

    if (filters.roast !== 'all' && product.roastLevel !== filters.roast) {
      return false;
    }

    if (filters.brew !== 'all' && !product.recommendedBrews.includes(filters.brew)) {
      return false;
    }

    if (filters.stock === 'in_stock' && isProductOutOfStock(product)) {
      return false;
    }

    return true;
  });

  if (filters.sort === 'price_asc') {
    return [...filtered].sort((a, b) => getLowestPrice(a) - getLowestPrice(b) || a.id - b.id);
  }

  if (filters.sort === 'price_desc') {
    return [...filtered].sort((a, b) => getLowestPrice(b) - getLowestPrice(a) || a.id - b.id);
  }

  return filtered;
}

export function getProductBySlug(slug: string): CoffeeProduct | undefined {
  return MOCK_PRODUCTS.find((product) => product.slug === slug);
}

export function getProductById(productId: number): CoffeeProduct | undefined {
  return MOCK_PRODUCTS.find((product) => product.id === productId);
}

export function getProductAndVariantByIds(
  productId: number,
  variantId: number,
): { product: CoffeeProduct; variant: ProductVariant } | undefined {
  const product = getProductById(productId);
  if (!product) return undefined;
  const variant = product.variants.find((item) => item.id === variantId);
  if (!variant) return undefined;
  return { product, variant };
}

export function getRelatedProducts(slug: string, limit = 3): CoffeeProduct[] {
  const current = getProductBySlug(slug);
  if (!current) return MOCK_PRODUCTS.slice(0, limit);

  const currentOrigins = new Set(current.originCodes);

  return MOCK_PRODUCTS.filter((item) => item.slug !== slug)
    .map((candidate) => {
      let score = 0;
      const sharedBrews = candidate.recommendedBrews.filter((brew) =>
        current.recommendedBrews.includes(brew),
      ).length;
      score += sharedBrews * 2;
      if (candidate.originCodes.some((code) => currentOrigins.has(code))) score += 2;
      if (candidate.roastLevel === current.roastLevel) score += 1;
      if (!isProductOutOfStock(candidate)) score += 1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || a.candidate.id - b.candidate.id)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

/**
 * Trả về các lựa chọn dạng hạt / độ xay phù hợp dựa trên dữ liệu thực tế của sản phẩm.
 * - Sản phẩm nguyên hạt: mặc định Nguyên hạt, kèm tùy chọn xay theo đúng kiểu pha phù hợp.
 * - Sản phẩm rang xay sẵn: các cỡ xay khớp trực tiếp với recommendedBrews của sản phẩm.
 */
export function getGrindOptionsForProduct(product: CoffeeProduct): GrindOption[] {
  const brewOptions: GrindOption[] = product.recommendedBrews.map((brew) => ({
    id: brew,
    label: GRIND_DETAIL_BY_BREW[brew].label,
    hint: GRIND_DETAIL_BY_BREW[brew].hint,
  }));

  if (product.format === 'whole_bean') {
    return [
      {
        id: 'whole_bean',
        label: 'Nguyên hạt (mặc định)',
        hint: 'Giữ nguyên hạt rang để bảo toàn hương thơm lâu nhất cho người có máy xay tại nhà.',
      },
      ...brewOptions,
    ];
  }

  return brewOptions;
}

export function getOriginRegions(): CoffeeOriginRegion[] {
  return COFFEE_ORIGIN_REGIONS;
}

export function getTasteGuides(): TasteGuideProfile[] {
  return TASTE_GUIDE_PROFILES;
}

export function isValidSensoryScore(value: unknown): value is SensoryScore {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

export function isValidTasteVector(vector: unknown): vector is TastePreferenceVector {
  if (!vector || typeof vector !== 'object') return false;
  const candidate = vector as Partial<TastePreferenceVector>;
  return (
    isValidSensoryScore(candidate.acidity) &&
    isValidSensoryScore(candidate.bitterness) &&
    isValidSensoryScore(candidate.body)
  );
}

/**
 * Tính khoảng cách Manhattan giữa khẩu vị khách hàng và điểm cảm quan sản phẩm (thang 1–5).
 * Giá trị nằm trong đoạn [0, 12]; càng nhỏ càng gần khẩu vị mong muốn.
 */
export function calculateManhattanDistance(
  userTaste: TastePreferenceVector,
  productTaste: TastePreferenceVector,
): number {
  if (!isValidTasteVector(userTaste) || !isValidTasteVector(productTaste)) {
    throw new RangeError('Điểm cảm quan (độ chua, độ đắng, độ đậm) phải là số nguyên từ 1 đến 5.');
  }
  return (
    Math.abs(userTaste.acidity - productTaste.acidity) +
    Math.abs(userTaste.bitterness - productTaste.bitterness) +
    Math.abs(userTaste.body - productTaste.body)
  );
}

function getActiveVariants(product: CoffeeProduct): ProductVariant[] {
  return product.variants.filter((variant) => variant.isActive !== false);
}

function isProductActiveAndValidForTaste(product: CoffeeProduct): boolean {
  if (product.isActive === false) return false;
  if (getActiveVariants(product).length === 0) return false;
  return isValidTasteVector({
    acidity: product.acidityScore,
    bitterness: product.bitternessScore,
    body: product.bodyScore,
  });
}

/**
 * Hàm thuần gợi ý sản phẩm theo đặc trưng cảm quan (Content-based + Manhattan Distance)
 * và phương pháp pha phù hợp.
 *
 * Quy trình xác định thứ hạng ổn định (không phụ thuộc thứ tự mảng đầu vào):
 * 1. Lọc sản phẩm đang hoạt động (isActive !== false), có >= 1 biến thể active và điểm cảm quan hợp lệ.
 * 2. Lọc đúng sản phẩm hỗ trợ phương pháp pha đang chọn (nếu không có -> báo rõ `no_brew_match`).
 * 3. Tính khoảng cách Manhattan d1 ∈ [0, 12].
 * 4. Sắp xếp: distance ASC → còn hàng trước hết hàng → product.id ASC.
 */
export function recommendCoffeeByTaste(options: {
  brewMethod: BrewMethodId;
  taste: TastePreferenceVector;
  products?: CoffeeProduct[];
}): TasteRecommendationResult {
  const { brewMethod, taste, products = MOCK_PRODUCTS } = options;

  if (!isValidTasteVector(taste)) {
    return {
      recommendation: null,
      rankedCandidates: [],
      hasBrewMatch: false,
      reason: 'invalid_input',
    };
  }

  const eligibleProducts = products.filter(isProductActiveAndValidForTaste);
  if (eligibleProducts.length === 0) {
    return {
      recommendation: null,
      rankedCandidates: [],
      hasBrewMatch: false,
      reason: 'empty_catalog',
    };
  }

  const brewMatchedProducts = eligibleProducts.filter((product) =>
    product.recommendedBrews.includes(brewMethod),
  );
  if (brewMatchedProducts.length === 0) {
    return {
      recommendation: null,
      rankedCandidates: [],
      hasBrewMatch: false,
      reason: 'no_brew_match',
    };
  }

  const rankedCandidates: TasteRecommendationCandidate[] = brewMatchedProducts
    .map((product) => {
      const activeVariants = getActiveVariants(product);
      const distance = calculateManhattanDistance(taste, {
        acidity: product.acidityScore,
        bitterness: product.bitternessScore,
        body: product.bodyScore,
      });
      const isOutOfStock = activeVariants.every((variant) => variant.stockQuantity <= 0);
      const lowestPrice = Math.min(...activeVariants.map((variant) => variant.price));
      return {
        product,
        distance,
        matchesBrew: true,
        isOutOfStock,
        lowestPrice,
      };
    })
    .sort((a, b) => {
      if (a.distance !== b.distance) return a.distance - b.distance;
      if (a.isOutOfStock !== b.isOutOfStock) return a.isOutOfStock ? 1 : -1;
      return a.product.id - b.product.id;
    });

  return {
    recommendation: rankedCandidates[0] ?? null,
    rankedCandidates,
    hasBrewMatch: true,
    reason: 'matched',
  };
}

export function getLowestPrice(product: CoffeeProduct): number {
  const activeVariants = getActiveVariants(product);
  const pool = activeVariants.length > 0 ? activeVariants : product.variants;
  return Math.min(...pool.map((variant) => variant.price));
}

export function isProductOutOfStock(product: CoffeeProduct): boolean {
  const activeVariants = getActiveVariants(product);
  if (activeVariants.length === 0) return true;
  return activeVariants.every((variant) => variant.stockQuantity <= 0);
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)}₫`;
}
