import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ScrollManager } from './components/layout/ScrollManager';
import { SiteLayout } from './components/layout/SiteLayout';
import { CartProvider } from './context/CartContext';
import { HomePage } from './pages/HomePage';

/**
 * Tách mã nguồn theo route bằng React.lazy (N16):
 * - Giữ HomePage tải ngay ở gói chính để tối ưu LCP cho Trang chủ.
 * - Các trang cửa hàng, giỏ hàng, đặt hàng, tài khoản và trang thông tin được tải theo nhu cầu
 *   bên trong Suspense + RouteErrorBoundary của SiteLayout (không làm remount Header/Footer/CartContext).
 */
const ProductsPage = lazy(() =>
  import('./pages/ProductsPage').then((module) => ({ default: module.ProductsPage })),
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((module) => ({ default: module.ProductDetailPage })),
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((module) => ({ default: module.CartPage })),
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })),
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((module) => ({
    default: module.OrderConfirmationPage,
  })),
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((module) => ({ default: module.AccountPage })),
);
const AuthPreviewPage = lazy(() =>
  import('./pages/AuthPreviewPage').then((module) => ({ default: module.AuthPreviewPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((module) => ({ default: module.ContactPage })),
);
const ShippingPolicyPage = lazy(() =>
  import('./pages/ShippingPolicyPage').then((module) => ({
    default: module.ShippingPolicyPage,
  })),
);
const ReturnsPolicyPage = lazy(() =>
  import('./pages/ReturnsPolicyPage').then((module) => ({
    default: module.ReturnsPolicyPage,
  })),
);
const ImageSourcesPage = lazy(() =>
  import('./pages/ImageSourcesPage').then((module) => ({ default: module.ImageSourcesPage })),
);
const UpcomingPage = lazy(() =>
  import('./pages/UpcomingPage').then((module) => ({ default: module.UpcomingPage })),
);

export function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <ScrollManager />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderCode" element={<OrderConfirmationPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/login" element={<AuthPreviewPage mode="login" />} />
            <Route path="/register" element={<AuthPreviewPage mode="register" />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/policies/shipping" element={<ShippingPolicyPage />} />
            <Route path="/policies/returns" element={<ReturnsPolicyPage />} />
            <Route path="/image-sources" element={<ImageSourcesPage />} />
            <Route
              path="*"
              element={
                <UpcomingPage
                  isNotFound
                  title="Không tìm thấy trang bạn yêu cầu"
                  phaseLabel="404"
                  description="Đường dẫn này không tồn tại trên hệ thống hoặc đã được thay đổi. Bạn có thể quay về Trang chủ TIỆM NGÀY XƯA để tiếp tục khám phá."
                />
              }
            />
          </Route>
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
