// app/context/CartContext.tsx
"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

type CartItem = {
  productId: string;
  title: string;
  price: number;
  qty: number;
  image?: string | null;
  size?: string; // Keep for backward compatibility
  selectedOptions?: Record<string, string>; // New: store selected variant options
  sku?: string; // New: store SKU for the variant
  variantDisplay?: string; // New: pre-formatted display string (e.g., "Black / M")
};

type CartContextType = {
  cart: CartItem[];
  cartCount: number;
  addToCart: (item: CartItem) => void;
  updateQty: (productId: string, qty: number, size?: string, selectedOptions?: Record<string, string>) => void;
  removeItem: (productId: string, size?: string, selectedOptions?: Record<string, string>) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const hydratedRef = useRef(false);

  /* ================= LOAD FROM STORAGE ================= */
  useEffect(() => {
    try {
      const stored = localStorage.getItem("cart");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {}
    hydratedRef.current = true;
  }, []);

  /* ================= SAVE TO STORAGE (skip pre-hydration empty write) ================= */
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  // Helper function to generate a unique key for cart items
  const getItemKey = (item: CartItem) => {
    if (item.selectedOptions && Object.keys(item.selectedOptions).length > 0) {
      return `${item.productId}-${JSON.stringify(item.selectedOptions)}`;
    }
    return `${item.productId}-${item.size || 'default'}`;
  };

  // Helper function to find matching item
  const findMatchingItem = (
    items: CartItem[],
    productId: string,
    size?: string,
    selectedOptions?: Record<string, string>
  ) => {
    return items.find((item) => {
      if (item.productId !== productId) return false;

      const itemHasOptions = item.selectedOptions && Object.keys(item.selectedOptions).length > 0;
      const targetHasOptions = selectedOptions && Object.keys(selectedOptions).length > 0;

      if (itemHasOptions || targetHasOptions) {
        return JSON.stringify(item.selectedOptions || {}) === JSON.stringify(selectedOptions || {});
      }

      return (item.size || "") === (size || "");
    });
  };

  /* ---------- ADD ---------- */
  const addToCart = useCallback((item: CartItem) => {
    const nextItem: CartItem = { ...item };
    if (!nextItem.variantDisplay && nextItem.selectedOptions && Object.keys(nextItem.selectedOptions).length > 0) {
      nextItem.variantDisplay = Object.values(nextItem.selectedOptions).join(" / ");
    }

    setCart((prev) => {
      const exists = findMatchingItem(
        prev,
        nextItem.productId,
        nextItem.size,
        nextItem.selectedOptions
      );

      if (exists) {
        return prev.map((p) => {
          if (p.productId !== nextItem.productId) return p;

          const itemHasOptions = nextItem.selectedOptions && Object.keys(nextItem.selectedOptions).length > 0;
          const pHasOptions = p.selectedOptions && Object.keys(p.selectedOptions).length > 0;

          let matches = false;
          if (itemHasOptions || pHasOptions) {
            matches = JSON.stringify(p.selectedOptions || {}) === JSON.stringify(nextItem.selectedOptions || {});
          } else {
            matches = (p.size || "") === (nextItem.size || "");
          }

          return matches ? { ...p, qty: p.qty + nextItem.qty } : p;
        });
      }

      return [...prev, nextItem];
    });
  }, []);

  /* ---------- UPDATE QTY ---------- */
  const updateQty = useCallback((
    productId: string,
    qty: number,
    size?: string,
    selectedOptions?: Record<string, string>
  ) => {
    setCart((prev) =>
      qty <= 0
        ? prev.filter((item) => {
            if (item.productId !== productId) return true;
            const itemHasOptions = item.selectedOptions && Object.keys(item.selectedOptions).length > 0;
            const targetHasOptions = selectedOptions && Object.keys(selectedOptions).length > 0;
            if (itemHasOptions || targetHasOptions) {
              return JSON.stringify(item.selectedOptions || {}) !== JSON.stringify(selectedOptions || {});
            }
            return (item.size || "") !== (size || "");
          })
        : prev.map((item) => {
            if (item.productId !== productId) return item;
            const itemHasOptions = item.selectedOptions && Object.keys(item.selectedOptions).length > 0;
            const targetHasOptions = selectedOptions && Object.keys(selectedOptions).length > 0;
            let matches = false;
            if (itemHasOptions || targetHasOptions) {
              matches = JSON.stringify(item.selectedOptions || {}) === JSON.stringify(selectedOptions || {});
            } else {
              matches = (item.size || "") === (size || "");
            }
            return matches ? { ...item, qty } : item;
          })
    );
  }, []);

  /* ---------- REMOVE ---------- */
  const removeItem = useCallback((
    productId: string,
    size?: string,
    selectedOptions?: Record<string, string>
  ) => {
    setCart((prev) =>
      prev.filter((item) => {
        if (item.productId !== productId) return true;
        const itemHasOptions = item.selectedOptions && Object.keys(item.selectedOptions).length > 0;
        const targetHasOptions = selectedOptions && Object.keys(selectedOptions).length > 0;
        if (itemHasOptions || targetHasOptions) {
          return JSON.stringify(item.selectedOptions || {}) !== JSON.stringify(selectedOptions || {});
        }
        return (item.size || "") !== (size || "");
      })
    );
  }, []);

  /* ---------- CLEAR ---------- */
  const clearCart = useCallback(() => {
    setCart([]);
    try {
      localStorage.removeItem("cart");
    } catch {}
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.qty, 0),
    [cart]
  );

  const contextValue = useMemo(
    () => ({
      cart,
      cartCount,
      addToCart,
      updateQty,
      removeItem,
      clearCart,
    }),
    [cart, cartCount, addToCart, updateQty, removeItem, clearCart]
  );

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}