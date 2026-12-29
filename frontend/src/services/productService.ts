import { COFFEE_ORIGIN_REGIONS, TASTE_GUIDE_PROFILES } from '../data/editorialContent';
import { COFFEE_CATEGORIES, MOCK_PRODUCTS } from '../data/mockProducts';
import type {
  BeanTypeFilter,
  BrewMethodId,
  CatalogFilters,
  CatalogSortOption,
  CategoryOut,
  CategorySlug,
  CoffeeCategory,
  CoffeeFormat,
  CoffeeOriginRegion,
  CoffeeProduct,
  GrindOption,
  OriginCode,
  ProductListOut,
  ProductOut,
  ProductVariant,
  RoastLevel,
  SensoryScore,
  StockFilter,
  TasteGuideProfile,
  TastePreferenceVector,
  TasteRecommendationCandidate,
  TasteRecommendationResult,
} from '../types/coffee';
import { apiClient, isApiError, type ApiClient, type QueryParams } from './apiClient';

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

export const INITIAL_CART_ITEM_COUNT = 0;
export const DEFAULT_CATALOG_PAGE_SIZE = 50;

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

export function getOriginRegions(): CoffeeOriginRegion[] {
  return COFFEE_ORIGIN_REGIONS;
}

export function getTasteGuides(): TasteGuideProfile[] {
  return TASTE_GUIDE_PROFILES;
}

/**
 * Ánh xạ DTO `ProductOut` từ FastAPI sang `CoffeeProduct` (giữ nguyên đường dẫn ảnh tĩnh `/images/...`,
 * `grindOptions`, `lowestPrice`, `isOutOfStock`, `beanCategory` và toàn bộ quy cách từ PostgreSQL).
 */
export function mapProductOutToCoffeeProduct(dto: ProductOut): CoffeeProduct {
  return {
    id: dto.id,
    slug: dto.slug,
    name: dto.name,
    categorySlug: dto.categorySlug,
    format: dto.format,
    origin: dto.origin,
    originCodes: [...dto.originCodes],
    beanCategory: dto.beanCategory,
    beanType: dto.beanType,
    processMethod: dto.processMethod,
    roastLevel: dto.roastLevel,
    roastLabel: dto.roastLabel,
    acidityScore: dto.acidityScore,
    bitternessScore: dto.bitternessScore,
    bodyScore: dto.bodyScore,
    flavorNotes: [...dto.flavorNotes],
    recommendedBrews: [...dto.recommendedBrews],
    shortDescription: dto.shortDescription,
    imageUrl: dto.imageUrl,
    imageAlt: dto.imageAlt,
    imageCaption: dto.imageCaption,
    imageWidth: dto.imageWidth,
    imageHeight: dto.imageHeight,
    isFeatured: dto.isFeatured,
    isActive: true,
    badgeText: dto.badgeText,
    lowestPrice: dto.lowestPrice,
    isOutOfStock: dto.isOutOfStock,
    variants: dto.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      weightGrams: variant.weightGrams,
      price: variant.price,
      stockQuantity: variant.stockQuantity,
      isActive: true,
    })),
    grindOptions: dto.grindOptions.map((grind) => ({
      id: grind.id,
      label: grind.label,
      hint: grind.hint,
      isDefault: grind.isDefault,
    })),
  };
}

export interface ProductApiRequestOptions {
  signal?: AbortSignal;
  client?: ApiClient;
}

export interface FetchProductsParams {
  q?: string;
  origin?: OriginCode | 'all';
  bean?: BeanTypeFilter | 'all';
  format?: CoffeeFormat | 'all';
  roast?: RoastLevel | 'all';
  brew?: BrewMethodId | 'all';
  stock?: StockFilter;
  sort?: CatalogSortOption;
  featured?: boolean;
  category?: CategorySlug | 'all';
  limit?: number;
  offset?: number;
}

export interface ProductListResult {
  items: CoffeeProduct[];
  total: number;
}

