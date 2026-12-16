import {
  useCallback,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { cartApi, type Cart } from '../api/cart';
import { errorMessage } from '../api/errors';
import { CartContext } from './useCart';

export function CartProvider({ children }: PropsWithChildren) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const reload = useCallback(async () => {
    try {
      setCart(await cartApi.get());
      setError(null);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }, []);

  useEffect(() => {
    void reload();
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload]);

  const mutate = async (action: () => Promise<Cart>) => {
    setPending(true);
    setError(null);
    try {
      setCart(await action());
      return true;
    } catch (reason) {
      // Le panier a pu changer ailleurs : on relit avant d'afficher l'erreur
      await reload();
      setError(errorMessage(reason));
      return false;
    } finally {
      setPending(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        error,
        pending,
        reload,
        add: (item) => mutate(() => cartApi.add(item)),
        setQuantity: (itemId, quantity) =>
          mutate(() => cartApi.setQuantity(itemId, quantity)),
        remove: (itemId) => mutate(() => cartApi.remove(itemId)),
        clear: () => mutate(() => cartApi.clear()),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
