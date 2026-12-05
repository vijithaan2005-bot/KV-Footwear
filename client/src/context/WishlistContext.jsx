import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { wishlistApi } from '../services/endpoints';
import { getErr } from '../services/api';
import { useAuth } from './AuthContext';
import { useCart } from './CartContext';

const WishlistContext = createContext(null);
export const useWishlist = () => useContext(WishlistContext);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const { refresh: refreshCart } = useCart();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) { setItems([]); return; }
    setLoading(true);
    try { setItems((await wishlistApi.get()).data.wishlist.products); } catch (e) { /* silent */ } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const ids = useMemo(() => new Set(items.map((p) => p._id)), [items]);

  const toggle = useCallback(async (productId) => {
    const has = ids.has(productId);
    try {
      const { data } = has ? await wishlistApi.remove(productId) : await wishlistApi.add(productId);
      setItems(data.wishlist.products);
      toast.success(has ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (e) { toast.error(getErr(e)); }
  }, [ids]);

  const moveToCart = useCallback(async (productId, body) => {
    try {
      const { data } = await wishlistApi.moveToCart(productId, body);
      setItems(data.wishlist.products);
      await refreshCart();
      toast.success('Moved to cart');
      return true;
    } catch (e) { toast.error(getErr(e)); return false; }
  }, [refreshCart]);

  const value = useMemo(() => ({ items, loading, count: items.length, has: (id) => ids.has(id), toggle, moveToCart, refresh: load }), [items, loading, ids, toggle, moveToCart, load]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
