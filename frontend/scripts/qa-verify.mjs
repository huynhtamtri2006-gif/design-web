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
        import { TasteGuideSection } from './src/components/home/TasteGuideSection';
        import { getTasteGuides } from './src/services/productService';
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
  const { renderAppHome, renderRouteDirectly, renderTasteGuideNoBrewMatch } = req(tmpBundle);

  const homeHtml = renderAppHome();
  assert.ok(homeHtml.includes('TIỆM NGÀY XƯA'));
  assert.ok(homeHtml.includes('MỘT CHÚT XƯA,'));
  assert.ok(homeHtml.includes('MỘT CHÚT THƠM.'));
  assert.ok(homeHtml.includes('Có những hương thơm đưa ta trở về.'));

  // Phase 4C.4.3 TasteGuideSection SSR & Accessibility checks
  const tasteSectionMatch = homeHtml.match(/<section id="chon-gu"[\s\S]*?<\/section>/);
  assert.ok(tasteSectionMatch, 'TasteGuideSection missing on HomePage');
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

  const featuredMatch = homeHtml.match(/<section id="san-pham"[\s\S]*?<\/section>/);
  assert.ok(featuredMatch, 'FeaturedProductsSection missing on HomePage');
  assert.ok(!featuredMatch[0].includes('>Xem chi tiết<'), 'HomePage product cards must not render Xem chi tiết text');
  const robustaLinks = featuredMatch[0].match(/href="\/products\/robusta-buon-ma-thuot-rang-moc"/g) ?? [];
  assert.equal(
    robustaLinks.length,
    2,
    'HomePage product card must expose links on both image and product title',
  );

  const originMatch = homeHtml.match(/<section id="vung-nguyen-lieu"[\s\S]*?<\/section>/);
  assert.ok(originMatch, 'OriginRegionsSection missing on HomePage');
  assert.ok(
    !originMatch[0].includes('Xem cà phê vùng'),
    'OriginRegionsSection must not render Xem cà phê vùng buttons',
  );

  const routeExpectations = [
    ['/products', 'Cửa hàng cà phê rang mộc'],
    ['/products?origin=cau-dat&brew=pour_over&sort=price_asc', 'Arabica Cầu Đất'],
    ['/products?origin=dak-lak&roast=dark', 'Robusta Đắk Lắk rang đậm'],
    ['/products/robusta-buon-ma-thuot-rang-moc', 'Robusta Buôn Ma Thuột'],
    ['/products/arabica-son-la-rang-sang', 'Arabica Sơn La rang sáng'],
    ['/products/robusta-dak-lak-rang-dam', 'Robusta Đắk Lắk rang đậm'],
    ['/products/arabica-khe-sanh-rang-vua', 'Arabica Khe Sanh rang vừa'],
    ['/products/robusta-arabica-blend-50-50', 'Robusta &amp; Arabica Blend (50/50)'],
    ['/products/khong-ton-tai-slug', '404 · Không tìm thấy sản phẩm'],
    ['/cart', 'Giỏ hàng của bạn'],
    ['/checkout', 'Đặt hàng mô phỏng'],
    ['/order-confirmation/TNX-DEMO-INVALID', 'Không tìm thấy đơn hàng mô phỏng'],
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
    if (url === '/products') {
      assert.ok(html.includes('>Xem chi tiết<'), 'Storefront /products cards must retain Xem chi tiết CTA');
    }
    if (url === '/products/robusta-buon-ma-thuot-rang-moc') {
      assert.ok(html.includes('>Xem chi tiết<'), 'Related product cards must retain Xem chi tiết CTA');
    }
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

    // Checkout validation + empty-cart guard + COD simulated order + zero PII in localStorage
    const badForm = orderService.validateCheckoutForm({
      ...orderService.EMPTY_CHECKOUT_FORM,
      phone: '123',
      email: 'bad-email',
    });
    assert.equal(badForm.valid, false);
    assert.equal(badForm.firstErrorField, 'fullName');
    assert.ok(badForm.errors.phone && badForm.errors.email);

    const emptyCartOrder = orderService.createSimulatedOrder({
      form: orderService.SAMPLE_DEMO_CHECKOUT_FORM,
      cartItems: [],
      storage: mem,
    });
    assert.equal(emptyCartOrder.ok, false);

    const created = orderService.createSimulatedOrder({
      form: orderService.SAMPLE_DEMO_CHECKOUT_FORM,
      cartItems: step3.items,
      storage: mem,
    });
    assert.equal(created.ok, true);
    assert.equal(created.order.paymentMethod, 'cod_simulated');
    assert.equal(created.order.subtotalAmount, variant0.price * 5);

    const storedOrdersRaw = mem.getItem(orderService.DEMO_ORDERS_STORAGE_KEY) ?? '';
    assert.ok(!storedOrdersRaw.includes(orderService.SAMPLE_DEMO_CHECKOUT_FORM.fullName));
    assert.ok(!storedOrdersRaw.includes(orderService.SAMPLE_DEMO_CHECKOUT_FORM.phone));
    assert.ok(!storedOrdersRaw.includes(orderService.SAMPLE_DEMO_CHECKOUT_FORM.email));
    assert.ok(!storedOrdersRaw.includes(orderService.SAMPLE_DEMO_CHECKOUT_FORM.address));

    // Order history lookup, filter, sort, safe clear preserving cart, corrupted recovery
    const loadedOrders = orderService.loadDemoOrdersWithStatus(mem);
    assert.equal(loadedOrders.orders.length, 1);
    assert.equal(
      orderService.filterAndSortDemoOrders(loadedOrders.orders, {
        query: created.order.orderCode,
        status: 'all',
        sort: 'newest',
      }).length,
      1,
    );

    orderService.clearDemoOrderHistory(mem);
    assert.equal(orderService.loadDemoOrdersWithStatus(mem).orders.length, 0);
    assert.equal(cartService.loadCartFromStorage(mem).storedItems.length, 2);

    mem.setItem(orderService.DEMO_ORDERS_STORAGE_KEY, '[corrupt');
    const recoveredOrders = orderService.loadDemoOrdersWithStatus(mem);
    assert.equal(recoveredOrders.orders.length, 0);
    assert.ok(Boolean(recoveredOrders.notice));

    console.log('TNX_FRONTEND_QA_ALL_SUITES_PASSED');
    console.log(
      JSON.stringify({
        staticChecks: {
          tsxHexCount: hexMatches.length,
          tsAnyCount: anyMatches.length,
          uiJargonCount: jargonMatches.length,
          webglLeftovers: webglMatches.length,
          legacyImgRefs: legacyImgMatches.length,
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
          simulatedOrderCode: created.order.orderCode,
          zeroPiiInLocalStorage: true,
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
