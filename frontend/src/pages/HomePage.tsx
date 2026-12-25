import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandStorySection } from '../components/home/BrandStorySection';
import { FeaturedProductsSection } from '../components/home/FeaturedProductsSection';
import { HeroSection } from '../components/home/HeroSection';
import { OriginRegionsSection } from '../components/home/OriginRegionsSection';
import { Phin3DSection } from '../components/home/Phin3DSection';
import { TasteGuideSection } from '../components/home/TasteGuideSection';
import { useSiteLayoutContext } from '../components/layout/SiteLayout';
import {
  getCategories,
  getFeaturedProducts,
  getOriginRegions,
  getTasteGuides,
} from '../services/productService';
import type { CategorySlug, CoffeeProduct } from '../types/coffee';

function loadInitialProducts(category: CategorySlug | 'all', query: string): {
  items: CoffeeProduct[];
  error: string | null;
} {
  try {
    return {
      items: getFeaturedProducts({ category, query }),
      error: null,
    };
  } catch {
    return {
      items: [],
      error:
        'Không thể nạp dữ liệu sản phẩm lúc này. Vui lòng nhấn Thử lại hoặc tải lại trang.',
    };
  }
}

export function HomePage() {
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = useSiteLayoutContext();
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');

  const initialResult = useMemo(
    () => loadInitialProducts('all', searchQuery),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [products, setProducts] = useState<CoffeeProduct[]>(initialResult.items);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(initialResult.error);
  const isFirstRenderRef = useRef(true);

  const categories = useMemo(() => getCategories(), []);
  const regions = useMemo(() => getOriginRegions(), []);
  const tasteGuides = useMemo(() => getTasteGuides(), []);

  /**
   * Nạp danh sách sản phẩm trực tiếp qua lớp service (không tạo độ trễ giả).
   * Dữ liệu khởi tạo được nạp ngay từ lần render đầu để tránh lóe Empty state (N2)
   * và sẵn sàng chuyển sang async fetch FastAPI ở Giai đoạn 5.
   */
  const loadProducts = useCallback((category: CategorySlug | 'all', query: string) => {
    setIsLoadingProducts(true);
    setProductsError(null);
    const { items, error } = loadInitialProducts(category, query);
    setProducts(items);
    setProductsError(error);
    setIsLoadingProducts(false);
  }, []);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    loadProducts(selectedCategory, searchQuery);
  }, [loadProducts, selectedCategory, searchQuery]);

  function handleExploreProducts() {
    navigate('/#san-pham');
  }

  function handleClearSearch() {
    setSearchQuery('');
  }

  function handleResetFilters() {
    setSelectedCategory('all');
    setSearchQuery('');
  }

  function handleRetryProducts() {
    loadProducts(selectedCategory, searchQuery);
  }

  return (
    <>
      {/* 1. Hero Section */}
      <HeroSection onExploreProducts={handleExploreProducts} />

      {/* 2. Sản phẩm nổi bật kèm bộ lọc danh mục duy nhất (ưu tiên ngay sau Hero) */}
      <FeaturedProductsSection
        products={products}
        categories={categories}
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

      {/* 4. Khám phá phin cà phê 360° (Three.js nạp lười theo nhu cầu) */}
      <Phin3DSection />

      {/* 5. Vùng trồng cà phê Việt Nam (bố cục kể chuyện biên tập, không gộp vùng) */}
      <OriginRegionsSection regions={regions} />

      {/* 6. Hướng dẫn lựa chọn gu cà phê */}
      <TasteGuideSection guides={tasteGuides} />
    </>
  );
}
