import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDir = path.resolve(__dirname, '..');
const srcDir = path.join(frontendDir, 'src');
const distDir = path.join(frontendDir, 'dist');

function makeMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    key: (i) => Array.from(store.keys())[i] ?? null,
    removeItem: (k) => store.delete(k),
    setItem: (k, v) => store.set(k, String(v)),
  };
}

function collectFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, exts));
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

const tsxFiles = collectFiles(srcDir, ['.tsx']);
const tsFiles = collectFiles(srcDir, ['.ts', '.tsx']);
const styleFiles = collectFiles(srcDir, ['.css']);

// ============================================================================
// 1. STATIC HYGIENE, BRAND CONSISTENCY & ZERO-WEBGL CHECK
// ============================================================================
const hexMatches = [];
const anyMatches = [];
const jargonMatches = [];
const webglMatches = [];
const legacyImgMatches = [];

for (const file of tsxFiles) {
  const text = fs.readFileSync(file, 'utf8');
  if (/#[0-9a-fA-F]{3,8}\b/.test(text)) hexMatches.push(path.relative(frontendDir, file));
  if (/\b(WCAG|passe-partout|Phase 3[A-E]|Giai đoạn 3[A-E])\b/i.test(text)) {
    jargonMatches.push(path.relative(frontendDir, file));
  }
  if (/\/images\/[^\s"'`]+\.(?:jpg|jpeg|png)\b/i.test(text)) {
    legacyImgMatches.push(path.relative(frontendDir, file));
  }
}

for (const file of [...tsFiles, ...styleFiles]) {
  const text = fs.readFileSync(file, 'utf8');
  if (/\b(OrbitControls|RoomEnvironment|WebGLRenderer|Phin3DViewer|Phin3DSection)\b|from\s+['"]three/.test(text)) {
    webglMatches.push(path.relative(frontendDir, file));
  }
}

for (const file of tsFiles) {
  const text = fs.readFileSync(file, 'utf8');
  if (/:\s*any\b|<any>|as\s+any\b/.test(text)) anyMatches.push(path.relative(frontendDir, file));
}

assert.equal(hexMatches.length, 0, `Hardcoded hex in TSX: ${hexMatches.join(', ')}`);
assert.equal(anyMatches.length, 0, `TypeScript any found: ${anyMatches.join(', ')}`);
assert.equal(jargonMatches.length, 0, `Banned UI jargon found: ${jargonMatches.join(', ')}`);
assert.equal(webglMatches.length, 0, `WebGL/Three.js leftover found: ${webglMatches.join(', ')}`);
assert.equal(legacyImgMatches.length, 0, `Legacy JPG/PNG image ref found: ${legacyImgMatches.join(', ')}`);

// Phase 5A.2 check: runtime UI pages/components must NEVER import or call legacy sync MOCK_PRODUCTS catalog functions
const uiFiles = [
  ...collectFiles(path.join(srcDir, 'pages'), ['.ts', '.tsx']),
  ...collectFiles(path.join(srcDir, 'components'), ['.ts', '.tsx']),
];
const uiMockMatches = [];
for (const file of uiFiles) {
  const text = fs.readFileSync(file, 'utf8');
  if (
    /\b(MOCK_PRODUCTS|COFFEE_CATEGORIES|getAllProducts|getFeaturedProducts|getCategories|getProductBySlug|getRelatedProducts|getFilteredCatalogProducts|getProductAndVariantByIds)\b/.test(
      text,
    )
  ) {
    uiMockMatches.push(path.relative(frontendDir, file));
  }
}
assert.equal(
  uiMockMatches.length,
  0,
  `Runtime UI files must not use sync mock catalog functions: ${uiMockMatches.join(', ')}`,
);

// Font preservation check (Phase 4C.4.1 cancelled font change: keep Lora + Be Vietnam Pro)
const indexHtml = fs.readFileSync(path.join(frontendDir, 'index.html'), 'utf8');
const tokensCss = fs.readFileSync(path.join(srcDir, 'styles/design-tokens.css'), 'utf8');
assert.ok(indexHtml.includes('Lora') && indexHtml.includes('Be+Vietnam+Pro'), 'index.html must keep Lora and Be Vietnam Pro');
assert.ok(!indexHtml.includes('Playfair'), 'index.html must not load Playfair Display');
assert.ok(tokensCss.includes("'Lora'") && tokensCss.includes("'Be Vietnam Pro'"), 'design-tokens.css must keep Lora and Be Vietnam Pro');

// Brand storytelling sync check
const aboutSrc = fs.readFileSync(path.join(srcDir, 'pages/AboutPage.tsx'), 'utf8');
const storySrc = fs.readFileSync(path.join(srcDir, 'components/home/BrandStorySection.tsx'), 'utf8');
assert.ok(aboutSrc.includes('Có những hương thơm đưa ta trở về.'), 'AboutPage missing opening title');
assert.ok(aboutSrc.includes('Từ những điều giản dị'), 'AboutPage missing updated section heading');
assert.ok(aboutSrc.includes('Hương thơm của những ngày xưa'), 'AboutPage missing story theme');
assert.ok(storySrc.includes('Có những hương thơm đưa ta trở về.'), 'BrandStorySection must sync with AboutPage');

// ============================================================================
// 2. ROUTER UNIQUENESS & CODE SPLITTING ARCHITECTURE
// ============================================================================
const routerFiles = tsFiles.filter((file) =>
  /BrowserRouter|HashRouter|MemoryRouter|RouterProvider|<Router\b|createBrowserRouter/.test(
    fs.readFileSync(file, 'utf8'),
  ),
);
assert.equal(routerFiles.length, 1, `Expected exactly 1 Root Router file, got: ${routerFiles.join(', ')}`);
assert.ok(routerFiles[0].endsWith('main.tsx'), 'Root Router must reside exclusively in main.tsx');

const appSrc = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf8');
assert.ok(appSrc.includes("import { HomePage } from './pages/HomePage'"), 'HomePage must stay eager');
const lazyRoutesCount = (appSrc.match(/\blazy\(\(\) =>/g) ?? []).length;
assert.equal(lazyRoutesCount, 13, `Expected 13 React.lazy routes, got ${lazyRoutesCount}`);

const layoutSrc = fs.readFileSync(path.join(srcDir, 'components/layout/SiteLayout.tsx'), 'utf8');
assert.ok(layoutSrc.includes('<RouteErrorBoundary'), 'SiteLayout must wrap Outlet in RouteErrorBoundary');
assert.ok(layoutSrc.includes('<Suspense fallback={<RouteLoadingFallback'), 'SiteLayout must wrap Outlet in Suspense');

// ============================================================================
// 3. IMAGE & PRODUCTION BUNDLE INTEGRITY
// ============================================================================
const expectedWebps = [
  'hero-phin.webp',
  'story-roast.webp',
  'beans-robusta-bmt.webp',
  'beans-arabica-caudat.webp',
  'beans-blend-ngayxua.webp',
  'beans-arabica-khesanh.webp',
  'beans-arabica-sonla-light.webp',
  'beans-robusta-daklak-dark.webp',
  'beans-arabica-khesanh-medium.webp',
  'beans-blend-5050.webp',
  'region-caudat.webp',
  'region-bmt.webp',
  'region-sonla.webp',
  'region-khesanh.webp',
];
for (const img of expectedWebps) {
  assert.ok(fs.existsSync(path.join(frontendDir, 'public/images', img)), `Missing public image: ${img}`);
  if (fs.existsSync(path.join(distDir, 'images'))) {
    assert.ok(fs.existsSync(path.join(distDir, 'images', img)), `Missing dist image: ${img}`);
  }
}

assert.ok(fs.existsSync(path.join(distDir, 'assets')), 'dist/assets missing — run npm run build first');
const distAssets = fs.readdirSync(path.join(distDir, 'assets'));
const mainJsChunk = distAssets.find((f) => /^index-.*\.js$/.test(f));
assert.ok(mainJsChunk, 'Main index-*.js chunk missing in dist/assets');
assert.equal(
  distAssets.filter((f) => /Phin3D|three|webgl/i.test(f)).length,
  0,
  'Unexpected 3D/WebGL chunk present in dist/assets',
);

// ============================================================================
// 4. RUNTIME SSR RENDER ACROSS ALL STOREFRONT ROUTES & 404
// ============================================================================
const esbuild = await import(pathToFileURL(path.join(frontendDir, 'node_modules/esbuild/lib/main.js')).href);
const tmpBundle = path.join(os.tmpdir(), `tnx-qa-ssr-${Date.now()}.cjs`);

try {
  await esbuild.build({
    stdin: {
      contents: `
        import React from 'react';
        import { renderToString } from 'react-dom/server';
        import { MemoryRouter, Route, Routes } from 'react-router-dom';
        import App from './src/App';
        import { CartProvider } from './src/context/CartContext';
        import { SiteLayout } from './src/components/layout/SiteLayout';
        import { FeaturedProductsSection } from './src/components/home/FeaturedProductsSection';
        import { TasteGuideSection } from './src/components/home/TasteGuideSection';
        import { ProductCard } from './src/components/product/ProductCard';
        import {
          getAllProducts,
          getCategories,
          getTasteGuides,
        } from './src/services/productService';
        import { ProductsPage } from './src/pages/ProductsPage';
        import { ProductDetailPage } from './src/pages/ProductDetailPage';
        import { CartPage } from './src/pages/CartPage';
        import { CheckoutPage } from './src/pages/CheckoutPage';
        import { OrderConfirmationPage } from './src/pages/OrderConfirmationPage';
        import { AccountPage } from './src/pages/AccountPage';
        import { AuthPreviewPage } from './src/pages/AuthPreviewPage';
        import { AboutPage } from './src/pages/AboutPage';
        import { ContactPage } from './src/pages/ContactPage';
        import { ShippingPolicyPage } from './src/pages/ShippingPolicyPage';
        import { ReturnsPolicyPage } from './src/pages/ReturnsPolicyPage';
        import { ImageSourcesPage } from './src/pages/ImageSourcesPage';
        import { UpcomingPage } from './src/pages/UpcomingPage';

        export function renderAppHome() {
          return renderToString(
            React.createElement(MemoryRouter, { initialEntries: ['/'] }, React.createElement(App))
          );
        }

        export function renderLoadedHomeSections() {
          const sampleProducts = getAllProducts();
          const sampleCategories = getCategories();
          const featuredHtml = renderToString(
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/'] },
              React.createElement(FeaturedProductsSection, {
                products: sampleProducts,
                categories: sampleCategories,
                selectedCategory: 'all',
                searchQuery: '',
                isLoading: false,
                error: null,
                onSelectCategory: () => {},
                onClearSearch: () => {},
                onResetFilters: () => {},
                onRetry: () => {},
              }),
            ),
          );
          const tasteLoadedHtml = renderToString(
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/'] },
              React.createElement(TasteGuideSection, {
                guides: getTasteGuides(),
                products: sampleProducts,
              }),
            ),
          );
          const catalogCardHtml = renderToString(
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/products'] },
              React.createElement(ProductCard, {
                product: sampleProducts[0],
                showDetailCta: true,
              }),
            ),
          );
          return { featuredHtml, tasteLoadedHtml, catalogCardHtml };
        }

        export function renderTasteGuideNoBrewMatch() {
          return renderToString(
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/'] },
              React.createElement(TasteGuideSection, {
                guides: getTasteGuides(),
                products: [],
              }),
            ),
          );
        }

        export function renderRouteDirectly(url) {
          return renderToString(
            React.createElement(
              MemoryRouter,
              { initialEntries: [url] },
              React.createElement(
                CartProvider,
                null,
                React.createElement(
                  Routes,
                  null,
                  React.createElement(
                    Route,
                    { element: React.createElement(SiteLayout) },
                    React.createElement(Route, { path: '/products', element: React.createElement(ProductsPage) }),
                    React.createElement(Route, { path: '/products/:slug', element: React.createElement(ProductDetailPage) }),
                    React.createElement(Route, { path: '/cart', element: React.createElement(CartPage) }),
                    React.createElement(Route, { path: '/checkout', element: React.createElement(CheckoutPage) }),
                    React.createElement(Route, { path: '/order-confirmation/:orderCode', element: React.createElement(OrderConfirmationPage) }),
                    React.createElement(Route, { path: '/account', element: React.createElement(AccountPage) }),
                    React.createElement(Route, { path: '/login', element: React.createElement(AuthPreviewPage, { mode: 'login' }) }),
                    React.createElement(Route, { path: '/register', element: React.createElement(AuthPreviewPage, { mode: 'register' }) }),
                    React.createElement(Route, { path: '/about', element: React.createElement(AboutPage) }),
                    React.createElement(Route, { path: '/contact', element: React.createElement(ContactPage) }),
                    React.createElement(Route, { path: '/policies/shipping', element: React.createElement(ShippingPolicyPage) }),
                    React.createElement(Route, { path: '/policies/returns', element: React.createElement(ReturnsPolicyPage) }),
                    React.createElement(Route, { path: '/image-sources', element: React.createElement(ImageSourcesPage) }),
                    React.createElement(Route, {
                      path: '*',
                      element: React.createElement(UpcomingPage, {
                        isNotFound: true,
                        title: 'Không tìm thấy trang bạn yêu cầu',
                        phaseLabel: '404',
                        description: 'Đường dẫn này không tồn tại.',
                      }),
                    })
                  )
                )
              )
            )
          );
        }
      `,
      resolveDir: frontendDir,
      loader: 'tsx',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: tmpBundle,
    jsx: 'automatic',
  });

  const req = createRequire(import.meta.url);
  const {
    renderAppHome,
    renderLoadedHomeSections,
    renderRouteDirectly,
    renderTasteGuideNoBrewMatch,
  } = req(tmpBundle);

  const homeHtml = renderAppHome();
  assert.ok(homeHtml.includes('TIỆM NGÀY XƯA'));
  assert.ok(homeHtml.includes('MỘT CHÚT XƯA,'));
  assert.ok(homeHtml.includes('MỘT CHÚT THƠM.'));
  assert.ok(homeHtml.includes('Có những hương thơm đưa ta trở về.'));

  // Home SSR must show Loading Skeleton (no flash of Empty state before API loads)
  const homeFeaturedSsr = homeHtml.match(/<section id="san-pham"[\s\S]*?<\/section>/);
  assert.ok(homeFeaturedSsr, 'FeaturedProductsSection missing on HomePage');
  assert.ok(
    homeFeaturedSsr[0].includes('aria-busy="true"'),
    'HomePage FeaturedProductsSection must render loading skeleton on SSR before API resolves',
  );
  assert.ok(
    !homeFeaturedSsr[0].includes('Chưa có dòng cà phê nào khớp bộ lọc này'),
    'HomePage must not flash Empty state during SSR/initial load',
  );

  // Loaded component renders verify 4C.4.1 & 4C.4.3 DOM contracts with live catalog shape
  const { featuredHtml, tasteLoadedHtml, catalogCardHtml } = renderLoadedHomeSections();

  const tasteSectionMatch = tasteLoadedHtml.match(/<section id="chon-gu"[\s\S]*?<\/section>/);
  assert.ok(tasteSectionMatch, 'TasteGuideSection missing');
  const sliderMatches = tasteSectionMatch[0].match(/role="slider"/g) ?? [];
  assert.equal(sliderMatches.length, 3, 'TasteGuideSection must render 3 WAI-ARIA sliders (acidity, bitterness, body)');
  assert.ok(tasteSectionMatch[0].includes('aria-valuemin="1"'), 'Sliders must declare aria-valuemin=1');
  assert.ok(tasteSectionMatch[0].includes('aria-valuemax="5"'), 'Sliders must declare aria-valuemax=5');
  assert.ok(tasteSectionMatch[0].includes('Đặt lại khẩu vị'), 'TasteGuideSection must render reset button');
  assert.ok(tasteSectionMatch[0].includes('Còn hàng'), 'TasteGuideSection must display stock status');
  assert.ok(tasteSectionMatch[0].includes('href="/products/robusta-buon-ma-thuot-rang-moc"'), 'Default Phin must link to 101 detail page');
  assert.ok(tasteSectionMatch[0].includes('>Xem chi tiết<'), 'TasteGuideSection must retain Xem chi tiết link');

  const noMatchTasteHtml = renderTasteGuideNoBrewMatch();
  assert.ok(
    noMatchTasteHtml.includes('Chưa có dòng cà phê phù hợp với phương pháp pha này'),
    'TasteGuideSection must clearly notify when no product matches selected brew method',
  );

  // Phase 4C.4.1 UI & Navigation checks
  const headerMatch = homeHtml.match(/<header[\s\S]*?<\/header>/);
  assert.ok(headerMatch, 'Header markup missing on HomePage');
  assert.ok(headerMatch[0].includes('href="/about"'), 'Header Câu chuyện must link directly to /about');
  assert.ok(!headerMatch[0].includes('Vùng trồng'), 'Header must not include Vùng trồng link');
  assert.ok(!headerMatch[0].includes('Bản demo'), 'Header must not display Bản demo badge');

  const heroMatch = homeHtml.match(/<main[\s\S]*?<section[\s\S]*?<\/section>/);
  assert.ok(heroMatch, 'Hero section missing on HomePage');
  assert.ok(!heroMatch[0].includes('Khám phá sản phẩm'), 'Hero must not render Khám phá sản phẩm CTA');
  assert.ok(!heroMatch[0].includes('Tìm gu cà phê'), 'Hero must not render Tìm gu cà phê CTA');
  assert.ok(heroMatch[0].includes('CUỘN KHÁM PHÁ'), 'Hero must retain CUỘN KHÁM PHÁ scroll cue');

  assert.ok(!featuredHtml.includes('>Xem chi tiết<'), 'HomePage product cards must not render Xem chi tiết text');
  const robustaLinks = featuredHtml.match(/href="\/products\/robusta-buon-ma-thuot-rang-moc"/g) ?? [];
  assert.equal(
    robustaLinks.length,
    2,
    'HomePage product card must expose links on both image and product title',
  );
  assert.ok(catalogCardHtml.includes('>Xem chi tiết<'), 'Storefront /products & related cards must retain Xem chi tiết CTA');

  const originMatch = homeHtml.match(/<section id="vung-nguyen-lieu"[\s\S]*?<\/section>/);
  assert.ok(originMatch, 'OriginRegionsSection missing on HomePage');
  assert.ok(
    !originMatch[0].includes('Xem cà phê vùng'),
    'OriginRegionsSection must not render Xem cà phê vùng buttons',
  );

  // Async API routes (/products, /products/:slug) render clean non-mock loading shells on SSR;
  // full 8-product & 404 verification runs in Suite 7 (Phase 5A.2 async Product API tests).
  const routeExpectations = [
    ['/products', 'Cửa hàng cà phê rang mộc'],
    ['/products?origin=cau-dat&brew=pour_over&sort=price_asc', 'Đang tải danh sách sản phẩm cửa hàng'],
    ['/products?origin=dak-lak&roast=dark', 'Cửa hàng cà phê rang mộc'],
    ['/products/robusta-buon-ma-thuot-rang-moc', 'Đang tải chi tiết sản phẩm cà phê'],
    ['/products/arabica-son-la-rang-sang', 'Đang tải chi tiết sản phẩm cà phê'],
    ['/products/robusta-dak-lak-rang-dam', 'Đang tải chi tiết sản phẩm cà phê'],
    ['/products/arabica-khe-sanh-rang-vua', 'Đang tải chi tiết sản phẩm cà phê'],
    ['/products/robusta-arabica-blend-50-50', 'Đang tải chi tiết sản phẩm cà phê'],
    ['/products/khong-ton-tai-slug', 'Đang tải chi tiết sản phẩm cà phê'],
    ['/cart', 'Giỏ hàng của bạn'],
    ['/checkout', 'Đặt hàng mô phỏng'],
    ['/order-confirmation/TNX-DEMO-INVALID', 'Đang tải thông tin đơn hàng'],
    ['/account', 'Tài khoản &amp; Lịch sử đơn hàng'],
    ['/login', 'Đăng nhập tài khoản'],
    ['/register', 'Đăng ký tài khoản mới'],
    ['/about', 'Từ những điều giản dị'],
    ['/contact', 'Liên hệ TIỆM NGÀY XƯA'],
    ['/policies/shipping', 'Chính sách giao hàng'],
    ['/policies/returns', 'Chính sách đổi trả'],
    ['/image-sources', 'Nguồn ảnh &amp; ghi công bản quyền'],
    ['/duong-dan-khong-ton-tai', '404 · Không tìm thấy trang'],
  ];

  for (const [url, expectedText] of routeExpectations) {
    const html = renderRouteDirectly(url);
    assert.ok(html.includes(expectedText), `Route ${url} did not render expected text: ${expectedText}`);
    if (url === '/about') {
      assert.ok(html.includes('Xem cà phê vùng'), 'AboutPage must retain origin links');
    }
  }

  // ============================================================================
  // 5. BUSINESS LOGIC REGRESSION (CATALOG, CART, CHECKOUT, ACCOUNT)
  // ============================================================================
  const { createServer } = await import(
    pathToFileURL(path.join(frontendDir, 'node_modules/vite/dist/node/index.js')).href
  );
  const server = await createServer({
    root: frontendDir,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  });

  try {
    const productService = await server.ssrLoadModule('/src/services/productService.ts');
    const catalogQuery = await server.ssrLoadModule('/src/utils/catalogQuery.ts');
    const cartService = await server.ssrLoadModule('/src/services/cartService.ts');
    const orderService = await server.ssrLoadModule('/src/services/orderService.ts');

    const allProducts = productService.getAllProducts();
    assert.equal(allProducts.length, 8);
    assert.equal(
      allProducts.reduce((sum, p) => sum + p.variants.length, 0),
      18,
    );
    assert.equal(productService.getFeaturedProducts().length, 8);
    assert.equal(productService.getOriginRegions().length, 4);
    assert.equal(productService.getTasteGuides().length, 4);

    // Multi-criteria filtering + multi-origin + N9 + price sort + invalid query handling
    const filteredInStock = productService.getFilteredCatalogProducts({
      ...catalogQuery.DEFAULT_CATALOG_FILTERS,
      stock: 'in_stock',
      sort: 'price_desc',
    });
    assert.equal(filteredInStock.length, 7);
    assert.ok(
      productService.getLowestPrice(filteredInStock[0]) >=
        productService.getLowestPrice(filteredInStock[filteredInStock.length - 1]),
    );

    const dakLakProducts = productService.getFilteredCatalogProducts({
      ...catalogQuery.DEFAULT_CATALOG_FILTERS,
      origin: 'dak-lak',
    });
    assert.deepEqual(
      dakLakProducts.map((p) => p.id),
      [103, 106, 108],
    );

    const sonLaProducts = productService.getFilteredCatalogProducts({
      ...catalogQuery.DEFAULT_CATALOG_FILTERS,
      origin: 'son-la',
    });
    assert.deepEqual(
      sonLaProducts.map((p) => p.id),
      [103, 105, 108],
    );

    // Whole-bean grind options for new products (105..108)
    const blend50 = productService.getProductBySlug('robusta-arabica-blend-50-50');
    assert.ok(blend50);
    assert.deepEqual(
      productService.getGrindOptionsForProduct(blend50).map((g) => g.id),
      ['whole_bean', 'espresso', 'phin'],
    );

    // ========================================================================
    // 5B. PHASE 4C.4.3 — MANHATTAN TASTE RECOMMENDATION TESTS (ALL 14 CASES)
    // ========================================================================
    // (1) Exact Manhattan distance
    assert.equal(
      productService.calculateManhattanDistance(
        { acidity: 1, bitterness: 4, body: 5 },
        { acidity: 5, bitterness: 1, body: 2 },
      ),
      10,
    );
    // (2) Distance == 0 when identical
    assert.equal(
      productService.calculateManhattanDistance(
        { acidity: 2, bitterness: 3, body: 4 },
        { acidity: 2, bitterness: 3, body: 4 },
      ),
      0,
    );
    // (3) Maximum distance == 12
    assert.equal(
      productService.calculateManhattanDistance(
        { acidity: 1, bitterness: 1, body: 1 },
        { acidity: 5, bitterness: 5, body: 5 },
      ),
      12,
    );
    assert.equal(
      productService.calculateManhattanDistance(
        { acidity: 5, bitterness: 1, body: 5 },
        { acidity: 1, bitterness: 5, body: 1 },
      ),
      12,
    );

    // (4) Brew method matching & explicit no_brew_match (no silent fallback)
    const onlyPhinCatalog = allProducts.filter((p) => p.id === 106); // only supports phin
    const noColdBrew = productService.recommendCoffeeByTaste({
      brewMethod: 'cold_brew',
      taste: { acidity: 1, bitterness: 5, body: 5 },
      products: onlyPhinCatalog,
    });
    assert.equal(noColdBrew.reason, 'no_brew_match');
    assert.equal(noColdBrew.hasBrewMatch, false);
    assert.equal(noColdBrew.recommendation, null);

    // (5) Adjusting taste dynamically changes recommended product
    const phinDefault = productService.recommendCoffeeByTaste({
      brewMethod: 'phin',
      taste: { acidity: 1, bitterness: 4, body: 5 },
    });
    assert.equal(phinDefault.recommendation?.product.id, 101);
    assert.equal(phinDefault.recommendation?.distance, 0);

    const phinStrong = productService.recommendCoffeeByTaste({
      brewMethod: 'phin',
      taste: { acidity: 1, bitterness: 5, body: 5 },
    });
    assert.equal(phinStrong.recommendation?.product.id, 106);
    assert.equal(phinStrong.recommendation?.distance, 0);

    const pourOverBright = productService.recommendCoffeeByTaste({
      brewMethod: 'pour_over',
      taste: { acidity: 5, bitterness: 1, body: 2 },
    });
    assert.equal(pourOverBright.recommendation?.product.id, 105);
    assert.equal(pourOverBright.recommendation?.distance, 0);

    const pourOverBalanced = productService.recommendCoffeeByTaste({
      brewMethod: 'pour_over',
      taste: { acidity: 3, bitterness: 2, body: 3 },
    });
    assert.equal(pourOverBalanced.recommendation?.product.id, 107);
    assert.equal(pourOverBalanced.recommendation?.distance, 0);

    // Out-of-stock exact match (104) is returned with clear isOutOfStock=true
    const pourOverHoney = productService.recommendCoffeeByTaste({
      brewMethod: 'pour_over',
      taste: { acidity: 4, bitterness: 1, body: 3 },
    });
    assert.equal(pourOverHoney.recommendation?.product.id, 104);
    assert.equal(pourOverHoney.recommendation?.distance, 0);
    assert.equal(pourOverHoney.recommendation?.isOutOfStock, true);

    // (6) Equal sensory vector (103 vs 108 both (2,3,4), both in-stock) -> deterministic ID ASC
    const blendTie = productService.recommendCoffeeByTaste({
      brewMethod: 'espresso',
      taste: { acidity: 2, bitterness: 3, body: 4 },
    });
    assert.deepEqual(
      blendTie.rankedCandidates.slice(0, 2).map((c) => ({ id: c.product.id, d: c.distance })),
      [
        { id: 103, d: 0 },
        { id: 108, d: 0 },
      ],
    );
    assert.equal(blendTie.recommendation?.product.id, 103);

    // (7) Equal distance tie-breaker prefers in-stock over out-of-stock
    // On pour_over with (4,1,2): 104 (4,1,3 -> d=1, OOS) vs 105 (5,1,2 -> d=1, in-stock) -> 105 wins!
    const stockTiePourOver = productService.recommendCoffeeByTaste({
      brewMethod: 'pour_over',
      taste: { acidity: 4, bitterness: 1, body: 2 },
    });
    assert.equal(stockTiePourOver.recommendation?.product.id, 105);
    assert.equal(stockTiePourOver.recommendation?.distance, 1);
    assert.equal(stockTiePourOver.recommendation?.isOutOfStock, false);

    // Also verify if 103 becomes OOS in a cloned list, 108 beats 103 on (2,3,4)
    const cloned103Oos = allProducts.map((p) =>
      p.id === 103
        ? { ...p, variants: p.variants.map((v) => ({ ...v, stockQuantity: 0 })) }
        : p,
    );
    const stockTieBlend = productService.recommendCoffeeByTaste({
      brewMethod: 'espresso',
      taste: { acidity: 2, bitterness: 3, body: 4 },
      products: cloned103Oos,
    });
    assert.equal(stockTieBlend.recommendation?.product.id, 108);

    // (8) Inactive product & product with only inactive variants are excluded
    const withInactive = allProducts.map((p) => {
      if (p.id === 101) return { ...p, isActive: false };
      if (p.id === 106) {
        return { ...p, variants: p.variants.map((v) => ({ ...v, isActive: false })) };
      }
      return p;
    });
    const inactiveCheck = productService.recommendCoffeeByTaste({
      brewMethod: 'phin',
      taste: { acidity: 1, bitterness: 4, body: 5 },
      products: withInactive,
    });
    assert.equal(inactiveCheck.recommendation?.product.id, 103);
    assert.ok(inactiveCheck.rankedCandidates.every((c) => c.product.id !== 101 && c.product.id !== 106));

    // (9) Empty catalog
    const emptyRec = productService.recommendCoffeeByTaste({
      brewMethod: 'phin',
      taste: { acidity: 1, bitterness: 4, body: 5 },
      products: [],
    });
    assert.equal(emptyRec.reason, 'empty_catalog');
    assert.equal(emptyRec.recommendation, null);

    // (10) Invalid sensory values (input & corrupted product score)
    assert.throws(() =>
      productService.calculateManhattanDistance(
        { acidity: 0, bitterness: 3, body: 3 },
        { acidity: 2, bitterness: 3, body: 4 },
      ),
    );
    assert.throws(() =>
      productService.calculateManhattanDistance(
        { acidity: 2.5, bitterness: 3, body: 3 },
        { acidity: 2, bitterness: 3, body: 4 },
      ),
    );
    const invalidInputRec = productService.recommendCoffeeByTaste({
      brewMethod: 'phin',
      taste: { acidity: 6, bitterness: 3, body: 3 },
    });
    assert.equal(invalidInputRec.reason, 'invalid_input');
    assert.equal(invalidInputRec.recommendation, null);

    const withCorruptProduct = [
      { ...allProducts[0], acidityScore: 99 },
      ...allProducts.slice(1),
    ];
    const skipCorruptRec = productService.recommendCoffeeByTaste({
      brewMethod: 'phin',
      taste: { acidity: 1, bitterness: 4, body: 5 },
      products: withCorruptProduct,
    });
    assert.equal(skipCorruptRec.recommendation?.product.id, 106);

    // (11) Order independence: reversed array yields identical ranking
    const reversedTie = productService.recommendCoffeeByTaste({
      brewMethod: 'espresso',
      taste: { acidity: 2, bitterness: 3, body: 4 },
      products: [...allProducts].reverse(),
    });
    assert.deepEqual(
      reversedTie.rankedCandidates.map((c) => c.product.id),
      blendTie.rankedCandidates.map((c) => c.product.id),
    );

    // (12) Taste guide default profiles match valid brew methods & produce valid recommendations
    for (const guide of productService.getTasteGuides()) {
      const rec = productService.recommendCoffeeByTaste({
        brewMethod: guide.id,
        taste: { acidity: guide.acidity, bitterness: guide.bitterness, body: guide.body },
      });
      assert.equal(rec.reason, 'matched');
      assert.ok(rec.recommendation && rec.recommendation.product.recommendedBrews.includes(guide.id));
    }

    // (13) Exhaustive 5 x 5 x 5 x 4 = 500 combinations verification (Phase 4C.4.4)
    const allBrewMethods = ['phin', 'espresso', 'pour_over', 'cold_brew'];
    const reversedCatalog = [...allProducts].reverse();
    let totalTasteCombos = 0;
    const winnerDistribution = {};
    const brewWinnerDistribution = {};

    for (const brewMethod of allBrewMethods) {
      brewWinnerDistribution[brewMethod] = {};
      const eligibleForBrew = allProducts.filter(
        (p) => p.isActive !== false && p.recommendedBrews.includes(brewMethod),
      );
      for (let acidity = 1; acidity <= 5; acidity += 1) {
        for (let bitterness = 1; bitterness <= 5; bitterness += 1) {
          for (let body = 1; body <= 5; body += 1) {
            totalTasteCombos += 1;
            const taste = { acidity, bitterness, body };
            const forward = productService.recommendCoffeeByTaste({
              brewMethod,
              taste,
              products: allProducts,
            });
            const backward = productService.recommendCoffeeByTaste({
              brewMethod,
              taste,
              products: reversedCatalog,
            });

            assert.equal(forward.reason, 'matched');
            assert.ok(forward.recommendation);
            const winner = forward.recommendation;

            // Distance bounds [0, 12] & brew match
            assert.ok(Number.isInteger(winner.distance) && winner.distance >= 0 && winner.distance <= 12);
            assert.ok(winner.product.recommendedBrews.includes(brewMethod));

            // Order independence across all 500 combinations
            assert.deepEqual(
              backward.rankedCandidates.map((c) => c.product.id),
              forward.rankedCandidates.map((c) => c.product.id),
            );

            // Brute-force optimality verification (d ASC -> in-stock -> id ASC)
            const expectedRanked = eligibleForBrew
              .map((p) => ({
                id: p.id,
                d:
                  Math.abs(acidity - p.acidityScore) +
                  Math.abs(bitterness - p.bitternessScore) +
                  Math.abs(body - p.bodyScore),
                oos: productService.isProductOutOfStock(p),
              }))
              .sort((a, b) => a.d - b.d || Number(a.oos) - Number(b.oos) || a.id - b.id);

            assert.equal(winner.product.id, expectedRanked[0].id);
            assert.equal(winner.distance, expectedRanked[0].d);

            const idKey = String(winner.product.id);
            winnerDistribution[idKey] = (winnerDistribution[idKey] ?? 0) + 1;
            brewWinnerDistribution[brewMethod][idKey] =
              (brewWinnerDistribution[brewMethod][idKey] ?? 0) + 1;
          }
        }
      }
    }
    assert.equal(totalTasteCombos, 500);

    const parsedInvalid = catalogQuery.parseCatalogSearchParams(
      new URLSearchParams('origin=bad&roast=burnt&brew=phin&sort=price_asc'),
    );
    assert.equal(parsedInvalid.filters.origin, 'all');
    assert.equal(parsedInvalid.filters.roast, 'all');
    assert.equal(parsedInvalid.filters.brew, 'phin');
    assert.equal(parsedInvalid.invalidParams.length, 2);

    // Cart accumulate, split grind, cross-grind stock cap, OOS block, corrupted storage recovery
    const robusta = allProducts.find(
      (p) => !productService.isProductOutOfStock(p) && productService.getGrindOptionsForProduct(p).length >= 2,
    );
    const oosProduct = allProducts.find((p) => productService.isProductOutOfStock(p));
    assert.ok(robusta && oosProduct);
    const [grind1, grind2] = productService.getGrindOptionsForProduct(robusta);
    const variant0 = robusta.variants[0];

    const step1 = cartService.addToCartState([], {
      productId: robusta.id,
      variantId: variant0.id,
      grindId: grind1.id,
      quantity: 2,
    });
    const step2 = cartService.addToCartState(step1.items, {
      productId: robusta.id,
      variantId: variant0.id,
      grindId: grind1.id,
      quantity: 1,
    });
    assert.equal(step2.items.length, 1);
    assert.equal(step2.items[0].quantity, 3);

    const step3 = cartService.addToCartState(step2.items, {
      productId: robusta.id,
      variantId: variant0.id,
      grindId: grind2.id,
      quantity: 2,
    });
    assert.equal(step3.items.length, 2);

    // Cross-grind stock cap
    const overStock = cartService.addToCartState(step3.items, {
      productId: robusta.id,
      variantId: variant0.id,
      grindId: grind2.id,
      quantity: variant0.stockQuantity,
    });
    assert.equal(overStock.result.ok, false);

    // Out-of-stock block
    const oosAttempt = cartService.addToCartState(step3.items, {
      productId: oosProduct.id,
      variantId: oosProduct.variants[0].id,
      grindId: 'pour_over',
      quantity: 1,
    });
    assert.equal(oosAttempt.result.ok, false);

    const mem = makeMemoryStorage();
    cartService.saveCartToStorage(step3.items, mem);
    const reloaded = cartService.loadCartFromStorage(mem);
    const totals = cartService.getCartTotals(reloaded.resolvedItems);
    assert.equal(totals.totalItems, 5);
    assert.equal(totals.totalAmount, variant0.price * 5);

    mem.setItem(cartService.CART_STORAGE_KEY, '{corrupt');
    const recoveredCart = cartService.loadCartFromStorage(mem);
    assert.equal(recoveredCart.storedItems.length, 0);
    assert.ok(recoveredCart.notices.length > 0);
    cartService.saveCartToStorage(step3.items, mem);

    // Checkout demo form validation (client-only UX; PII never leaves browser)
    const badForm = orderService.validateCheckoutForm({
      ...orderService.EMPTY_CHECKOUT_FORM,
      phone: '123',
      email: 'bad-email',
    });
    assert.equal(badForm.valid, false);
    assert.equal(badForm.firstErrorField, 'fullName');
    assert.ok(badForm.errors.phone && badForm.errors.email);

    const goodForm = orderService.validateCheckoutForm(orderService.SAMPLE_DEMO_CHECKOUT_FORM);
    assert.equal(goodForm.valid, true);
    assert.equal(goodForm.firstErrorField, null);

    // ========================================================================
    // 6. PHASE 5A.1 — API CLIENT, GUEST TOKEN CSPRNG & EDITORIAL CONTENT SPLIT
    // ========================================================================
    const apiClientMod = await server.ssrLoadModule('/src/services/apiClient.ts');
    const guestSessionMod = await server.ssrLoadModule('/src/services/guestSessionService.ts');
    const editorialMod = await server.ssrLoadModule('/src/data/editorialContent.ts');
    const mockProductsMod = await server.ssrLoadModule('/src/data/mockProducts.ts');

    let phase5a1Checks = 0;

    // 6.1 Editorial content split preserves exact data & re-export compatibility
    assert.equal(editorialMod.COFFEE_ORIGIN_REGIONS.length, 4);
    assert.equal(editorialMod.TASTE_GUIDE_PROFILES.length, 4);
    assert.strictEqual(mockProductsMod.COFFEE_ORIGIN_REGIONS, editorialMod.COFFEE_ORIGIN_REGIONS);
    assert.strictEqual(mockProductsMod.TASTE_GUIDE_PROFILES, editorialMod.TASTE_GUIDE_PROFILES);
    phase5a1Checks += 1;

    // 6.2 Base URL normalization & query parameters
    assert.equal(apiClientMod.resolveApiBaseUrl('http://127.0.0.1:8000/'), 'http://127.0.0.1:8000');
    assert.equal(apiClientMod.resolveApiBaseUrl('http://127.0.0.1:8001/api/v1/'), 'http://127.0.0.1:8001');
    assert.equal(
      apiClientMod.buildApiUrl(
        '/products',
        { origin: 'cau-dat', q: 'cà phê', featured: true, empty: '', skipNull: null, skipUndef: undefined },
        'http://127.0.0.1:8001/api/v1/',
      ),
      'http://127.0.0.1:8001/api/v1/products?origin=cau-dat&q=c%C3%A0+ph%C3%AA&featured=true',
    );
    assert.equal(
      apiClientMod.buildApiUrl('/api/v1/health', undefined, 'http://127.0.0.1:8000'),
      'http://127.0.0.1:8000/api/v1/health',
    );
    for (const badBase of ['', 'not-a-url', 'javascript:alert(1)', 'http://user:pass@127.0.0.1:8000', 'http://127.0.0.1:8000?a=1']) {
      assert.throws(
        () => apiClientMod.resolveApiBaseUrl(badBase),
        (err) => apiClientMod.isApiError(err) && err.kind === 'config',
      );
    }
    assert.throws(
      () => apiClientMod.buildApiUrl('https://evil.example/steal', undefined, 'http://127.0.0.1:8000'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'config',
    );
    phase5a1Checks += 1;

    // 6.3 GET, POST, DELETE success + Retry-After / Idempotent-Replayed headers
    const capturedCalls = [];
    const okFetch = async (url, init) => {
      capturedCalls.push({ url: String(url), method: init?.method, headers: init?.headers, body: init?.body });
      if (init?.method === 'GET') {
        return new Response(JSON.stringify({ status: 'ok', database: 'connected' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (init?.method === 'POST') {
        return new Response(JSON.stringify({ order: { orderCode: 'TNX-DEMO-20261228-ABCD1234' }, replayed: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Idempotent-Replayed': 'true' },
        });
      }
      return new Response(JSON.stringify({ deletedCount: 2 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };
    const testClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: okFetch,
    });
    const getRes = await testClient.get('/health');
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.status, 'ok');
    assert.equal(getRes.idempotentReplayed, false);

    const postRes = await testClient.post(
      '/orders',
      { items: [{ variantId: 1011, grindCode: 'phin', quantity: 1 }], paymentMethod: 'cod_simulated' },
      { headers: { 'X-Guest-Token': 'a'.repeat(64), 'Idempotency-Key': '12345678-1234-4123-8123-123456789012' } },
    );
    assert.equal(postRes.status, 200);
    assert.equal(postRes.idempotentReplayed, true);
    assert.equal(postRes.data.replayed, true);

    const delRes = await testClient.delete('/orders', {
      headers: { 'X-Guest-Token': 'a'.repeat(64) },
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.deletedCount, 2);
    assert.equal(capturedCalls.length, 3);
    phase5a1Checks += 1;

    // 6.4 Empty response & non-JSON / malformed JSON handling
    const emptyClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () => new Response(null, { status: 204 }),
    });
    await assert.rejects(
      () => emptyClient.get('/products'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'parse',
    );
    const allowedEmpty = await emptyClient.delete('/orders', { allowEmptyResponse: true });
    assert.equal(allowedEmpty.status, 204);
    assert.equal(allowedEmpty.data, undefined);

    const empty200Client = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () => new Response('', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    });
    await assert.rejects(
      () => empty200Client.get('/products'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'parse',
    );

    const htmlClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () => new Response('<html>bad gateway</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
    });
    await assert.rejects(
      () => htmlClient.get('/products'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'parse',
    );

    const brokenJsonClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () => new Response('{broken', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    });
    await assert.rejects(
      () => brokenJsonClient.get('/products'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'parse',
    );
    phase5a1Checks += 1;

    // 6.5 Timeout vs Caller AbortSignal vs Network failure (no mock fallback, no auto retry on POST/DELETE)
    const hangingFetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Aborted', 'AbortError')),
          { once: true },
        );
      });
    const timeoutClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: hangingFetch,
      defaultGetTimeoutMs: 25,
    });
    await assert.rejects(
      () => timeoutClient.get('/products'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'timeout' && err.isTimeout && !err.isAborted,
    );

    const callerAbortController = new AbortController();
    const abortClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: hangingFetch,
      defaultGetTimeoutMs: 5000,
    });
    const pendingReq = abortClient.get('/products', { signal: callerAbortController.signal });
    callerAbortController.abort();
    await assert.rejects(
      () => pendingReq,
      (err) => apiClientMod.isApiError(err) && err.kind === 'aborted' && err.isAborted && !err.isTimeout,
    );

    let postAttempts = 0;
    let deleteAttempts = 0;
    const failingNetClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async (_url, init) => {
        if (init?.method === 'POST') postAttempts += 1;
        if (init?.method === 'DELETE') deleteAttempts += 1;
        throw new TypeError('Failed to fetch');
      },
    });
    await assert.rejects(
      () => failingNetClient.post('/orders', { items: [], paymentMethod: 'cod_simulated' }),
      (err) => apiClientMod.isApiError(err) && err.kind === 'network' && err.isNetworkError,
    );
    await assert.rejects(
      () => failingNetClient.delete('/orders'),
      (err) => apiClientMod.isApiError(err) && err.kind === 'network' && err.isNetworkError,
    );
    assert.equal(postAttempts, 1, 'POST must never auto-retry on network failure');
    assert.equal(deleteAttempts, 1, 'DELETE must never auto-retry on network failure');
    phase5a1Checks += 1;

    // 6.6 HTTP 401/404/409/413/422/429/503 mapping + no token/secret reflection + 409 nuance
    const httpErrorScenarios = [
      { status: 401, body: { detail: 'X-Guest-Token=deadbeef invalid' }, headers: {}, expectNotContain: 'deadbeef' },
      { status: 404, body: { detail: 'Không tìm thấy đơn hàng mô phỏng bạn yêu cầu.' }, headers: {}, expectContain: 'Không tìm thấy' },
      { status: 409, body: { detail: 'Khóa chống trùng lặp (Idempotency-Key) đã được sử dụng cho một nội dung đơn hàng khác.' }, headers: {}, expectContain: 'xung đột' },
      { status: 409, body: {}, headers: {}, expectNotContain: 'hết hàng' },
      { status: 413, body: { detail: 'Payload too large' }, headers: {}, expectContain: 'dung lượng' },
      { status: 422, body: { detail: [{ loc: ['body', 'quantity'], msg: 'Số lượng phải từ 1 đến 20' }] }, headers: {}, expectContain: 'Số lượng' },
      { status: 429, body: { detail: 'Too many requests' }, headers: { 'Retry-After': '45' }, expectContain: '45 giây', expectRetryAfter: 45 },
      { status: 503, body: { detail: 'FATAL postgresql://tnx_app:secret@127.0.0.1' }, headers: {}, expectNotContain: 'postgresql' },
    ];
    for (const sc of httpErrorScenarios) {
      let mutCalls = 0;
      const errClient = apiClientMod.createApiClient({
        baseUrl: 'http://127.0.0.1:8001',
        fetchImpl: async () => {
          mutCalls += 1;
          return new Response(JSON.stringify(sc.body), {
            status: sc.status,
            headers: { 'Content-Type': 'application/json', ...sc.headers },
          });
        },
      });
      await assert.rejects(
        () => errClient.post('/orders', { items: [], paymentMethod: 'cod_simulated' }),
        (err) => {
          assert.ok(apiClientMod.isApiError(err));
          assert.equal(err.kind, 'http');
          assert.equal(err.status, sc.status);
          if (sc.expectRetryAfter !== undefined) {
            assert.equal(err.retryAfterSeconds, sc.expectRetryAfter);
          }
          if (sc.expectContain && sc.status !== 409) {
            assert.ok(err.message.includes(sc.expectContain), `Expected "${sc.expectContain}" in "${err.message}"`);
          }
          if (sc.status === 409 && sc.body.detail) {
            // 409 idempotency conflict (with safe Vietnamese message or sanitized fallback) must NOT be mislabeled as out-of-stock
            assert.ok(!err.message.toLowerCase().includes('hết hàng'), `409 idempotency must not claim out-of-stock: ${err.message}`);
          }
          if (sc.expectNotContain) {
            assert.ok(!err.message.toLowerCase().includes(sc.expectNotContain.toLowerCase()));
          }
          return true;
        },
      );
      assert.equal(mutCalls, 1, `POST must not auto-retry on HTTP ${sc.status}`);
    }
    phase5a1Checks += 1;

    // 6.7 Guest Token CSPRNG: 64 hex, persistence, invalid replacement, unavailable storage, SSR, zero leaks
    const guestMemA = makeMemoryStorage();
    const guestMemB = makeMemoryStorage();
    const tokenA1 = guestSessionMod.getOrCreateGuestToken({ storage: guestMemA });
    const tokenA2 = guestSessionMod.getOrCreateGuestToken({ storage: guestMemA });
    const tokenB1 = guestSessionMod.getOrCreateGuestToken({ storage: guestMemB });

    assert.ok(guestSessionMod.isValidGuestToken(tokenA1));
    assert.equal(tokenA1.length, 64);
    assert.match(tokenA1, /^[0-9a-f]{64}$/);
    assert.equal(tokenA2, tokenA1, 'Valid guest token must be reused across calls/reloads');
    assert.notEqual(tokenA1, tokenB1, 'Two distinct sessions must receive distinct CSPRNG tokens');
    assert.equal(guestMemA.getItem(guestSessionMod.GUEST_TOKEN_STORAGE_KEY), tokenA1);

    // Invalid stored token is replaced cleanly
    const badRawToken = 'INVALID_SECRET_TOKEN_XYZ_123';
    guestMemA.setItem(guestSessionMod.GUEST_TOKEN_STORAGE_KEY, badRawToken);
    assert.equal(guestSessionMod.readStoredGuestToken(guestMemA), null);
    const replacedToken = guestSessionMod.getOrCreateGuestToken({ storage: guestMemA });
    assert.ok(guestSessionMod.isValidGuestToken(replacedToken));
    assert.notEqual(replacedToken, badRawToken);

    // Unavailable or throwing LocalStorage -> explicit GuestSessionError (no ephemeral per-request token)
    const brokenStorage = {
      getItem: () => {
        throw new Error('QuotaExceededError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    assert.throws(
      () => guestSessionMod.getOrCreateGuestToken({ storage: brokenStorage }),
      (err) =>
        guestSessionMod.isGuestSessionError(err) &&
        err.code === 'storage_unavailable' &&
        !err.message.includes(replacedToken),
    );
    assert.throws(
      () => guestSessionMod.getOrCreateGuestToken({ storage: null }),
      (err) => guestSessionMod.isGuestSessionError(err) && err.code === 'storage_unavailable',
    );

    // Unavailable Web Crypto -> explicit GuestSessionError (no Math.random fallback)
    const emptyMem = makeMemoryStorage();
    assert.throws(
      () => guestSessionMod.getOrCreateGuestToken({ storage: emptyMem, crypto: null }),
      (err) => guestSessionMod.isGuestSessionError(err) && err.code === 'crypto_unavailable',
    );

    // SSR (no window): readStoredGuestToken returns null safely; getOrCreateGuestToken throws ssr_unavailable
    assert.equal(typeof window, 'undefined');
    assert.equal(guestSessionMod.readStoredGuestToken(), null);
    assert.throws(
      () => guestSessionMod.getOrCreateGuestToken(),
      (err) => guestSessionMod.isGuestSessionError(err) && err.code === 'ssr_unavailable',
    );
    phase5a1Checks += 1;

    // ========================================================================
    // 7. PHASE 5A.2 — PRODUCT API, TASTE GUIDE & LIVE CART HYDRATION
    // ========================================================================
    let phase5a2Checks = 0;

    // Build faithful FastAPI ProductOut[] fixture mirroring PostgreSQL 8 products / 18 variants
    const mockApiCategories = mockProductsMod.COFFEE_CATEGORIES.map((c, idx) => ({
      id: idx + 1,
      slug: c.slug,
      name: c.name,
      shortDescription: c.shortDescription,
      recommendedFor: c.recommendedFor,
    }));

    const mockApiProducts = allProducts.map((p) => {
      const grinds = productService.getGrindOptionsForProduct(p).map((g, idx) => ({
        id: g.id,
        label: g.label,
        hint: g.hint,
        isDefault: idx === 0,
      }));
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        categorySlug: p.categorySlug,
        format: p.format,
        origin: p.origin,
        originCodes: [...p.originCodes],
        beanCategory:
          p.beanType.toLowerCase().includes('phối trộn')
            ? 'blend'
            : p.beanType.toLowerCase().includes('arabica')
              ? 'arabica'
              : 'robusta',
        beanType: p.beanType,
        processMethod: p.processMethod,
        roastLevel: p.roastLevel,
        roastLabel: p.roastLabel,
        acidityScore: p.acidityScore,
        bitternessScore: p.bitternessScore,
        bodyScore: p.bodyScore,
        flavorNotes: [...p.flavorNotes],
        recommendedBrews: [...p.recommendedBrews],
        shortDescription: p.shortDescription,
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        imageCaption: p.imageCaption,
        imageWidth: p.imageWidth,
        imageHeight: p.imageHeight,
        isFeatured: p.isFeatured,
        badgeText: p.badgeText ?? null,
        lowestPrice: productService.getLowestPrice(p),
        isOutOfStock: productService.isProductOutOfStock(p),
        variants: p.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          weightGrams: v.weightGrams,
          price: v.price,
          stockQuantity: v.stockQuantity,
        })),
        grindOptions: grinds,
      };
    });

    const seenProductUrls = [];
    const productApiFetch = async (url, init) => {
      const parsedUrl = new URL(String(url));
      seenProductUrls.push(parsedUrl.pathname + parsedUrl.search);

      if (init?.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      if (parsedUrl.pathname === '/api/v1/categories') {
        return new Response(JSON.stringify(mockApiCategories), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (parsedUrl.pathname === '/api/v1/products') {
        const sp = parsedUrl.searchParams;
        const limit = Number(sp.get('limit') ?? '20');
        const offset = Number(sp.get('offset') ?? '0');
        let list = [...mockApiProducts];

        const q = (sp.get('q') ?? '').trim().toLowerCase();
        if (q) {
          list = list.filter((item) =>
            [item.name, item.origin, item.beanType, item.shortDescription, ...item.flavorNotes]
              .join(' ')
              .toLowerCase()
              .includes(q),
          );
        }
        const origin = sp.get('origin');
        if (origin) list = list.filter((item) => item.originCodes.includes(origin));
        const bean = sp.get('bean');
        if (bean) list = list.filter((item) => item.beanCategory === bean);
        const format = sp.get('format');
        if (format) list = list.filter((item) => item.format === format);
        const roast = sp.get('roast');
        if (roast) list = list.filter((item) => item.roastLevel === roast);
        const brew = sp.get('brew');
        if (brew) list = list.filter((item) => item.recommendedBrews.includes(brew));
        if (sp.get('stock') === 'in_stock') {
          list = list.filter((item) => !item.isOutOfStock);
        }
        const category = sp.get('category');
        if (category) list = list.filter((item) => item.categorySlug === category);
        const sort = sp.get('sort');
        if (sort === 'price_asc') list.sort((a, b) => a.lowestPrice - b.lowestPrice || a.id - b.id);
        if (sort === 'price_desc') list.sort((a, b) => b.lowestPrice - a.lowestPrice || a.id - b.id);

        return new Response(
          JSON.stringify({
            items: list.slice(offset, offset + limit),
            total: list.length,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      const relatedMatch = parsedUrl.pathname.match(/^\/api\/v1\/products\/([^/]+)\/related$/);
      if (relatedMatch) {
        const slug = decodeURIComponent(relatedMatch[1]);
        const exists = mockApiProducts.find((item) => item.slug === slug);
        if (!exists) {
          return new Response(JSON.stringify({ detail: 'Không tìm thấy sản phẩm.' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        const limit = Number(parsedUrl.searchParams.get('limit') ?? '3');
        const related = mockApiProducts.filter((item) => item.slug !== slug).slice(0, limit);
        return new Response(JSON.stringify(related), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const detailMatch = parsedUrl.pathname.match(/^\/api\/v1\/products\/([^/]+)$/);
      if (detailMatch) {
        const slug = decodeURIComponent(detailMatch[1]);
        const found = mockApiProducts.find((item) => item.slug === slug);
        if (!found) {
          return new Response(JSON.stringify({ detail: 'Không tìm thấy dòng cà phê bạn yêu cầu.' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify(found), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ detail: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const mockApiClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      fetchImpl: productApiFetch,
    });

    // 7.1 Categories API (4 categories)
    const apiCategories = await productService.fetchCategories({ client: mockApiClient });
    assert.equal(apiCategories.length, 4);
    assert.deepEqual(
      apiCategories.map((c) => c.slug),
      ['ca-phe-hat', 'rang-xay-pha-phin', 'rang-xay-pha-may', 'rang-xay-pour-over'],
    );
    phase5a2Checks += 1;

    // 7.2 Pagination-safe fetchAllActiveProducts (8 products, 18 variants, static /images/*.webp preserved)
    const pagedCatalog = await productService.fetchAllActiveProducts({
      client: mockApiClient,
      pageSize: 3,
    });
    assert.equal(pagedCatalog.total, 8);
    assert.equal(pagedCatalog.items.length, 8);
    assert.equal(
      pagedCatalog.items.reduce((sum, p) => sum + p.variants.length, 0),
      18,
    );
    assert.ok(
      pagedCatalog.items.every((p) => p.imageUrl.startsWith('/images/') && !p.imageUrl.includes('127.0.0.1')),
      'Static Frontend /images/*.webp paths must never be prefixed with VITE_API_BASE_URL',
    );
    phase5a2Checks += 1;

    // 7.3 Vietnamese search, 6 filters, category, and price sorting via API query params
    const vnSearch = await productService.fetchProducts(
      { q: 'Cầu Đất', origin: 'cau-dat', bean: 'arabica', format: 'whole_bean', roast: 'medium', brew: 'pour_over', stock: 'in_stock', sort: 'price_asc' },
      { client: mockApiClient },
    );
    assert.equal(vnSearch.total, 1);
    assert.equal(vnSearch.items[0].slug, 'arabica-cau-dat-da-lat');

    const sortedDesc = await productService.fetchProducts(
      { sort: 'price_desc', limit: 50 },
      { client: mockApiClient },
    );
    assert.equal(sortedDesc.total, 8);
    assert.ok(
      productService.getLowestPrice(sortedDesc.items[0]) >=
        productService.getLowestPrice(sortedDesc.items[sortedDesc.items.length - 1]),
    );
    phase5a2Checks += 1;

    // 7.4 Product detail + related + 404 vs network error (no mock fallback) + Backend grindOptions direct trust
    const detail101 = await productService.fetchProductBySlug('robusta-buon-ma-thuot-rang-moc', {
      client: mockApiClient,
    });
    assert.ok(detail101);
    assert.equal(detail101.id, 101);
    assert.ok(Array.isArray(detail101.grindOptions) && detail101.grindOptions.length > 0);

    // Custom Backend grindOptions must be returned verbatim without local re-inference
    const customGrindProduct = {
      ...detail101,
      grindOptions: [
        { id: 'cold_brew', label: 'Xay thô riêng từ Backend', hint: 'Chỉ dùng từ API', isDefault: true },
      ],
    };
    assert.deepEqual(
      productService.getGrindOptionsForProduct(customGrindProduct).map((g) => g.label),
      ['Xay thô riêng từ Backend'],
    );

    const related101 = await productService.fetchRelatedProducts('robusta-buon-ma-thuot-rang-moc', 3, {
      client: mockApiClient,
    });
    assert.equal(related101.length, 3);
    assert.ok(related101.every((item) => item.slug !== 'robusta-buon-ma-thuot-rang-moc'));

    const notFoundProduct = await productService.fetchProductBySlug('khong-ton-tai-slug', {
      client: mockApiClient,
    });
    assert.equal(notFoundProduct, null, 'HTTP 404 must return null');

    const offlineApiClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    });
    await assert.rejects(
      () => productService.fetchProducts({}, { client: offlineApiClient }),
      (err) => apiClientMod.isApiError(err) && err.kind === 'network',
    );
    await assert.rejects(
      () => productService.fetchProductBySlug('robusta-buon-ma-thuot-rang-moc', { client: offlineApiClient }),
      (err) => apiClientMod.isApiError(err) && err.kind === 'network',
    );
    phase5a2Checks += 1;

    // 7.5 Race condition guard via AbortController
    const raceController = new AbortController();
    const slowRaceClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      fetchImpl: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    });
    const staleSearch = productService.fetchProducts({ q: 'old' }, { client: slowRaceClient, signal: raceController.signal });
    raceController.abort();
    await assert.rejects(
      () => staleSearch,
      (err) => apiClientMod.isApiError(err) && err.isAborted,
    );
    phase5a2Checks += 1;

    // 7.6 Taste Guide 500/500 Manhattan verification directly on API-mapped ProductOut[] catalog
    let apiTasteCombos = 0;
    for (const brewMethod of allBrewMethods) {
      for (let acidity = 1; acidity <= 5; acidity += 1) {
        for (let bitterness = 1; bitterness <= 5; bitterness += 1) {
          for (let body = 1; body <= 5; body += 1) {
            apiTasteCombos += 1;
            const taste = { acidity, bitterness, body };
            const fromApi = productService.recommendCoffeeByTaste({
              brewMethod,
              taste,
              products: pagedCatalog.items,
            });
            const fromBaseline = productService.recommendCoffeeByTaste({
              brewMethod,
              taste,
              products: allProducts,
            });
            assert.equal(fromApi.reason, 'matched');
            assert.equal(fromApi.recommendation?.product.id, fromBaseline.recommendation?.product.id);
            assert.equal(fromApi.recommendation?.distance, fromBaseline.recommendation?.distance);
          }
        }
      }
    }
    assert.equal(apiTasteCombos, 500);
    phase5a2Checks += 1;

    // 7.7 Live Cart Hydration: persistence, price change, out-of-stock, unavailable, stock cap, offline preservation
    const liveMem = makeMemoryStorage();
    const apiCatalog = pagedCatalog.items;
    const p101 = apiCatalog.find((p) => p.id === 101);
    const p102 = apiCatalog.find((p) => p.id === 102);
    assert.ok(p101 && p102);

    const addedA = cartService.addToCartState(
      [],
      {
        productId: p101.id,
        variantId: p101.variants[0].id,
        grindId: p101.grindOptions[0].id,
        quantity: 3,
      },
      apiCatalog,
    );
    assert.equal(addedA.result.ok, true);
    const addedB = cartService.addToCartState(
      addedA.items,
      {
        productId: p102.id,
        variantId: p102.variants[0].id,
        grindId: p102.grindOptions[0].id,
        quantity: 2,
      },
      apiCatalog,
    );
    assert.equal(addedB.result.ok, true);
    cartService.saveCartToStorage(addedB.items, liveMem);

    // When Backend is offline/loading, readRawCartFromStorage preserves stored items untouched (NEVER wipes cart!)
    const rawWhileOffline = cartService.readRawCartFromStorage(liveMem);
    assert.equal(rawWhileOffline.storedItems.length, 2);
    assert.equal(rawWhileOffline.storedItems[0].quantity, 3);
    assert.equal(rawWhileOffline.storedItems[1].quantity, 2);

    // Mutated Backend catalog: p101 price +10.000₫ & stock drops to 2; p102 goes out of stock (0)
    const mutatedBackendCatalog = apiCatalog.map((p) => {
      if (p.id === 101) {
        return {
          ...p,
          variants: p.variants.map((v, idx) =>
            idx === 0 ? { ...v, price: v.price + 10000, stockQuantity: 2 } : v,
          ),
        };
      }
      if (p.id === 102) {
        return {
          ...p,
          isOutOfStock: true,
          variants: p.variants.map((v) => ({ ...v, stockQuantity: 0 })),
        };
      }
      return p;
    });

    const hydratedChanged = cartService.hydrateCartItems(
      [
        ...rawWhileOffline.storedItems,
        {
          productId: 9999,
          variantId: 99999,
          grindId: 'phin',
          weightGrams: 250,
          quantity: 1,
        },
      ],
      mutatedBackendCatalog,
    );
    assert.equal(hydratedChanged.resolvedItems.length, 1);
    assert.equal(hydratedChanged.resolvedItems[0].quantity, 2, 'Quantity must clamp to new Backend stock');
    assert.equal(
      hydratedChanged.resolvedItems[0].unitPrice,
      p101.variants[0].price + 10000,
      'Unit price must strictly use latest Backend price',
    );
    assert.equal(
      hydratedChanged.resolvedItems[0].lineTotal,
      (p101.variants[0].price + 10000) * 2,
    );
    const noticeTypes = new Set(hydratedChanged.notices.map((n) => n.type));
    assert.ok(noticeTypes.has('price_changed'), 'Must emit price_changed notice');
    assert.ok(noticeTypes.has('adjusted_stock'), 'Must emit adjusted_stock notice');
    assert.ok(noticeTypes.has('removed_out_of_stock'), 'Must emit removed_out_of_stock notice');
    assert.ok(noticeTypes.has('removed_unavailable'), 'Must emit removed_unavailable notice');
    phase5a2Checks += 1;

    // ========================================================================
    // 8. PHASE 5A.3 — ORDER REST API, IDEMPOTENCY & GUEST ORDER HISTORY (15 CASES)
    // ========================================================================
    let phase5a3Checks = 0;

    // Stateful in-memory Order API simulator mirroring FastAPI Backend behavior accurately
    const serverStockByVariant = new Map();
    const serverPriceByVariant = new Map();
    const variantMetaById = new Map();
    for (const p of pagedCatalog.items) {
      for (const v of p.variants) {
        serverStockByVariant.set(v.id, v.stockQuantity);
        // Simulate Backend price differing by +5000 VND from stale client price to verify Backend pricing
        serverPriceByVariant.set(v.id, v.price + 5000);
        variantMetaById.set(v.id, { product: p, variant: v });
      }
    }

    const serverOrders = []; // { guestToken, idempotencyKey, signature, order }
    let orderSeq = 1;
    let simulateDropAfterCommit = false;
    let forcedOrderError = null; // { status, detail, retryAfter }
    const observedOrderRequests = [];

    const orderApiFetch = async (url, init) => {
      const parsedUrl = new URL(String(url));
      const method = (init?.method ?? 'GET').toUpperCase();
      const headers = new Headers(init?.headers);
      const guestToken = headers.get('X-Guest-Token') ?? '';
      const idempKey = headers.get('Idempotency-Key') ?? '';

      observedOrderRequests.push({
        url: String(url),
        method,
        guestToken,
        idempKey,
        rawBody: typeof init?.body === 'string' ? init.body : null,
      });

      // Security check: Guest Token must NEVER appear in URL
      assert.ok(!parsedUrl.search.includes(guestToken || '___never___'), 'X-Guest-Token must never appear in URL');
      if (!/^[0-9a-f]{64}$/.test(guestToken)) {
        return new Response(JSON.stringify({ detail: 'Thiếu hoặc sai X-Guest-Token.' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (forcedOrderError) {
        const errSpec = forcedOrderError;
        forcedOrderError = null;
        if (errSpec.networkDrop) {
          throw new TypeError('Failed to fetch');
        }
        return new Response(JSON.stringify({ detail: errSpec.detail }), {
          status: errSpec.status,
          headers: {
            'Content-Type': 'application/json',
            ...(errSpec.retryAfter ? { 'Retry-After': String(errSpec.retryAfter) } : {}),
          },
        });
      }

      // POST /api/v1/orders
      if (method === 'POST' && parsedUrl.pathname === '/api/v1/orders') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        const allowedKeys = new Set(['items', 'paymentMethod']);
        assert.ok(Object.keys(body).every((k) => allowedKeys.has(k)), 'POST /orders body must contain ONLY items & paymentMethod');
        assert.equal(body.paymentMethod, 'cod_simulated');
        for (const line of body.items) {
          assert.deepEqual(Object.keys(line).sort(), ['grindCode', 'quantity', 'variantId']);
        }
        const signature = orderService.computeOrderPayloadSignature(body);

        const existing = serverOrders.find(
          (row) => row.guestToken === guestToken && row.idempotencyKey === idempKey,
        );
        if (existing) {
          if (existing.signature === signature) {
            return new Response(JSON.stringify({ order: existing.order, replayed: true }), {
              status: 200,
              headers: { 'Content-Type': 'application/json', 'Idempotent-Replayed': 'true' },
            });
          }
          return new Response(
            JSON.stringify({
              detail:
                'Khóa chống trùng lặp (Idempotency-Key) đã được sử dụng cho một nội dung đơn hàng khác.',
            }),
            { status: 409, headers: { 'Content-Type': 'application/json' } },
          );
        }

        // Verify stock
        const neededByVariant = new Map();
        for (const line of body.items) {
          neededByVariant.set(
            line.variantId,
            (neededByVariant.get(line.variantId) ?? 0) + line.quantity,
          );
        }
        for (const [vid, needed] of neededByVariant.entries()) {
          const avail = serverStockByVariant.get(vid) ?? 0;
          if (avail < needed) {
            return new Response(
              JSON.stringify({
                detail: `Tổng số lượng đặt vượt quá tồn kho mẫu hiện có (${avail} gói).`,
              }),
              { status: 409, headers: { 'Content-Type': 'application/json' } },
            );
          }
        }

        // Deduct stock atomically
        for (const [vid, needed] of neededByVariant.entries()) {
          serverStockByVariant.set(vid, (serverStockByVariant.get(vid) ?? 0) - needed);
        }

        const snapshots = body.items.map((line) => {
          const meta = variantMetaById.get(line.variantId);
          assert.ok(meta);
          const unitPrice = serverPriceByVariant.get(line.variantId);
          const grind = meta.product.grindOptions.find((g) => g.id === line.grindCode) ?? {
            id: line.grindCode,
            label: line.grindCode,
          };
          return {
            productId: meta.product.id,
            productSlug: meta.product.slug,
            productName: meta.product.name,
            variantId: meta.variant.id,
            sku: meta.variant.sku,
            weightGrams: meta.variant.weightGrams,
            grindId: line.grindCode,
            grindLabel: grind.label,
            quantity: line.quantity,
            unitPrice,
            lineTotal: unitPrice * line.quantity,
          };
        });
        const subtotalAmount = snapshots.reduce((s, x) => s + x.lineTotal, 0);
        const totalItems = snapshots.reduce((s, x) => s + x.quantity, 0);
        const orderCode = `TNX-DEMO-20261229-TEST000${orderSeq++}`;
        const createdOrder = {
          orderCode,
          isSimulated: true,
          status: 'cho_xac_nhan_demo',
          statusLabel: 'Chờ xác nhận (mô phỏng)',
          paymentMethod: 'cod_simulated',
          paymentMethodLabel: 'COD — Thanh toán khi nhận hàng (mô phỏng)',
          createdAt: new Date(Date.UTC(2026, 11, 29, 5, orderSeq, 0)).toISOString(),
          items: snapshots,
          totalItems,
          subtotalAmount,
          shippingFee: 0,
          totalAmount: subtotalAmount,
          shippingNote: 'Chưa tính phí giao hàng trong bản mô phỏng.',
        };

        serverOrders.push({ guestToken, idempotencyKey: idempKey, signature, order: createdOrder });

        // Simulate response lost AFTER DB commit!
        if (simulateDropAfterCommit) {
          simulateDropAfterCommit = false;
          throw new TypeError('Failed to fetch (simulated response lost after commit)');
        }

        return new Response(JSON.stringify({ order: createdOrder, replayed: false }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // GET /api/v1/orders
      if (method === 'GET' && parsedUrl.pathname === '/api/v1/orders') {
        const q = (parsedUrl.searchParams.get('q') ?? '').trim().toLowerCase();
        const st = parsedUrl.searchParams.get('status');
        const sort = parsedUrl.searchParams.get('sort') ?? 'newest';
        let list = serverOrders
          .filter((row) => row.guestToken === guestToken)
          .map((row) => row.order);
        if (q) list = list.filter((o) => o.orderCode.toLowerCase().includes(q));
        if (st) list = list.filter((o) => o.status === st);
        list.sort((a, b) =>
          sort === 'oldest'
            ? a.createdAt.localeCompare(b.createdAt)
            : b.createdAt.localeCompare(a.createdAt),
        );
        return new Response(JSON.stringify({ items: list, total: list.length }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // GET /api/v1/orders/{order_code}
      const orderDetailMatch = parsedUrl.pathname.match(/^\/api\/v1\/orders\/([^/]+)$/);
      if (method === 'GET' && orderDetailMatch) {
        const code = decodeURIComponent(orderDetailMatch[1]);
        const found = serverOrders.find(
          (row) => row.guestToken === guestToken && row.order.orderCode === code,
        );
        if (!found) {
          return new Response(JSON.stringify({ detail: 'Không tìm thấy đơn hàng mô phỏng bạn yêu cầu.' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify(found.order), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // DELETE /api/v1/orders (no stock refund)
      if (method === 'DELETE' && parsedUrl.pathname === '/api/v1/orders') {
        let deletedCount = 0;
        for (let i = serverOrders.length - 1; i >= 0; i -= 1) {
          if (serverOrders[i].guestToken === guestToken) {
            serverOrders.splice(i, 1);
            deletedCount += 1;
          }
        }
        return new Response(JSON.stringify({ deletedCount }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ detail: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const orderApiClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: orderApiFetch,
    });

    const guestStorageA = makeMemoryStorage();
    const guestStorageB = makeMemoryStorage();

    // Seed an old legacy local demo order in storageA to verify it is NEVER treated as Backend order
    guestStorageA.setItem('tnx_demo_orders_v1', JSON.stringify([{ orderCode: 'TNX-DEMO-OLD-LOCAL' }]));

    const v1011 = p101.variants[0];
    const v1021 = p102.variants[0];
    const initialStock1011 = serverStockByVariant.get(v1011.id);

    const cartForOrder1 = [
      {
        productId: p101.id,
        variantId: v1011.id,
        grindId: 'phin',
        weightGrams: v1011.weightGrams,
        quantity: 2,
        lastObservedUnitPrice: v1011.price,
      },
    ];

    // 8.1 Create order successfully (201 Created), total computed strictly by Backend (+5000 VND/pack), zero PII
    const res1 = await orderService.submitOrder(
      { cartItems: cartForOrder1 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(res1.ok, true);
    assert.equal(res1.replayed, false);
    assert.equal(res1.order.totalAmount, (v1011.price + 5000) * 2);
    assert.equal(res1.order.subtotalAmount, (v1011.price + 5000) * 2);
    assert.equal(res1.order.shippingFee, 0);
    assert.equal(orderService.readPendingOrderIntent(guestStorageA), null);
    assert.equal(serverStockByVariant.get(v1011.id), initialStock1011 - 2);
    // Verify POST body contained zero PII and zero price fields
    const firstPostBody = observedOrderRequests.find((r) => r.method === 'POST')?.rawBody ?? '';
    assert.ok(!firstPostBody.includes('price') && !firstPostBody.includes('fullName') && !firstPostBody.includes('phone'));
    phase5a3Checks += 1;

    // 8.2 Selective cart subtraction preserves newly added items while removing only confirmed items
    const cartWithNewItemAddedMidFlight = [
      ...cartForOrder1,
      {
        productId: p102.id,
        variantId: v1021.id,
        grindId: 'whole_bean',
        weightGrams: v1021.weightGrams,
        quantity: 1,
      },
    ];
    const remainingCart = cartService.subtractOrderedItemsFromCartState(
      cartWithNewItemAddedMidFlight,
      res1.submittedItems,
    );
    assert.equal(remainingCart.length, 1);
    assert.equal(remainingCart[0].variantId, v1021.id);
    assert.equal(remainingCart[0].quantity, 1);
    phase5a3Checks += 1;

    // 8.3 Lost response AFTER DB commit + reload recovery + Idempotency-Key replay (200 OK, no duplicate order!)
    const cartForOrder2 = [
      {
        productId: p101.id,
        variantId: v1011.id,
        grindId: 'phin',
        weightGrams: v1011.weightGrams,
        quantity: 1,
      },
    ];
    simulateDropAfterCommit = true;
    const lostRes = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(lostRes.ok, false);
    assert.equal(lostRes.kind, 'uncertain_outcome');
    // Pending order persisted in localStorage (survives reload!) with zero PII
    const recoveredPending = orderService.readPendingOrderIntent(guestStorageA);
    assert.ok(recoveredPending);
    assert.equal(recoveredPending.status, 'uncertain');
    assert.equal(orderService.hasUncertainPendingOrder(guestStorageA), true);
    const pendingRawJson = guestStorageA.getItem(orderService.PENDING_ORDER_STORAGE_KEY) ?? '';
    assert.ok(!pendingRawJson.includes(guestSessionMod.readStoredGuestToken(guestStorageA)));
    assert.ok(!pendingRawJson.includes('fullName') && !pendingRawJson.includes('phone'));

    // Changing cart while uncertain pending exists -> MUST block new order & preserve pending key!
    const blockedNewOrder = await orderService.submitOrder(
      {
        cartItems: [
          {
            productId: p102.id,
            variantId: v1021.id,
            grindId: 'whole_bean',
            weightGrams: v1021.weightGrams,
            quantity: 1,
          },
        ],
      },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(blockedNewOrder.ok, false);
    assert.equal(blockedNewOrder.kind, 'pending_conflict');
    assert.equal(
      orderService.readPendingOrderIntent(guestStorageA)?.idempotencyKey,
      recoveredPending.idempotencyKey,
    );

    // DELETE /api/v1/orders MUST be blocked while uncertain pending exists!
    await assert.rejects(
      () => orderService.deleteGuestOrders({ client: orderApiClient, storage: guestStorageA }),
      (err) => apiClientMod.isApiError(err) && err.kind === 'config',
    );

    // Replay pending order -> reuses EXACT same Idempotency-Key -> Backend returns 200 OK replay, stock NOT deducted twice!
    const stockBeforeReplay = serverStockByVariant.get(v1011.id);
    const replayedRes = await orderService.retryPendingOrder({
      client: orderApiClient,
      storage: guestStorageA,
    });
    assert.equal(replayedRes.ok, true);
    assert.equal(replayedRes.replayed, true);
    assert.equal(serverStockByVariant.get(v1011.id), stockBeforeReplay, 'Replay must NOT deduct stock twice');
    assert.equal(orderService.readPendingOrderIntent(guestStorageA), null);
    const lastTwoPosts = observedOrderRequests.filter((r) => r.method === 'POST').slice(-2);
    assert.equal(lastTwoPosts[0].idempKey, lastTwoPosts[1].idempKey, 'Retry/replay must preserve exact Idempotency-Key');
    assert.equal(lastTwoPosts[0].guestToken, lastTwoPosts[1].guestToken, 'Retry/replay must preserve exact X-Guest-Token');
    phase5a3Checks += 1;

    // 8.4 Error classification: 409 stock vs 409 idempotency conflict, 401, 413, 422, 429 Retry-After, 503
    forcedOrderError = {
      status: 409,
      detail: 'Tổng số lượng đặt vượt quá tồn kho mẫu hiện có (1 gói).',
    };
    const errStock = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(errStock.ok, false);
    assert.equal(errStock.kind, 'insufficient_stock');
    assert.equal(errStock.shouldRefreshCatalog, true);
    assert.equal(orderService.readPendingOrderIntent(guestStorageA), null);

    forcedOrderError = {
      status: 409,
      detail: 'Khóa chống trùng lặp (Idempotency-Key) đã được sử dụng cho một nội dung đơn hàng khác.',
    };
    const errConflict = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(errConflict.ok, false);
    assert.equal(errConflict.kind, 'idempotency_conflict');
    assert.equal(orderService.readPendingOrderIntent(guestStorageA), null);

    forcedOrderError = { status: 429, detail: 'Too many requests', retryAfter: 35 };
    const err429 = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(err429.ok, false);
    assert.equal(err429.kind, 'rate_limited');
    assert.equal(err429.retryAfterSeconds, 35);
    assert.ok(err429.message.includes('35 giây'));
    // 429 keeps retryable_uncommitted key so retrying same payload reuses key without blocking DELETE
    const pending429 = orderService.readPendingOrderIntent(guestStorageA);
    assert.equal(pending429?.status, 'retryable_uncommitted');
    assert.equal(orderService.hasUncertainPendingOrder(guestStorageA), false);

    forcedOrderError = { status: 413, detail: 'Body too large' };
    const err413 = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(err413.ok, false);
    assert.equal(err413.kind, 'payload_too_large');

    forcedOrderError = { status: 422, detail: 'Độ xay không phù hợp với sản phẩm.' };
    const err422 = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(err422.ok, false);
    assert.equal(err422.kind, 'unprocessable_order');

    forcedOrderError = { status: 401, detail: 'Invalid token' };
    const err401 = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(err401.ok, false);
    assert.equal(err401.kind, 'invalid_guest_token');

    forcedOrderError = { status: 503, detail: 'Service unavailable' };
    const err503 = await orderService.submitOrder(
      { cartItems: cartForOrder2 },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(err503.ok, false);
    assert.equal(err503.kind, 'uncertain_outcome');
    // Clear synthetic 503 pending before testing GET/DELETE below
    orderService.clearPendingOrderIntent(guestStorageA);
    phase5a3Checks += 1;

    // 8.5 Order confirmation reload (GET /orders/{code}), 404 unknown code, and Anti-IDOR across guests A vs B
    const fetchedOrder1 = await orderService.fetchOrderByCode(res1.order.orderCode, {
      client: orderApiClient,
      storage: guestStorageA,
    });
    assert.ok(fetchedOrder1);
    assert.equal(fetchedOrder1.orderCode, res1.order.orderCode);
    assert.equal(fetchedOrder1.totalAmount, res1.order.totalAmount);

    const unknownOrder = await orderService.fetchOrderByCode('TNX-DEMO-NO-SUCH-CODE', {
      client: orderApiClient,
      storage: guestStorageA,
    });
    assert.equal(unknownOrder, null);

    // Guest B cannot see Guest A's order (Anti-IDOR -> 404 -> null)
    const idorAttempt = await orderService.fetchOrderByCode(res1.order.orderCode, {
      client: orderApiClient,
      storage: guestStorageB,
    });
    assert.equal(idorAttempt, null, 'Guest B must receive null (404) for Guest A order');
    const guestBList = await orderService.fetchOrders({}, { client: orderApiClient, storage: guestStorageB });
    assert.equal(guestBList.total, 0);
    phase5a3Checks += 1;

    // 8.6 Order history list, search, status filter, sort & ignoring legacy tnx_demo_orders_v1
    const listAllA = await orderService.fetchOrders(
      { sort: 'newest' },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(listAllA.total, 2);
    assert.ok(listAllA.items.every((o) => o.orderCode !== 'TNX-DEMO-OLD-LOCAL'));
    assert.equal(listAllA.items[0].orderCode, replayedRes.order.orderCode);

    const listOldestA = await orderService.fetchOrders(
      { sort: 'oldest' },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(listOldestA.items[0].orderCode, res1.order.orderCode);

    const listFilteredA = await orderService.fetchOrders(
      { query: res1.order.orderCode, status: 'cho_xac_nhan_demo', sort: 'newest' },
      { client: orderApiClient, storage: guestStorageA },
    );
    assert.equal(listFilteredA.total, 1);
    assert.equal(listFilteredA.items[0].orderCode, res1.order.orderCode);
    phase5a3Checks += 1;

    // 8.7 DELETE /api/v1/orders deletes Guest A history ONLY, preserves cart, does NOT refund stock
    cartService.saveCartToStorage(cartForOrder1, guestStorageA);
    const stockBeforeDelete = serverStockByVariant.get(v1011.id);
    // Guest B deleting does not affect Guest A
    const delB = await orderService.deleteGuestOrders({
      client: orderApiClient,
      storage: guestStorageB,
    });
    assert.equal(delB.deletedCount, 0);
    assert.equal(
      (await orderService.fetchOrders({}, { client: orderApiClient, storage: guestStorageA })).total,
      2,
    );

    const delA = await orderService.deleteGuestOrders({
      client: orderApiClient,
      storage: guestStorageA,
    });
    assert.equal(delA.deletedCount, 2);
    assert.equal(
      (await orderService.fetchOrders({}, { client: orderApiClient, storage: guestStorageA })).total,
      0,
    );
    assert.equal(serverStockByVariant.get(v1011.id), stockBeforeDelete, 'DELETE orders must NOT refund stock');
    assert.equal(
      cartService.readRawCartFromStorage(guestStorageA).storedItems.length,
      1,
      'DELETE orders must NOT wipe browser cart',
    );
    phase5a3Checks += 1;

    // 8.8 Targeted Final Review — PendingOrderIntent Edge Cases (6/6 invariants)
    const edgeStorage = makeMemoryStorage();
    const edgeToken = guestSessionMod.getOrCreateGuestToken({ storage: edgeStorage });
    const edgeCart = [
      {
        productId: p101.id,
        variantId: v1011.id,
        grindId: 'phin',
        weightGrams: v1011.weightGrams,
        quantity: 1,
      },
    ];

    // Edge 1 & 2: Start with an uncertain pending order (attempt #1 dropped after commit),
    // then retry hits 429, 401, 409 stock, 409 conflict, 413, 422 -> MUST NEVER clear or downgrade pending!
    simulateDropAfterCommit = true;
    const edgeInitialDrop = await orderService.submitOrder(
      { cartItems: edgeCart },
      { client: orderApiClient, storage: edgeStorage },
    );
    assert.equal(edgeInitialDrop.ok, false);
    assert.equal(edgeInitialDrop.kind, 'uncertain_outcome');
    const edgePendingKey = orderService.readPendingOrderIntent(edgeStorage)?.idempotencyKey;
    assert.ok(edgePendingKey);

    const uncertainRetryRejections = [
      { status: 429, detail: 'Too many requests', retryAfter: 40, expectKind: 'rate_limited' },
      { status: 401, detail: 'Invalid token', expectKind: 'invalid_guest_token' },
      { status: 409, detail: 'Tồn kho mẫu hiện có không đủ', expectKind: 'insufficient_stock' },
      {
        status: 409,
        detail: 'Khóa chống trùng lặp (Idempotency-Key) đã được sử dụng cho nội dung khác.',
        expectKind: 'idempotency_conflict',
      },
      { status: 413, detail: 'Body too large', expectKind: 'payload_too_large' },
      { status: 422, detail: 'Invalid grind', expectKind: 'unprocessable_order' },
    ];
    for (const rej of uncertainRetryRejections) {
      forcedOrderError = rej;
      const retryOut = await orderService.retryPendingOrder({
        client: orderApiClient,
        storage: edgeStorage,
      });
      assert.equal(retryOut.ok, false);
      assert.equal(retryOut.kind, rej.expectKind);
      const stillPending = orderService.readPendingOrderIntent(edgeStorage);
      assert.ok(stillPending, `Pending intent must NOT be cleared on retry HTTP ${rej.status}`);
      assert.equal(
        stillPending.status,
        'uncertain',
        `Retry HTTP ${rej.status} on uncertain order must stay 'uncertain' (never downgrade)`,
      );
      assert.equal(stillPending.idempotencyKey, edgePendingKey);
      assert.equal(
        orderService.hasUncertainPendingOrder(edgeStorage, 'http://127.0.0.1:8001'),
        true,
        `DELETE must remain blocked after retry HTTP ${rej.status}`,
      );
    }

    // Edge 3: Backend committed (201) but response body is corrupted JSON / truncated / incomplete shape -> preserves key & recovers on next retry!
    const parseFaultClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () =>
        new Response('{"order":{"orderCode":"TRUNCATED', {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
    });
    const parseErrRes = await orderService.retryPendingOrder({
      client: parseFaultClient,
      storage: edgeStorage,
    });
    assert.equal(parseErrRes.ok, false);
    assert.equal(parseErrRes.kind, 'uncertain_outcome');
    assert.equal(orderService.readPendingOrderIntent(edgeStorage)?.idempotencyKey, edgePendingKey);
    assert.equal(orderService.readPendingOrderIntent(edgeStorage)?.status, 'uncertain');

    const incompleteJsonClient = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () =>
        new Response(JSON.stringify({ order: null }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    });
    const incompleteRes = await orderService.retryPendingOrder({
      client: incompleteJsonClient,
      storage: edgeStorage,
    });
    assert.equal(incompleteRes.ok, false);
    assert.equal(incompleteRes.kind, 'uncertain_outcome');
    assert.equal(orderService.readPendingOrderIntent(edgeStorage)?.idempotencyKey, edgePendingKey);

    // Edge 4: Guest Token wiped or changed before retry -> MUST refuse POST (0 HTTP calls) and NOT silently rotate token!
    let forbiddenCalls = 0;
    const spyClient8001 = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8001',
      fetchImpl: async () => {
        forbiddenCalls += 1;
        throw new Error('Must not be called when Guest Token changed');
      },
    });
    edgeStorage.removeItem(guestSessionMod.GUEST_TOKEN_STORAGE_KEY);
    const missingTokenRetry = await orderService.retryPendingOrder({
      client: spyClient8001,
      storage: edgeStorage,
    });
    assert.equal(missingTokenRetry.ok, false);
    assert.equal(missingTokenRetry.kind, 'guest_session_mismatch');
    assert.equal(forbiddenCalls, 0);
    assert.equal(guestSessionMod.readStoredGuestToken(edgeStorage), null, 'Must NOT silently generate a new token');

    edgeStorage.setItem(guestSessionMod.GUEST_TOKEN_STORAGE_KEY, 'f'.repeat(64));
    const rotatedTokenRetry = await orderService.submitOrder(
      { cartItems: edgeCart },
      { client: spyClient8001, storage: edgeStorage },
    );
    assert.equal(rotatedTokenRetry.ok, false);
    assert.equal(rotatedTokenRetry.kind, 'guest_session_mismatch');
    assert.equal(forbiddenCalls, 0);

    // Restore original Guest Token -> now verify Edge 5 (Cross-environment guard 8001 vs 8000)!
    edgeStorage.setItem(guestSessionMod.GUEST_TOKEN_STORAGE_KEY, edgeToken);
    let dev8000Calls = 0;
    const devClient8000 = apiClientMod.createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      fetchImpl: async () => {
        dev8000Calls += 1;
        throw new Error('Must NEVER replay a port 8001 Testing pending order into port 8000 Dev!');
      },
    });
    const crossEnvRetry = await orderService.retryPendingOrder({
      client: devClient8000,
      storage: edgeStorage,
    });
    assert.equal(crossEnvRetry.ok, false);
    assert.equal(crossEnvRetry.kind, 'environment_mismatch');
    assert.equal(dev8000Calls, 0);

    const crossEnvSubmit = await orderService.submitOrder(
      { cartItems: edgeCart },
      { client: devClient8000, storage: edgeStorage },
    );
    assert.equal(crossEnvSubmit.ok, false);
    assert.equal(crossEnvSubmit.kind, 'environment_mismatch');
    assert.equal(dev8000Calls, 0);

    // Now replay against the ORIGINAL 8001 environment with ORIGINAL Guest Token -> succeeds cleanly with 200 replay!
    const finalRecovered = await orderService.retryPendingOrder({
      client: orderApiClient,
      storage: edgeStorage,
    });
    assert.equal(finalRecovered.ok, true);
    assert.equal(finalRecovered.replayed, true);
    assert.equal(orderService.readPendingOrderIntent(edgeStorage), null);

    // Edge 6: Idempotent cart deduction by orderCode -> never subtracts twice on duplicate recovery/replay callbacks!
    const deductStorage = makeMemoryStorage();
    const cartBeforeDoubleDeduct = [
      {
        productId: p101.id,
        variantId: v1011.id,
        grindId: 'phin',
        weightGrams: v1011.weightGrams,
        quantity: 5,
      },
    ];
    const firstDeduct = cartService.deductOrderedItemsOnce({
      currentItems: cartBeforeDoubleDeduct,
      orderedItems: [{ variantId: v1011.id, grindCode: 'phin', quantity: 2 }],
      orderCode: finalRecovered.order.orderCode,
      storage: deductStorage,
    });
    assert.equal(firstDeduct.deducted, true);
    assert.equal(firstDeduct.items[0].quantity, 3);

    const secondDeduct = cartService.deductOrderedItemsOnce({
      currentItems: firstDeduct.items,
      orderedItems: [{ variantId: v1011.id, grindCode: 'phin', quantity: 2 }],
      orderCode: finalRecovered.order.orderCode,
      storage: deductStorage,
    });
    assert.equal(secondDeduct.deducted, false, 'Same orderCode must NEVER deduct cart twice');
    assert.equal(secondDeduct.items[0].quantity, 3);

    // Edge 7: OrderConfirmationPage must NEVER rely on persistent history.state (location.state) to skip GET verification
    const confirmationSrc = fs.readFileSync(path.join(srcDir, 'pages/OrderConfirmationPage.tsx'), 'utf8');
    assert.ok(
      !confirmationSrc.includes('location.state') && !confirmationSrc.includes('useLocation'),
      'OrderConfirmationPage must not cache order in history.state across reloads',
    );
    orderService.stashTransientConfirmedOrder(finalRecovered.order, true);
    const firstConsume = orderService.consumeTransientConfirmedOrder(finalRecovered.order.orderCode);
    assert.ok(firstConsume && firstConsume.replayed === true);
    assert.equal(
      orderService.consumeTransientConfirmedOrder(finalRecovered.order.orderCode),
      null,
      'Transient confirmation handoff must be strictly 1-shot',
    );
    // After DELETE /api/v1/orders, reloading confirmation URL must resolve to null (404)
    const afterDeleteFetch = await orderService.fetchOrderByCode(res1.order.orderCode, {
      client: orderApiClient,
      storage: guestStorageA,
    });
    assert.equal(afterDeleteFetch, null, 'Deleted order must return 404 (null) on confirmation reload');
    phase5a3Checks += 1;

    console.log('TNX_FRONTEND_QA_ALL_SUITES_PASSED');
    console.log(
      JSON.stringify({
        staticChecks: {
          tsxHexCount: hexMatches.length,
          tsAnyCount: anyMatches.length,
          uiJargonCount: jargonMatches.length,
          webglLeftovers: webglMatches.length,
          legacyImgRefs: legacyImgMatches.length,
          uiMockRefs: uiMockMatches.length,
        },
        architecture: {
          routerFilesCount: routerFiles.length,
          lazyRoutesCount,
          webpAssetsVerified: expectedWebps.length,
          mainJsChunk,
        },
        runtimeRoutesRendered: routeExpectations.length + 1,
        businessLogic: {
          catalogProducts: allProducts.length,
          tasteCombinationsVerified: totalTasteCombos,
          tasteWinnerDistribution: winnerDistribution,
          tasteBrewWinnerDistribution: brewWinnerDistribution,
          cartTotalItems: totals.totalItems,
          cartTotalAmount: totals.totalAmount,
          zeroPiiInLocalStorage: true,
        },
        phase5a1: {
          suiteGroupsPassed: phase5a1Checks,
          guestTokenHexLength: tokenA1.length,
        },
        phase5a2: {
          suiteGroupsPassed: phase5a2Checks,
          apiCatalogProducts: pagedCatalog.items.length,
          apiCatalogVariants: pagedCatalog.items.reduce((sum, p) => sum + p.variants.length, 0),
          apiTasteCombinationsVerified: apiTasteCombos,
          liveHydrationNoticeTypes: Array.from(noticeTypes).sort(),
        },
        phase5a3: {
          suiteGroupsPassed: phase5a3Checks,
          createdOrderCode: res1.order.orderCode,
          replayedOrderCode: replayedRes.order.orderCode,
          deletedCountVerified: delA.deletedCount,
          antiIdorVerified: idorAttempt === null,
          pendingEdgeCasesVerified: 6,
        },
      }),
    );
  } finally {
    await server.close();
  }
} finally {
  if (fs.existsSync(tmpBundle)) {
    fs.unlinkSync(tmpBundle);
  }
}
