import { createContext, useContext } from 'react';
import type { Cart, NewCartItem } from '../api/cart';

export type CartContextValue = {
  cart: Cart | null;
  error: string | null;
  pending: boolean;
  reload: () => Promise<void>;
  add: (item: NewCartItem) => Promise<boolean>;
  setQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  remove: (itemId: string) => Promise<boolean>;
  clear: () => Promise<boolean>;
};

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart doit être utilisé dans CartProvider.');
  return value;
}
