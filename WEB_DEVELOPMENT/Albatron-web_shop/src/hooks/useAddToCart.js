import { useCallback } from 'react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export function useAddToCart() {
  const { addItem, getQty } = useCart();
  const toast = useToast();

  return useCallback(
    (product, qty = 1) => {
      if (product.stock <= 0) return;
      const inCart = getQty(product.id);
      if (inCart >= product.stock) {
        toast.show({ type: 'error', title: 'Maksimalna količina', text: `Na stanju je ${product.stock} kom. ovog proizvoda.` });
        return;
      }
      addItem(product.id, qty);
      toast.show({ title: 'Dodato u korpu', text: product.name, action: { to: '/korpa', label: 'Pogledaj korpu →' } });
    },
    [addItem, getQty, toast],
  );
}
