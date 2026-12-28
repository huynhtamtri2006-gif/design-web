/**
 * Kiểu dữ liệu cốt lõi cho TIỆM NGÀY XƯA.
 * Cấu trúc được thiết kế khớp trước với bảng Database PostgreSQL ở Giai đoạn 4
 * (tách rõ Product và ProductVariant) để Giai đoạn 5 nối API không phải viết lại UI.
 */

export type RoastLevel = 'light' | 'medium' | 'dark';

export type SensoryScore = 1 | 2 | 3 | 4 | 5;

export interface TastePreferenceVector {
  acidity: SensoryScore;
  bitterness: SensoryScore;
  body: SensoryScore;
}

export type CoffeeFormat = 'whole_bean' | 'ground';

export type BrewMethodId = 'phin' | 'espresso' | 'pour_over' | 'cold_brew';

export type OriginRegionId = 'cau-dat' | 'buon-ma-thuot' | 'son-la' | 'khe-sanh';

export type OriginCode = OriginRegionId | 'dak-lak';

export type BeanTypeFilter = 'robusta' | 'arabica' | 'blend';

export type CatalogSortOption = 'default' | 'price_asc' | 'price_desc';

export type StockFilter = 'all' | 'in_stock';

export type GrindOptionId = 'whole_bean' | BrewMethodId;

export interface GrindOption {
  id: GrindOptionId;
  label: string;
  hint: string;
  isDefault?: boolean;
}

/** DTO chặt khớp 1:1 với `GrindOptionOut` trong `backend/app/schemas/product.py`. */
export interface GrindOptionOut {
  id: GrindOptionId;
  label: string;
  hint: string;
  isDefault: boolean;
}

/** DTO chặt khớp 1:1 với `HealthResponse` trong `backend/app/schemas/common.py`. */
export interface HealthResponseOut {
  status: 'ok' | 'error';
  database: 'connected' | 'unavailable';
}

export interface CatalogFilters {
  query: string;
  origin: OriginCode | 'all';
  beanType: BeanTypeFilter | 'all';
  format: CoffeeFormat | 'all';
  roast: RoastLevel | 'all';
  brew: BrewMethodId | 'all';
  stock: StockFilter;
  sort: CatalogSortOption;
}

export type CategorySlug =
  | 'ca-phe-hat'
  | 'rang-xay-pha-phin'
  | 'rang-xay-pha-may'
  | 'rang-xay-pour-over';

export interface CoffeeCategory {
  id: number;
  slug: CategorySlug;
  name: string;
  formatLabel: string;
  shortDescription: string;
  recommendedFor: string;
}

export interface ProductVariant {
  id: number;
  sku: string;
  weightGrams: 250 | 500 | 1000;
  price: number; // VND
  stockQuantity: number;
  isActive?: boolean;
}

/** DTO chặt khớp 1:1 với `ProductVariantOut` trong `backend/app/schemas/product.py`. */
export interface ProductVariantOut {
  id: number;
  sku: string;
  weightGrams: 250 | 500 | 1000;
  price: number;
  stockQuantity: number;
}

/** DTO chặt khớp 1:1 với `CategoryOut` trong `backend/app/schemas/product.py`. */
export type CategoryOut = CoffeeCategory;

/** DTO chặt khớp 1:1 với `ProductOut` trong `backend/app/schemas/product.py`. */
export interface ProductOut {
  id: number;
  slug: string;
  name: string;
  categorySlug: CategorySlug;
  format: CoffeeFormat;
  origin: string;
  originCodes: OriginCode[];
  beanCategory: BeanTypeFilter;
  beanType: string;
  processMethod: string;
  roastLevel: RoastLevel;
  roastLabel: string;
  acidityScore: SensoryScore;
  bitternessScore: SensoryScore;
  bodyScore: SensoryScore;
  flavorNotes: string[];
  recommendedBrews: BrewMethodId[];
  shortDescription: string;
  imageUrl: string;
  imageAlt: string;
  imageCaption: string;
  imageWidth: number;
  imageHeight: number;
  isFeatured: boolean;
  badgeText: string | null;
  lowestPrice: number;
  isOutOfStock: boolean;
  variants: ProductVariantOut[];
  grindOptions: GrindOptionOut[];
}

/** DTO chặt khớp 1:1 với `ProductListOut` trong `backend/app/schemas/product.py`. */
export interface ProductListOut {
  items: ProductOut[];
  total: number;
}

export interface CoffeeProduct {
  id: number;
  slug: string;
  name: string;
  categorySlug: CategorySlug;
  format: CoffeeFormat;
  origin: string;
  originCodes: OriginCode[];
  beanCategory?: BeanTypeFilter;
  beanType: string;
  processMethod: string;
  roastLevel: RoastLevel;
  roastLabel: string;
  acidityScore: SensoryScore;
  bitternessScore: SensoryScore;
  bodyScore: SensoryScore;
  flavorNotes: string[];
  recommendedBrews: BrewMethodId[];
  shortDescription: string;
  imageUrl: string;
  imageAlt: string;
  imageCaption: string;
  imageWidth: number;
  imageHeight: number;
  isFeatured: boolean;
  isActive?: boolean;
  badgeText?: string | null;
  lowestPrice?: number;
  isOutOfStock?: boolean;
  variants: ProductVariant[];
  grindOptions?: GrindOption[];
}

export interface CoffeeOriginRegion {
  id: OriginRegionId;
  regionName: string;
  province: string;
  signatureBeans: string;
  tastingCharacter: string;
  storyNote: string;
  imageUrl: string;
  imageAlt: string;
  imageCaption: string;
  imageWidth: number;
  imageHeight: number;
}

export interface TasteGuideProfile {
  id: BrewMethodId;
  title: string;
  subtitle: string;
  vesselNote: string;
  grindRecommendation: string;
  roastRecommendation: string;
  flavorSummary: string;
  acidity: SensoryScore;
  bitterness: SensoryScore;
  body: SensoryScore;
  recommendedProductSlug: string;
}

export interface TasteRecommendationCandidate {
  product: CoffeeProduct;
  distance: number;
  matchesBrew: boolean;
  isOutOfStock: boolean;
  lowestPrice: number;
}

export type TasteRecommendationReason =
  | 'matched'
  | 'no_brew_match'
  | 'empty_catalog'
  | 'invalid_input';

export interface TasteRecommendationResult {
  recommendation: TasteRecommendationCandidate | null;
  rankedCandidates: TasteRecommendationCandidate[];
  hasBrewMatch: boolean;
  reason: TasteRecommendationReason;
}