function buildProductsQueryParams(params: FetchProductsParams): QueryParams {
  const query: QueryParams = {};
  const trimmedQ = params.q?.trim();

  if (trimmedQ) query.q = trimmedQ;
  if (params.origin && params.origin !== 'all') query.origin = params.origin;
  if (params.bean && params.bean !== 'all') query.bean = params.bean;
  if (params.format && params.format !== 'all') query.format = params.format;
  if (params.roast && params.roast !== 'all') query.roast = params.roast;
  if (params.brew && params.brew !== 'all') query.brew = params.brew;
  if (params.stock === 'in_stock') query.stock = 'in_stock';
  if (params.sort && params.sort !== 'default') query.sort = params.sort;
  if (typeof params.featured === 'boolean') query.featured = params.featured;
  if (params.category && params.category !== 'all') query.category = params.category;
  if (typeof params.limit === 'number') query.limit = params.limit;
  if (typeof params.offset === 'number' && params.offset > 0) query.offset = params.offset;

  return query;
}

/**
 * Lấy danh sách 4 danh mục trưng bày từ `GET /api/v1/categories` (không fallback mock).
 */
export async function fetchCategories(
  options: ProductApiRequestOptions = {},
): Promise<CoffeeCategory[]> {
  const activeClient = options.client ?? apiClient;
  const response = await activeClient.get<CategoryOut[]>('/categories', {
    signal: options.signal,
  });
  return response.data;
}

/**
 * Truy vấn danh sách sản phẩm từ `GET /api/v1/products` theo đúng bộ lọc/tìm kiếm/sắp xếp.
 * Không fallback về Mock Data khi máy chủ gặp lỗi.
 */
export async function fetchProducts(
  params: FetchProductsParams = {},
  options: ProductApiRequestOptions = {},
): Promise<ProductListResult> {
  const activeClient = options.client ?? apiClient;
  const response = await activeClient.get<ProductListOut>('/products', {
    query: buildProductsQueryParams(params),
    signal: options.signal,
  });
  return {
    items: response.data.items.map(mapProductOutToCoffeeProduct),
    total: response.data.total,
  };
}

/**
 * Tải đầy đủ toàn bộ danh mục sản phẩm đang hoạt động từ `GET /api/v1/products`,
 * tự động lặp phân trang (`limit`/`offset`) nếu tổng `total` lớn hơn kích thước mỗi trang.
 */
export async function fetchAllActiveProducts(
  options: ProductApiRequestOptions & { pageSize?: number } = {},
): Promise<ProductListResult> {
  const pageSize = Math.min(50, Math.max(1, options.pageSize ?? DEFAULT_CATALOG_PAGE_SIZE));
  const collected: CoffeeProduct[] = [];
  const seenIds = new Set<number>();
  let offset = 0;
  let total = 0;

  // Chặn vòng lặp vô hạn phòng ngừa trường hợp dữ liệu bất thường
  for (let page = 0; page < 50; page += 1) {
    const batch = await fetchProducts({ limit: pageSize, offset }, options);
    total = batch.total;

    for (const product of batch.items) {
      if (!seenIds.has(product.id)) {
        seenIds.add(product.id);
        collected.push(product);
      }
    }

    if (batch.items.length === 0 || collected.length >= total || batch.items.length < pageSize) {
      break;
    }

    offset += batch.items.length;
  }

  return {
    items: collected,
    total,
  };
}

/**
 * Lấy chi tiết sản phẩm theo `slug` từ `GET /api/v1/products/{slug}`.
 * Trả `null` CHỈ khi máy chủ phản hồi HTTP 404; mọi lỗi mạng/timeout/5xx được ném ra để UI hiện nút Thử lại.
 */
