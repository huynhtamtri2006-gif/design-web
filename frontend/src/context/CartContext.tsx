import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isApiError } from '../services/apiClient';
import {
  CART_STORAGE_KEY,
  addToCartState,
  deductOrderedItemsOnce,
  getCartTotals,
  hydrateCartItems,
  readRawCartFromStorage,
  removeCartItemState,
  saveCartToStorage,
  updateCartItemQuantityState,
} from '../services/cartService';
import { fetchAllActiveProducts, fetchCategories } from '../services/productService';
import type {
  AddToCartInput,
  CartActionResult,
  CartSyncNotice,
  ResolvedCartItem,
  StoredCartItem,
} from '../types/cart';
import type { CoffeeCategory, CoffeeProduct } from '../types/coffee';
import type { OrderCreateItemIn } from '../types/order';

export type CatalogSyncStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface CartContextValue {
  storedItems: readonly StoredCartItem[];
  items: ResolvedCartItem[];
  totalItems: number;
  totalAmount: number;
  syncNotices: CartSyncNotice[];
  lastUpdateTick: number;
  catalogProducts: readonly CoffeeProduct[];
  catalogTotal: number;
  catalogCategories: readonly CoffeeCategory[];
  catalogStatus: CatalogSyncStatus;
  catalogError: string | null;
  catalogVersion: number;
  isCartVerified: boolean;
  refreshCatalog: () => Promise<void>;
  addItem: (input: AddToCartInput, liveProduct?: CoffeeProduct) => CartActionResult;
  updateQuantity: (itemKey: string, nextQuantity: number) => CartActionResult;
  removeItem: (itemKey: string) => CartActionResult;
  removeOrderedItems: (orderedItems: readonly OrderCreateItemIn[], orderCode?: string) => void;
  clearCart: () => void;
  dismissSyncNotices: () => void;
  getVariantQuantityInCart: (variantId: number, excludeKey?: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

function storedItemsSignature(items: readonly StoredCartItem[]): string {
  return items
    .map(
      (item) =>
        `${item.productId}:${item.variantId}:${item.grindId}:${item.weightGrams}:${item.quantity}:${item.lastObservedUnitPrice ?? ''}`,
    )
    .join('|');
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [initialRaw] = useState(() => readRawCartFromStorage());
  const [storedItems, setStoredItems] = useState<StoredCartItem[]>(initialRaw.storedItems);
  const [storageNotices, setStorageNotices] = useState<CartSyncNotice[]>(initialRaw.notices);
  const [hydrationNotices, setHydrationNotices] = useState<CartSyncNotice[]>([]);
  const [lastUpdateTick, setLastUpdateTick] = useState(0);

  const [catalogProducts, setCatalogProducts] = useState<CoffeeProduct[]>([]);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogCategories, setCatalogCategories] = useState<CoffeeCategory[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<CatalogSyncStatus>(() =>
    typeof window === 'undefined' ? 'idle' : 'loading',
  );
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogVersion, setCatalogVersion] = useState(0);

  const catalogRequestIdRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);

  const refreshCatalog = useCallback(async () => {
    if (typeof window === 'undefined') return;

    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;
    const requestId = ++catalogRequestIdRef.current;

    setCatalogStatus('loading');
    setCatalogError(null);

    try {
      const [categoriesData, productsResult] = await Promise.all([
        fetchCategories({ signal: controller.signal }),
        fetchAllActiveProducts({ signal: controller.signal }),
      ]);

      if (requestId !== catalogRequestIdRef.current) return;

      setCatalogCategories(categoriesData);
      setCatalogProducts(productsResult.items);
      setCatalogTotal(productsResult.total);
      setCatalogStatus('ready');
      setCatalogError(null);
      setCatalogVersion((prev) => prev + 1);
    } catch (err) {
      if (requestId !== catalogRequestIdRef.current) return;
      if (isApiError(err) && err.isAborted) return;

      setCatalogStatus('error');
      setCatalogError(
        isApiError(err)
          ? err.message
          : 'Chưa thể tải danh mục sản phẩm từ máy chủ. Vui lòng nhấn Thử lại.',
      );
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [refreshCatalog]);

  const isCartVerified = catalogStatus === 'ready';

  // CHỈ hydrate & đối chiếu giỏ hàng sau khi danh mục thật từ Backend đã tải thành công.
  // Khi Backend chưa sẵn sàng hoặc lỗi, tuyệt đối KHÔNG xóa giỏ hàng đã lưu trong localStorage.
  const hydrated = useMemo(() => {
    if (!isCartVerified) {
      return null;
    }
    return hydrateCartItems(storedItems, catalogProducts);
  }, [isCartVerified, storedItems, catalogProducts]);

  // Đồng bộ lại localStorage và thông báo khi Backend báo đổi giá / hết hàng / giảm tồn kho
  useEffect(() => {
    if (!hydrated) return;

    if (hydrated.notices.length > 0) {
      setHydrationNotices(hydrated.notices);
    }

    if (hydrated.wasSanitized) {
      const prevSig = storedItemsSignature(storedItems);
      const nextSig = storedItemsSignature(hydrated.storedItems);
      if (prevSig !== nextSig) {
        setStoredItems(hydrated.storedItems);
        saveCartToStorage(hydrated.storedItems);
        setLastUpdateTick((prev) => prev + 1);
      }
    }
  }, [hydrated, storedItems]);

  const resolvedItems = hydrated ? hydrated.resolvedItems : [];

  // Khi đang tải hoặc tạm lỗi Backend, giữ hiển thị tổng số lượng đã lưu ở Header (không giật về 0)
  const { totalItems, totalAmount } = useMemo(() => {
    if (hydrated) {
      return getCartTotals(hydrated.resolvedItems);
    }
    const storedQty = storedItems.reduce((sum, item) => sum + item.quantity, 0);
    return { totalItems: storedQty, totalAmount: 0 };
  }, [hydrated, storedItems]);

  const syncNotices = useMemo<CartSyncNotice[]>(
    () => [...storageNotices, ...hydrationNotices],
    [storageNotices, hydrationNotices],
  );

  // Đồng bộ giữa các tab trình duyệt khi localStorage thay đổi
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleStorageChange(event: StorageEvent) {
      if (event.key !== null && event.key !== CART_STORAGE_KEY) return;
      const refreshedRaw = readRawCartFromStorage();
      setStoredItems(refreshedRaw.storedItems);
      setStorageNotices(refreshedRaw.notices);
      setLastUpdateTick((prev) => prev + 1);
    }

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const commitItems = useCallback((nextItems: StoredCartItem[]) => {
    setStoredItems(nextItems);
    saveCartToStorage(nextItems);
    setLastUpdateTick((prev) => prev + 1);
  }, []);

  const addItem = useCallback(
    (input: AddToCartInput, liveProduct?: CoffeeProduct): CartActionResult => {
      const activeCatalog = liveProduct
        ? [liveProduct, ...catalogProducts.filter((item) => item.id !== liveProduct.id)]
        : catalogProducts;

      if (activeCatalog.length === 0) {
        return {
          ok: false,
          status: 'rejected',
          message:
            'Chưa thể xác minh giá và tồn kho từ máy chủ. Vui lòng tải lại danh mục rồi thử lại.',
        };
      }

      const { items, result } = addToCartState(storedItems, input, activeCatalog);
      if (result.ok) {
        commitItems(items);
      }
      return result;
    },
    [catalogProducts, commitItems, storedItems],
  );

  const updateQuantity = useCallback(
    (itemKey: string, nextQuantity: number): CartActionResult => {
      if (!isCartVerified) {
        return {
          ok: false,
          status: 'rejected',
          message:
            'Chưa thể cập nhật số lượng do chưa xác minh được tồn kho hiện tại từ máy chủ.',
        };
      }

      const { items, result } = updateCartItemQuantityState(
        storedItems,
        itemKey,
        nextQuantity,
        catalogProducts,
      );
      if (result.ok || result.status === 'removed') {
        commitItems(items);
      }
      return result;
    },
    [catalogProducts, commitItems, isCartVerified, storedItems],
  );

  const removeItem = useCallback(
    (itemKey: string): CartActionResult => {
      const { items, result } = removeCartItemState(storedItems, itemKey, catalogProducts);
      if (result.ok) {
        commitItems(items);
      }
      return result;
    },
    [catalogProducts, commitItems, storedItems],
  );

  const removeOrderedItems = useCallback(
    (orderedItems: readonly OrderCreateItemIn[], orderCode = '') => {
      setStoredItems((prev) => {
        // Đọc bản mới nhất từ localStorage nếu tab khác vừa thêm sản phẩm trong lúc chờ đơn
        const latestRaw = readRawCartFromStorage();
        const base =
          latestRaw.storedItems.length > 0 || prev.length === 0 ? latestRaw.storedItems : prev;
        const { items: next } = deductOrderedItemsOnce({
          currentItems: base,
          orderedItems,
          orderCode,
        });
        return next;
      });
      setLastUpdateTick((prev) => prev + 1);
    },
    [],
  );

  const clearCart = useCallback(() => {
    commitItems([]);
    setStorageNotices([]);
    setHydrationNotices([]);
  }, [commitItems]);

  const dismissSyncNotices = useCallback(() => {
    setStorageNotices([]);
    setHydrationNotices([]);
  }, []);

  const getVariantQuantityInCart = useCallback(
    (variantId: number, excludeKey?: string) => {
      if (hydrated) {
        return hydrated.resolvedItems.reduce((sum, item) => {
          if (item.variantId !== variantId) return sum;
          if (excludeKey && item.key === excludeKey) return sum;
          return sum + item.quantity;
        }, 0);
      }
      return storedItems.reduce((sum, item) => {
        if (item.variantId !== variantId) return sum;
        if (excludeKey && `${item.variantId}::${item.grindId}` === excludeKey) return sum;
        return sum + item.quantity;
      }, 0);
    },
    [hydrated, storedItems],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      storedItems,
      items: resolvedItems,
      totalItems,
      totalAmount,
      syncNotices,
      lastUpdateTick,
      catalogProducts,
      catalogTotal,
      catalogCategories,
      catalogStatus,
      catalogError,
      catalogVersion,
      isCartVerified,
      refreshCatalog,
      addItem,
      updateQuantity,
      removeItem,
      removeOrderedItems,
      clearCart,
      dismissSyncNotices,
      getVariantQuantityInCart,
    }),
    [
      storedItems,
      resolvedItems,
      totalItems,
      totalAmount,
      syncNotices,
      lastUpdateTick,
      catalogProducts,
      catalogTotal,
      catalogCategories,
      catalogStatus,
      catalogError,
      catalogVersion,
      isCartVerified,
      refreshCatalog,
      addItem,
      updateQuantity,
      removeItem,
      removeOrderedItems,
      clearCart,
      dismissSyncNotices,
      getVariantQuantityInCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart phải được gọi bên trong CartProvider.');
  }
  return ctx;
}
