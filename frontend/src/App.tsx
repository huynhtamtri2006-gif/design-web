import { Route, Routes } from 'react-router-dom';
import { ScrollManager } from './components/layout/ScrollManager';
import { SiteLayout } from './components/layout/SiteLayout';
import { CartProvider } from './context/CartContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AuthPreviewPage } from './pages/AuthPreviewPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { ImageSourcesPage } from './pages/ImageSourcesPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { ReturnsPolicyPage } from './pages/ReturnsPolicyPage';
import { ShippingPolicyPage } from './pages/ShippingPolicyPage';
import { UpcomingPage } from './pages/UpcomingPage';

export function App() {
  return (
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
                title="Trang bạn tìm không tồn tại"
                phaseLabel="404"
                description="Đường dẫn này chưa có trên hệ thống hoặc đã thay đổi. Bạn có thể quay về Trang chủ để tiếp tục khám phá TIỆM NGÀY XƯA."
                isNotFound
              />
            }
          />
        </Route>
      </Routes>
    </CartProvider>
  );
}

export default App;