export async function fetchProductBySlug(
  slug: string,
  options: ProductApiRequestOptions = {},
): Promise<CoffeeProduct | null> {
  const trimmedSlug = slug.trim();
  if (!trimmedSlug) return null;

  const activeClient = options.client ?? apiClient;
  try {
    const response = await activeClient.get<ProductOut>(
      `/products/${encodeURIComponent(trimmedSlug)}`,
      { signal: options.signal },
    );
    return mapProductOutToCoffeeProduct(response.data);
  } catch (err) {
    if (isApiError(err) && err.kind === 'http' && err.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Lấy danh sách sản phẩm liên quan từ `GET /api/v1/products/{slug}/related?limit=...` (`1..6`).
 */
export async function fetchRelatedProducts(
  slug: string,
  limit = 3,
  options: ProductApiRequestOptions = {},
): Promise<CoffeeProduct[]> {
  const trimmedSlug = slug.trim();
  if (!trimmedSlug) return [];

  const safeLimit = Math.min(6, Math.max(1, Math.trunc(limit)));
  const activeClient = options.client ?? apiClient;
  const response = await activeClient.get<ProductOut[]>(
    `/products/${encodeURIComponent(trimmedSlug)}/related`,
    {
      query: { limit: safeLimit },
      signal: options.signal,
    },
  );
  return response.data.map(mapProductOutToCoffeeProduct);
}

/**
 * Tìm cặp sản phẩm và biến thể trong danh mục sản phẩm truyền vào (dùng cho Live Cart Hydration).
 */
export function findProductAndVariantInCatalog(
  catalog: readonly CoffeeProduct[],
  productId: number,
  variantId: number,
): { product: CoffeeProduct; variant: ProductVariant } | undefined {
  const product = catalog.find((item) => item.id === productId);
  if (!product) return undefined;
  const variant = product.variants.find((item) => item.id === variantId);
  if (!variant) return undefined;
  return { product, variant };
}

/**
 * Trả về các lựa chọn dạng hạt / độ xay của sản phẩm:
 * - Ưu tiên sử dụng TRỰC TIẾP `product.grindOptions` do Backend PostgreSQL trả về (không tự suy luận).
 * - Chỉ suy luận dự phòng khi dữ liệu kiểm thử cục bộ chưa có `grindOptions`.
 */
export function getGrindOptionsForProduct(product: CoffeeProduct): GrindOption[] {
  if (Array.isArray(product.grindOptions) && product.grindOptions.length > 0) {
    return product.grindOptions;
  }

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
 * và phương pháp pha phù hợp — bảo toàn 100% thuật toán và thứ tự tie-break đã nghiệm thu:
 * distance ASC → còn hàng trước hết hàng → product.id ASC.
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
  if (typeof product.lowestPrice === 'number' && Number.isFinite(product.lowestPrice)) {
    return product.lowestPrice;
  }
  const activeVariants = getActiveVariants(product);
  const pool = activeVariants.length > 0 ? activeVariants : product.variants;
  return Math.min(...pool.map((variant) => variant.price));
}

export function isProductOutOfStock(product: CoffeeProduct): boolean {
  if (typeof product.isOutOfStock === 'boolean') {
    return product.isOutOfStock;
  }
  const activeVariants = getActiveVariants(product);
  if (activeVariants.length === 0) return true;
  return activeVariants.every((variant) => variant.stockQuantity <= 0);
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)}₫`;
}

/* ---------------------------------------------------------------------------
 * Các hàm đồng bộ chỉ giữ cho giai đoạn chuyển tiếp 5A.2 (Order API chuyển ở 5A.3)
 * và kiểm thử đơn vị thuần trong `qa-verify.mjs`. Mọi trang Product UI đã gọi API thật.
 * ------------------------------------------------------------------------- */

function classifyProductBeanType(product: CoffeeProduct): BeanTypeFilter {
  if (product.beanCategory) return product.beanCategory;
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
    if (filters.origin !== 'all' && !product.originCodes.includes(filters.origin)) return false;
    if (filters.beanType !== 'all' && classifyProductBeanType(product) !== filters.beanType) {
      return false;
    }
    if (filters.format !== 'all' && product.format !== filters.format) return false;
    if (filters.roast !== 'all' && product.roastLevel !== filters.roast) return false;
    if (filters.brew !== 'all' && !product.recommendedBrews.includes(filters.brew)) return false;
    if (filters.stock === 'in_stock' && isProductOutOfStock(product)) return false;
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
  return findProductAndVariantInCatalog(MOCK_PRODUCTS, productId, variantId);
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
