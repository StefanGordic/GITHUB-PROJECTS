import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { getProductById } from '../data/products';

const STORAGE_KEY = 'albatron_cart_v1';
const CartContext = createContext(null);

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return [];
    return saved
      .map((i) => ({ id: Number(i.id), qty: Number(i.qty) }))
      .filter((i) => {
        const p = getProductById(i.id);
        return p && p.stock > 0 && i.qty > 0;
      })
      .map((i) => ({ ...i, qty: Math.min(i.qty, getProductById(i.id).stock) }));
  } catch {
    return [];
  }
}

function clampQty(id, qty) {
  const stock = getProductById(id)?.stock ?? 0;
  return Math.max(1, Math.min(qty, stock));
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const product = getProductById(action.id);
      if (!product || product.stock <= 0) return state;
      const existing = state.find((i) => i.id === action.id);
      if (existing) {
        return state.map((i) => (i.id === action.id ? { ...i, qty: clampQty(i.id, i.qty + action.qty) } : i));
      }
      return [...state, { id: action.id, qty: clampQty(action.id, action.qty) }];
    }
    case 'setQty':
      return state.map((i) => (i.id === action.id ? { ...i, qty: clampQty(i.id, action.qty) } : i));
    case 'remove':
      return state.filter((i) => i.id !== action.id);
    case 'clear':
      return [];
    case 'replace':
      return action.items;
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) dispatch({ type: 'replace', items: loadCart() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addItem = useCallback((id, qty = 1) => dispatch({ type: 'add', id, qty }), []);
  const setQty = useCallback((id, qty) => dispatch({ type: 'setQty', id, qty }), []);
  const removeItem = useCallback((id) => dispatch({ type: 'remove', id }), []);
  const clearCart = useCallback(() => dispatch({ type: 'clear' }), []);
  const getQty = useCallback((id) => items.find((i) => i.id === id)?.qty ?? 0, [items]);

  const value = useMemo(() => {
    const lines = items.map((i) => ({ ...i, product: getProductById(i.id) })).filter((l) => l.product);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);
    const savings = lines.reduce((s, l) => s + (l.product.oldPrice ? (l.product.oldPrice - l.product.price) * l.qty : 0), 0);
    return { lines, count, subtotal, savings, addItem, setQty, removeItem, clearCart, getQty };
  }, [items, addItem, setQty, removeItem, clearCart, getQty]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart mora biti unutar <CartProvider>');
  return ctx;
};

export const FREE_SHIPPING_LIMIT = 10000;
export const SHIPPING_PRICE = 990;
export const shippingFor = (subtotal) => (subtotal === 0 || subtotal >= FREE_SHIPPING_LIMIT ? 0 : SHIPPING_PRICE);
