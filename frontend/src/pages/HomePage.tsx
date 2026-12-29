import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BrandStorySection } from '../components/home/BrandStorySection';
import { FeaturedProductsSection } from '../components/home/FeaturedProductsSection';
import { HeroSection } from '../components/home/HeroSection';
import { OriginRegionsSection } from '../components/home/OriginRegionsSection';
import { TasteGuideSection } from '../components/home/TasteGuideSection';
import { useSiteLayoutContext } from '../components/layout/SiteLayout';
import { useCart } from '../context/CartContext';
import { isApiError } from '../services/apiClient';
import {
  fetchProducts,
  getOriginRegions,
  getTasteGuides,
} from '../services/productService';
import type { CategorySlug, CoffeeProduct } from '../types/coffee';

const HOME_SEARCH_DEBOUNCE_MS = 200;

export function HomePage() {
  const { searchQuery, setSearchQuery } = useSiteLayoutContext();
  const {
    catalogProducts,
    catalogCategories,
    catalogStatus,
    catalogError,
    catalogVersion,
    refreshCatalog,
  } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');
  const [filteredProducts, setFilteredProducts] = useState<CoffeeProduct[]>([]);
  const [isFilteringApi, setIsFilteringApi] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [filterRetryTick, setFilterRetryTick] = useState(0);

  const filterRequestIdRef = useRef(0);

  const regions = useMemo(() => getOriginRegions(), []);
  const tasteGuides = useMemo(() => getTasteGuides(), []);

  const trimmedQuery = searchQuery.trim();
  const isDefaultFeaturedView = selectedCategory === 'all' && trimmedQuery === '';

  const defaultFeaturedProducts = useMemo(
    () => catalogProducts.filter((product) => product.isFeatured),
    [catalogProducts],
  );

  // Khi người dùng lọc danh mục hoặc tìm kiếm trên Header -> gọi Product REST API với AbortController + requestId
  useEffect(() => {
    if (isDefaultFeaturedView) {
      filterRequestIdRef.current += 1;
      setIsFilteringApi(false);
      setFilterError(null);
      return undefined;
    }

    const controller = new AbortController();
    const requestId = ++filterRequestIdRef.current;
    const delayMs = trimmedQuery !== '' ? HOME_SEARCH_DEBOUNCE_MS : 0;

    setIsFilteringApi(true);
    setFilterError(null);

    const timer = window.setTimeout(() => {
      void fetchProducts(
        {
          category: selectedCategory,
          q: trimmedQuery || undefined,
          limit: 50,
        },
        { signal: controller.signal },
      )
        .then((result) => {
          if (requestId !== filterRequestIdRef.current) return;
          setFilteredProducts(result.items);
          setFilterError(null);
          setIsFilteringApi(false);
        })
        .catch((err: unknown) => {
          if (requestId !== filterRequestIdRef.current) return;
          if (isApiError(err) && err.isAborted) return;
          setFilteredProducts([]);
          setFilterError(
            isApiError(err)
              ? err.message
              : 'Không thể nạp dữ liệu sản phẩm lúc này. Vui lòng nhấn Thử lại hoặc tải lại trang.',
          );
          setIsFilteringApi(false);
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isDefaultFeaturedView, selectedCategory, trimmedQuery, catalogVersion, filterRetryTick]);

  const visibleProducts = isDefaultFeaturedView ? defaultFeaturedProducts : filteredProducts;
  const isCatalogPending = catalogStatus === 'loading' || catalogStatus === 'idle';
  const isLoadingProducts = isDefaultFeaturedView ? isCatalogPending : isFilteringApi;
  const productsError = isDefaultFeaturedView ? catalogError : filterError;

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, [setSearchQuery]);

  const handleResetFilters = useCallback(() => {
    setSelectedCategory('all');
    setSearchQuery('');
  }, [setSearchQuery]);

  const handleRetryProducts = useCallback(() => {
    if (isDefaultFeaturedView) {
      void refreshCatalog();
      return;
    }
    setFilterRetryTick((prev) => prev + 1);
  }, [isDefaultFeaturedView, refreshCatalog]);

  return (
    <>
      {/* 1. Hero Section */}
      <HeroSection />

      {/* 2. Sản phẩm nổi bật kèm bộ lọc danh mục duy nhất (nối Product REST API) */}
      <FeaturedProductsSection
        products={visibleProducts}
        categories={[...catalogCategories]}
        selectedCategory={selectedCategory}
        searchQuery={searchQuery}
        isLoading={isLoadingProducts}
        error={productsError}
        onSelectCategory={setSelectedCategory}
        onClearSearch={handleClearSearch}
        onResetFilters={handleResetFilters}
        onRetry={handleRetryProducts}
      />

      {/* 3. Câu chuyện TIỆM NGÀY XƯA */}
      <BrandStorySection />

      {/* 4. Vùng trồng cà phê Việt Nam (nội dung biên tập tĩnh) */}
      <OriginRegionsSection regions={regions} />

      {/* 5. Hướng dẫn lựa chọn gu cà phê (dữ liệu sản phẩm thật từ Product API + Manhattan) */}
      <TasteGuideSection
        guides={tasteGuides}
        products={catalogProducts}
        isLoading={isCatalogPending}
        error={catalogError}
        onRetry={() => void refreshCatalog()}
      />
    </>
  );
}
