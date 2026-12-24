import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  CART_STORAGE_KEY,
  addToCartState,
  getCartTotals,
  hydrateCartItems,
  loadCartFromStorage,
  removeCartItemState,
  saveCartToStorage,
  updateCartItemQuantityState,
} from '../services/cartService';
import type {
  AddToCartInput,
  CartActionResult,
  CartSyncNotice,
  ResolvedCartItem,
  StoredCartItem,
} from '../types/cart';

export interface CartContextValue {
  storedItems: readonly StoredCartItem[];
  items: ResolvedCartItem[];
  totalItems: number;
  totalAmount: number;
  syncNotices: CartSyncNotice[];
  lastUpdateTick: number;
  addItem: (input: AddToCartInput) => CartActionResult;
  updateQuantity: (itemKey: string, nextQuantity: number) => CartActionResult;
  removeItem: (itemKey: string) => CartActionResult;
  clearCart: () => void;
  dismissSyncNotices: () => void;
  getVariantQuantityInCart: (variantId: number, excludeKey?: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [initialState] = useState(() => loadCartFromStorage());
  const [storedItems, setStoredItems] = useState<StoredCartItem[]>(initialState.storedItems);
  const [syncNotices, setSyncNotices] = useState<CartSyncNotice[]>(initialState.notices);
  const [lastUpdateTick, setLastUpdateTick] = useState(0);

  // Luôn đồng bộ giá và tồn kho trực tiếp từ productService
  const hydrated = useMemo(() => hydrateCartItems(storedItems), [storedItems]);
  const resolvedItems = hydrated.resolvedItems;
  const { totalItems, totalAmount } = useMemo(
    () => getCartTotals(resolvedItems),
    [resolvedItems],
  );

  // Đồng bộ giữa các tab trình duyệt khi localStorage thay đổi
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleStorageChange(event: StorageEvent) {
      if (event.key !== null && event.key !== CART_STORAGE_KEY) return;
      const refreshed = loadCartFromStorage();
      setStoredItems(refreshed.storedItems);
      setSyncNotices(refreshed.notices);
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
    (input: AddToCartInput): CartActionResult => {
      const { items, result } = addToCartState(storedItems, input);
      if (result.ok) {
        commitItems(items);
      }
      return result;
    },
    [commitItems, storedItems],
  );

  const updateQuantity = useCallback(
    (itemKey: string, nextQuantity: number): CartActionResult => {
      const { items, result } = updateCartItemQuantityState(storedItems, itemKey, nextQuantity);
      if (result.ok || result.status === 'removed') {
        commitItems(items);
      }
      return result;
    },
    [commitItems, storedItems],
  );

  const removeItem = useCallback(
    (itemKey: string): CartActionResult => {
      const { items, result } = removeCartItemState(storedItems, itemKey);
      if (result.ok) {
        commitItems(items);
      }
      return result;
    },
    [commitItems, storedItems],
  );

  const clearCart = useCallback(() => {
    commitItems([]);
    setSyncNotices([]);
  }, [commitItems]);

  const dismissSyncNotices = useCallback(() => {
    setSyncNotices([]);
  }, []);

  const getVariantQuantityInCart = useCallback(
    (variantId: number, excludeKey?: string) =>
      resolvedItems.reduce((sum, item) => {
        if (item.variantId !== variantId) return sum;
        if (excludeKey && item.key === excludeKey) return sum;
        return sum + item.quantity;
      }, 0),
    [resolvedItems],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      storedItems,
      items: resolvedItems,
      totalItems,
      totalAmount,
      syncNotices,
      lastUpdateTick,
      addItem,
      updateQuantity,
      removeItem,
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
      addItem,
      updateQuantity,
      removeItem,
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
