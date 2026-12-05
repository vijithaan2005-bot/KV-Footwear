import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiArrowLeft, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import QuantitySelector from '../components/ui/QuantitySelector';
import { useCart } from '../context/CartContext';
import { imgUrl, money } from '../services/api';
import { shippingFor, FREE_SHIPPING_ABOVE } from '../services/constants';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function Cart() {
  useDocumentTitle('Cart');
  const navigate = useNavigate();
  const { cart, loading, update, remove } = useCart();
  if (loading && !cart.items.length) return <Spinner full />;

  const shipping = shippingFor(cart.subtotal);
  const total = cart.subtotal + shipping;

  return (
    <div className="section py-10">
      <h1 className="mb-8 text-4xl font-bold">Shopping <span className="gold-text">Cart</span></h1>
      {cart.items.length === 0 ? <EmptyState icon={<FiShoppingBag />} title="Your cart is empty" text="Add a pair you love and it will show up here." cta="Continue shopping" to="/men" /> : (
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-4">
            <AnimatePresence>
              {cart.items.map((item) => {
                const p = item.product;
                return (
                  <motion.li layout key={item._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -80 }} className={`glass flex flex-col gap-4 rounded-3xl p-4 sm:flex-row ${item.available ? '' : 'border-red-400/40'}`}>
                    <Link to={`/product/${p.slug}`} className="h-36 w-full shrink-0 overflow-hidden rounded-2xl sm:w-36"><img src={imgUrl(p.images[0])} alt={p.name} className="h-full w-full object-cover" /></Link>
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div><Link to={`/product/${p.slug}`} className="font-display text-xl font-semibold hover:text-gold">{p.name}</Link><p className="text-sm text-beige/60">{p.brand}{item.color ? ` · ${item.color}` : ''}</p></div>
                        <button onClick={() => remove(item._id)} aria-label={`Remove ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full text-beige/70 transition hover:bg-red-500/20 hover:text-red-300"><FiTrash2 /></button>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm"><span className="text-beige/70">Size</span>
                          <select value={item.size ?? ''} onChange={(e) => update(item._id, { quantity: item.quantity, size: Number(e.target.value) })} className="input !w-auto !py-1.5 text-sm">
                            {p.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </label>
                        <QuantitySelector value={item.quantity} max={item.maxQty} onChange={(q) => update(item._id, { quantity: q })} />
                        <span className="ml-auto text-lg font-bold text-gold">{money(item.lineTotal)}</span>
                      </div>
                      {item.message && <p className={`flex items-center gap-2 text-sm ${item.available ? 'text-amber-300' : 'text-red-300'}`}><FiAlertTriangle /> {item.message}</p>}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          <aside className="glass h-fit rounded-3xl p-6 lg:sticky lg:top-24">
            <h2 className="mb-5 text-2xl font-bold">Order summary</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-beige/70">Subtotal ({cart.totalItems} items)</dt><dd>{money(cart.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-beige/70">Shipping</dt><dd>{shipping === 0 ? <span className="text-emerald-300">Free</span> : money(shipping)}</dd></div>
              {shipping > 0 && <p className="text-xs text-beige/60">Add {money(FREE_SHIPPING_ABOVE - cart.subtotal)} more for free delivery.</p>}
              <div className="flex justify-between border-t border-white/10 pt-4 text-lg font-bold"><dt>Total</dt><dd className="text-gold">{money(total)}</dd></div>
            </dl>
            {cart.hasUnavailable && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">Some items are out of stock or exceed what is available. Please update them to continue.</p>}
            <button onClick={() => navigate('/checkout')} disabled={cart.hasUnavailable} className="btn-primary mt-6 w-full">Proceed to Checkout</button>
            <Link to="/men" className="btn-ghost mt-3 w-full"><FiArrowLeft /> Continue Shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
