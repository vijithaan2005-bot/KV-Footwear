import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiHeart, FiShoppingBag, FiZap } from 'react-icons/fi';
import { FaHeart, FaStar } from 'react-icons/fa';
import Spinner from '../components/ui/Spinner';
import StarRating from '../components/ui/StarRating';
import StockBadge from '../components/ui/StockBadge';
import QuantitySelector from '../components/ui/QuantitySelector';
import { productApi } from '../services/endpoints';
import { getErr, imgUrl, money } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import useRequireAuth from '../hooks/useRequireAuth';
import useInterval from '../hooks/useInterval';
import useDocumentTitle from '../hooks/useDocumentTitle';

function Gallery({ images, name, out }) {
  const [i, setI] = useState(0);
  const [origin, setOrigin] = useState('50% 50%');
  const [zoom, setZoom] = useState(false);
  return (
    <div>
      <div
        className="glass relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl"
        onMouseEnter={() => setZoom(true)} onMouseLeave={() => setZoom(false)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
      >
        <AnimatePresence mode="wait">
          <motion.img key={i} src={imgUrl(images[i])} alt={`${name} view ${i + 1}`} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: zoom ? 1.8 : 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
            style={{ transformOrigin: origin }} className={`h-full w-full object-cover ${out ? 'grayscale opacity-60' : ''}`} />
        </AnimatePresence>
      </div>
      {images.length > 1 && (
        <div className="mt-4 flex gap-3">
          {images.map((src, idx) => (
            <button key={idx} onClick={() => setI(idx)} aria-label={`Show image ${idx + 1}`} className={`h-20 w-20 overflow-hidden rounded-2xl border-2 transition ${i === idx ? 'border-gold' : 'border-white/10 opacity-70 hover:opacity-100'}`}>
              <img src={imgUrl(src)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Reviews({ product, onAdded }) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await productApi.review(product._id, { rating, comment }); toast.success('Thanks for your review!'); setComment(''); onAdded(); }
    catch (err) { toast.error(getErr(err)); } finally { setBusy(false); }
  };

  return (
    <section className="mt-16">
      <h2 className="mb-6 text-3xl font-bold">Customer reviews</h2>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {product.reviews.length === 0 && <p className="text-beige/70">No reviews yet. Be the first to share your thoughts.</p>}
          {product.reviews.map((r) => (
            <div key={r._id} className="glass rounded-2xl p-5">
              <div className="flex items-center justify-between"><strong>{r.name}</strong><StarRating value={r.rating} /></div>
              {r.comment && <p className="mt-2 text-sm text-beige/80">{r.comment}</p>}
              <p className="mt-2 text-xs text-beige/50">{new Date(r.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
            </div>
          ))}
        </div>
        <div className="glass h-fit rounded-2xl p-6">
          <h3 className="mb-4 text-xl font-semibold">Write a review</h3>
          {user ? (
            <form onSubmit={submit} className="space-y-4">
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className={n <= rating ? 'text-gold' : 'text-white/20'}><FaStar size={26} /></button>
                ))}
              </div>
              <textarea className="input min-h-[110px]" placeholder="How do they fit and feel?" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
              <button disabled={busy} className="btn-primary w-full">{busy ? 'Submitting…' : 'Submit review'}</button>
            </form>
          ) : <p className="text-sm text-beige/70"><Link to="/login" className="text-gold underline">Log in</Link> to write a review.</p>}
        </div>
      </div>
    </section>
  );
}

export default function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const cart = useCart();
  const wishlist = useWishlist();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const [qty, setQty] = useState(1);
  const lastStatus = useRef(null);
  useDocumentTitle(product?.name);

  const load = useCallback(async (quiet = false) => {
    try {
      const { data } = await productApi.get(slug);
      const p = data.product;
      // live stock notifications (the server is the source of truth)
      if (quiet && lastStatus.current && lastStatus.current !== p.stockStatus) {
        if (p.stockStatus === 'out_of_stock') toast.error('Sorry! This product is currently Out of Stock.');
        else if (lastStatus.current === 'out_of_stock') toast.success('Back in Stock – Shop Now!');
        else if (p.stockStatus === 'low_stock') toast('This product is running low on stock!', { icon: '⚠️' });
      }
      lastStatus.current = p.stockStatus;
      setProduct(p);
      setQty((q) => Math.min(q, Math.max(p.availableQty, 1)));
      if (!quiet) setColor((c) => c || p.colors[0] || null);
    } catch (e) { if (!quiet) setError(getErr(e)); }
  }, [slug]);

  useEffect(() => { setProduct(null); setError(''); setSize(null); setQty(1); lastStatus.current = null; load(); }, [load]);
  useInterval(() => load(true), 20000);

  if (error) return <div className="section py-24 text-center"><p className="mb-6 text-xl text-red-300">{error}</p><Link to="/" className="btn-primary">Back home</Link></div>;
  if (!product) return <Spinner full label="Loading product…" />;

  const out = product.availableQty <= 0;
  const liked = wishlist.has(product._id);
  const needSize = () => { if (product.sizes.length && !size) { toast.error('Please select a size'); return true; } return false; };
  const addToCart = async () => { if (requireAuth('Log in to add items to your cart') && !needSize()) { if (await cart.add({ productId: product._id, size, color, quantity: qty })) load(true); } };
  const buyNow = () => { if (requireAuth('Log in to place an order') && !needSize()) navigate('/checkout', { state: { buyNow: [{ product, size, color, quantity: qty }] } }); };

  return (
    <div className="section py-10">
      <nav className="mb-6 text-sm text-beige/60" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-gold">Home</Link> / <Link to={`/${product.gender}`} className="hover:text-gold capitalize">{product.gender}</Link> / <span className="text-beige">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <Gallery images={product.images} name={product.name} out={out} />

        <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
          <div>
            <p className="text-sm uppercase tracking-widest text-caramel">{product.brand} · {product.shoeType}</p>
            <h1 className="mt-2 text-4xl font-bold">{product.name}</h1>
            <div className="mt-3"><StarRating value={product.rating} count={product.numReviews} size={16} /></div>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-4xl font-bold text-gold">{money(product.finalPrice)}</span>
            {product.discountPercent > 0 && (<><span className="text-xl text-beige/50 line-through">{money(product.price)}</span><span className="rounded-full bg-gold px-3 py-1 text-sm font-bold text-choc-900">{product.discountPercent}% OFF</span></>)}
          </div>

          <StockBadge product={product} />
          <p className="leading-relaxed text-beige/80">{product.description}</p>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-beige/70">Size</h3>
            <div className="flex flex-wrap gap-2">{product.sizes.map((s) => <button key={s} disabled={out} onClick={() => setSize(s)} className={`chip !px-4 !py-2 text-sm ${size === s ? 'chip-active' : ''}`}>{s}</button>)}</div>
          </div>

          {product.colors.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-beige/70">Colour: <span className="text-gold normal-case">{color}</span></h3>
              <div className="flex flex-wrap gap-2">{product.colors.map((c) => <button key={c} onClick={() => setColor(c)} className={`chip !px-4 !py-2 text-sm ${color === c ? 'chip-active' : ''}`}>{c}</button>)}</div>
            </div>
          )}

          <div className="flex items-center gap-4">
            <QuantitySelector value={qty} max={product.availableQty} onChange={setQty} disabled={out} />
            {!out && <span className="text-sm text-beige/60">{product.availableQty} pairs available</span>}
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={addToCart} disabled={out} className="btn-ghost flex-1"><FiShoppingBag /> Add to Cart</button>
            <button onClick={buyNow} disabled={out} className="btn-primary flex-1"><FiZap /> Buy Now</button>
            <motion.button whileTap={{ scale: 0.85 }} onClick={() => requireAuth('Log in to save items') && wishlist.toggle(product._id)} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'} className={`grid h-12 w-12 place-items-center rounded-full border transition ${liked ? 'border-red-400 text-red-400' : 'border-white/20 hover:border-gold'}`}>
              {liked ? <FaHeart /> : <FiHeart />}
            </motion.button>
          </div>
        </motion.div>
      </div>

      <Reviews product={product} onAdded={() => load(true)} />
    </div>
  );
}
