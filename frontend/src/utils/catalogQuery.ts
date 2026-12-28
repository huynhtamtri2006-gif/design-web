import type {
  BeanTypeFilter,
  BrewMethodId,
  CatalogFilters,
  CatalogSortOption,
  CoffeeFormat,
  OriginCode,
  RoastLevel,
  StockFilter,
} from '../types/coffee';

const VALID_ORIGINS: readonly OriginCode[] = [
  'cau-dat',
  'buon-ma-thuot',
  'dak-lak',
  'son-la',
  'khe-sanh',
];

const VALID_BEAN_TYPES: readonly BeanTypeFilter[] = ['robusta', 'arabica', 'blend'];

const VALID_FORMATS: readonly CoffeeFormat[] = ['whole_bean', 'ground'];

const VALID_ROASTS: readonly RoastLevel[] = ['light', 'medium', 'dark'];

const VALID_BREWS: readonly BrewMethodId[] = ['phin', 'espresso', 'pour_over', 'cold_brew'];

const VALID_STOCKS: readonly StockFilter[] = ['all', 'in_stock'];

const VALID_SORTS: readonly CatalogSortOption[] = ['default', 'price_asc', 'price_desc'];

const KNOWN_PARAMS = new Set(['q', 'origin', 'bean', 'format', 'roast', 'brew', 'stock', 'sort']);

export const DEFAULT_CATALOG_FILTERS: CatalogFilters = {
  query: '',
  origin: 'all',
  beanType: 'all',
  format: 'all',
  roast: 'all',
  brew: 'all',
  stock: 'all',
  sort: 'default',
};

function isAllowed<T extends string>(value: string, allowed: readonly T[]): value is T {
  return (allowed as readonly string[]).includes(value);
}

export interface ParsedCatalogQuery {
  filters: CatalogFilters;
  invalidParams: string[];
}

/**
 * Đọc và kiểm tra tính hợp lệ toàn bộ URL query parameters cho trang Cửa hàng (/products).
 * Các tham số sai hoặc lạ được bỏ qua an toàn và báo lại qua `invalidParams` để hiển thị thông báo rõ ràng.
 */
export function parseCatalogSearchParams(searchParams: URLSearchParams): ParsedCatalogQuery {
  const invalidParams: string[] = [];

  for (const key of searchParams.keys()) {
    if (!KNOWN_PARAMS.has(key) && !invalidParams.includes(key)) {
      invalidParams.push(key);
    }
  }

  const rawQuery = searchParams.get('q');
  const query = rawQuery ? rawQuery.slice(0, 120) : '';

  const rawOrigin = searchParams.get('origin');
  let origin: OriginCode | 'all' = 'all';
  if (rawOrigin) {
    if (isAllowed(rawOrigin, VALID_ORIGINS)) {
      origin = rawOrigin;
    } else {
      invalidParams.push('origin');
    }
  }

  const rawBean = searchParams.get('bean');
  let beanType: BeanTypeFilter | 'all' = 'all';
  if (rawBean) {
    if (isAllowed(rawBean, VALID_BEAN_TYPES)) {
      beanType = rawBean;
    } else {
      invalidParams.push('bean');
    }
  }

  const rawFormat = searchParams.get('format');
  let format: CoffeeFormat | 'all' = 'all';
  if (rawFormat) {
    if (isAllowed(rawFormat, VALID_FORMATS)) {
      format = rawFormat;
    } else {
      invalidParams.push('format');
    }
  }

  const rawRoast = searchParams.get('roast');
  let roast: RoastLevel | 'all' = 'all';
  if (rawRoast) {
    if (isAllowed(rawRoast, VALID_ROASTS)) {
      roast = rawRoast;
    } else {
      invalidParams.push('roast');
    }
  }

  const rawBrew = searchParams.get('brew');
  let brew: BrewMethodId | 'all' = 'all';
  if (rawBrew) {
    if (isAllowed(rawBrew, VALID_BREWS)) {
      brew = rawBrew;
    } else {
      invalidParams.push('brew');
    }
  }

  const rawStock = searchParams.get('stock');
  let stock: StockFilter = 'all';
  if (rawStock) {
    if (isAllowed(rawStock, VALID_STOCKS)) {
      stock = rawStock;
    } else {
      invalidParams.push('stock');
    }
  }

  const rawSort = searchParams.get('sort');
  let sort: CatalogSortOption = 'default';
  if (rawSort) {
    if (isAllowed(rawSort, VALID_SORTS)) {
      sort = rawSort;
    } else {
      invalidParams.push('sort');
    }
  }

  return {
    filters: {
      query,
      origin,
      beanType,
      format,
      roast,
      brew,
      stock,
      sort,
    },
    invalidParams,
  };
}

/**
 * Chuyển trạng thái bộ lọc hiện tại về URLSearchParams gọn sạch (chỉ ghi giá trị khác mặc định).
 */
export function buildCatalogSearchParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  const trimmedQuery = filters.query.trim();

  if (trimmedQuery) params.set('q', trimmedQuery);
  if (filters.origin !== 'all') params.set('origin', filters.origin);
  if (filters.beanType !== 'all') params.set('bean', filters.beanType);
  if (filters.format !== 'all') params.set('format', filters.format);
  if (filters.roast !== 'all') params.set('roast', filters.roast);
  if (filters.brew !== 'all') params.set('brew', filters.brew);
  if (filters.stock === 'in_stock') params.set('stock', 'in_stock');
  if (filters.sort !== 'default') params.set('sort', filters.sort);

  return params;
}

export function countActiveCatalogFilters(filters: CatalogFilters): number {
  let count = 0;
  if (filters.origin !== 'all') count += 1;
  if (filters.beanType !== 'all') count += 1;
  if (filters.format !== 'all') count += 1;
  if (filters.roast !== 'all') count += 1;
  if (filters.brew !== 'all') count += 1;
  if (filters.stock === 'in_stock') count += 1;
  return count;
}
