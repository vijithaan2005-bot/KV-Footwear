import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { cartApi } from '../services/endpoints';
import { getErr } from '../services/api';
import { useAuth } from './AuthContext';

const EMPTY = { items: [], subtotal: 0, totalItems: 0, hasUnavailable: false };
const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  // Which user the cart was last fetched for. `loaded` is derived from it, so it turns false in the very same render in which
  // the user changes (otherwise the checkout page could see an empty cart for one render and bounce back to /cart).
  const [loadedFor, setLoadedFor] = useState(null);
  const who = user ? user._id : 'guest';
  const loaded = loadedFor === who;

  const refresh = useCallback(async () => {
    if (!user) { setCart(EMPTY); setLoadedFor('guest'); return; }
    setLoading(true);
    try { setCart((await cartApi.get()).data.cart); } catch (e) { /* silent */ } finally { setLoading(false); setLoadedFor(user._id); }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const run = async (call, successMsg) => {
    try {
      const { data } = await call();
      setCart(data.cart);
      if (successMsg) toast.success(successMsg);
      return true;
    } catch (e) {
      toast.error(getErr(e));
      refresh(); // stock may have changed – resync
      return false;
    }
  };

  const value = useMemo(() => ({
    cart, loading, loaded, count: cart.totalItems, refresh,
    add: (payload) => run(() => cartApi.add(payload), 'Added to cart'),
    update: (itemId, body) => run(() => cartApi.update(itemId, body)),
    remove: (itemId) => run(() => cartApi.remove(itemId), 'Removed from cart'),
    clear: () => run(() => cartApi.clear()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [cart, loading, loaded, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
