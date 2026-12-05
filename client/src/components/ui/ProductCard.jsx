import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiHeart, FiShoppingBag, FiZap } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import StarRating from './StarRating';
import StockBadge from './StockBadge';
import { imgUrl, money } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import useRequireAuth from '../../hooks/useRequireAuth';

export default function ProductCard({ product, index = 0 }) {
  const [size, setSize] = useState(null);
  const [busy, setBusy] = useState(false);
  const cart = useCart();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();

  const out = product.availableQty <= 0;
  const liked = wishlist.has(product._id);
  const hasDiscount = product.discountPercent > 0;

  const needSize = () => {
    if (product.sizes.length && !size) { toast.error('Please select a size first'); return true; }
    return false;
  };

  const addToCart = async () => {
    if (!requireAuth('Log in to add items to your cart') || needSize()) return;
    setBusy(true);
    await cart.add({ productId: product._id, size, color: product.colors[0], quantity: 1 });
    setBusy(false);
  };

  const buyNow = () => {
    if (!requireAuth('Log in to place an order') || needSize()) return;
    navigate('/checkout', { state: { buyNow: [{ product, size, color: product.colors[0], quantity: 1 }] } });
  };

  const like = () => { if (requireAuth('Log in to save items')) wishlist.toggle(product._id); };

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 4) * 0.07 }}
      whileHover={{ y: -8 }}
      className="glass group relative flex flex-col overflow-hidden rounded-3xl shadow-card"
    >
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-beige/10 to-caramel/10">
        <Link to={`/product/${product.slug}`} aria-label={`View ${product.name}`}>
          <img
            src={imgUrl(product.images[0])} alt={product.name} loading="lazy"
            className={`h-full w-full object-cover transition duration-700 group-hover:scale-110 ${out ? 'grayscale opacity-60' : ''}`}
          />
        </Link>
        {hasDiscount && <span className="absolute left-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-choc-900">{product.discountPercent}% OFF</span>}
        {out && <span className="absolute inset-x-0 bottom-0 bg-red-900/80 py-1.5 text-center text-xs font-semibold tracking-wider">OUT OF STOCK</span>}
        <motion.button
          whileTap={{ scale: 0.8 }} onClick={like} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-choc-900/60 backdrop-blur transition hover:bg-choc-900"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={liked ? 'on' : 'off'} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className={liked ? 'text-red-400' : 'text-cream'}>
              {liked ? <FaHeart /> : <FiHeart />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-caramel">{product.brand} · {product.shoeType}</p>
          <Link to={`/product/${product.slug}`} className="mt-1 block font-display text-lg font-semibold leading-snug transition hover:text-gold">{product.name}</Link>
        </div>
        <StarRating value={product.rating} count={product.numReviews} />
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold text-gold">{money(product.finalPrice)}</span>
          {hasDiscount && <span className="text-sm text-beige/50 line-through">{money(product.price)}</span>}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select size">
          {product.sizes.map((s) => (
            <button key={s} type="button" disabled={out} onClick={() => setSize(s)} className={`chip ${size === s ? 'chip-active' : ''} ${out ? 'opacity-40' : ''}`}>{s}</button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-beige/70">
          <StockBadge product={product} compact />
          {!out && <span>Qty available: {product.availableQty}</span>}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <button onClick={addToCart} disabled={out || busy} className="btn-ghost !px-3 !py-2.5 text-sm"><FiShoppingBag /> {busy ? 'Adding…' : 'Add to Cart'}</button>
          <button onClick={buyNow} disabled={out} className="btn-primary !px-3 !py-2.5 text-sm"><FiZap /> Buy Now</button>
        </div>
      </div>
    </motion.article>
  );
}
