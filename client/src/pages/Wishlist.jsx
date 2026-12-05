import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiHeart, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import StockBadge from '../components/ui/StockBadge';
import { useWishlist } from '../context/WishlistContext';
import { imgUrl, money } from '../services/api';
import useDocumentTitle from '../hooks/useDocumentTitle';

function Row({ product }) {
  const wishlist = useWishlist();
  const [size, setSize] = useState(null);
  const out = product.availableQty <= 0;
  const move = () => {
    if (product.sizes.length && !size) return toast.error('Please select a size');
    return wishlist.moveToCart(product._id, { size, color: product.colors[0], quantity: 1 });
  };
  return (
    <motion.li layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60 }} className="glass flex flex-col gap-5 rounded-3xl p-4 sm:flex-row sm:items-center">
      <Link to={`/product/${product.slug}`} className="h-40 w-full shrink-0 overflow-hidden rounded-2xl sm:h-32 sm:w-32"><img src={imgUrl(product.images[0])} alt={product.name} className={`h-full w-full object-cover ${out ? 'grayscale opacity-60' : ''}`} /></Link>
      <div className="flex-1 space-y-2">
        <Link to={`/product/${product.slug}`} className="font-display text-xl font-semibold hover:text-gold">{product.name}</Link>
        <p className="text-sm text-beige/60">{product.brand} · {product.shoeType}</p>
        <div className="flex items-baseline gap-2"><span className="text-lg font-bold text-gold">{money(product.finalPrice)}</span>{product.discountPercent > 0 && <span className="text-sm text-beige/50 line-through">{money(product.price)}</span>}</div>
        <StockBadge product={product} compact />
        <div className="flex flex-wrap gap-1.5">{product.sizes.map((s) => <button key={s} disabled={out} onClick={() => setSize(s)} className={`chip ${size === s ? 'chip-active' : ''}`}>{s}</button>)}</div>
      </div>
      <div className="flex gap-2 sm:flex-col">
        <button onClick={move} disabled={out} className="btn-primary flex-1 !py-2.5 text-sm"><FiShoppingBag /> Move to Cart</button>
        <button onClick={() => wishlist.toggle(product._id)} className="btn-ghost flex-1 !py-2.5 text-sm"><FiTrash2 /> Remove</button>
      </div>
    </motion.li>
  );
}

export default function Wishlist() {
  useDocumentTitle('Wishlist');
  const { items, loading } = useWishlist();
  if (loading && !items.length) return <Spinner full />;
  return (
    <div className="section py-10">
      <h1 className="mb-8 text-4xl font-bold">My <span className="gold-text">Wishlist</span> <span className="text-xl text-beige/50">({items.length})</span></h1>
      {items.length === 0 ? <EmptyState icon={<FiHeart />} title="Your wishlist is empty" text="Tap the heart on any shoe to save it for later." cta="Start exploring" to="/men" /> : (
        <ul className="space-y-4"><AnimatePresence>{items.map((p) => <Row key={p._id} product={p} />)}</AnimatePresence></ul>
      )}
    </div>
  );
}
