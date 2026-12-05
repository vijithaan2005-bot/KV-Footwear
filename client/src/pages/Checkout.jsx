import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiCreditCard, FiDollarSign } from 'react-icons/fi';
import Spinner from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { orderApi } from '../services/endpoints';
import { getErr, imgUrl, money } from '../services/api';
import { shippingFor } from '../services/constants';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FIELDS = [
  ['name', 'Full name', 'text', 'sm:col-span-2'], ['email', 'Email', 'email', ''], ['phone', 'Phone number', 'tel', ''],
  ['address', 'Delivery address', 'text', 'sm:col-span-2'], ['city', 'City', 'text', ''], ['state', 'State', 'text', ''], ['pincode', 'Pincode', 'text', ''],
];

function validate(f) {
  const e = {};
  FIELDS.forEach(([k, label]) => { if (!String(f[k] || '').trim()) e[k] = `${label} is required`; });
  if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
  if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit mobile number';
  if (f.pincode && !/^\d{6}$/.test(f.pincode)) e.pincode = 'Enter a valid 6-digit pincode';
  return e;
}

const loadRazorpay = () => new Promise((resolve) => {
  if (window.Razorpay) return resolve(true);
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => resolve(true); s.onerror = () => resolve(false);
  document.body.appendChild(s);
});

export default function Checkout() {
  useDocumentTitle('Checkout');
  const { user } = useAuth();
  const { cart, refresh, loaded } = useCart();
  const navigate = useNavigate();
  const buyNow = useLocation().state?.buyNow; // "Buy Now" skips the cart
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', address: '', city: '', state: '', pincode: '' });
  const [errors, setErrors] = useState({});
  const [payment, setPayment] = useState('COD');
  const [placing, setPlacing] = useState(false);
  const done = useRef(false); // true once an order was placed: stops the empty-cart redirect from stealing the navigation
  const [pay, setPay] = useState({ loading: true, online: false, mode: null }); // is online payment switched on?
  useEffect(() => { orderApi.paymentConfig().then((r) => setPay({ loading: false, ...r.data })).catch(() => setPay({ loading: false, online: false, mode: null })); }, []);

  const items = useMemo(() => buyNow || cart.items.map((i) => ({ product: i.product, size: i.size, color: i.color, quantity: i.quantity })), [buyNow, cart.items]);
  const subtotal = items.reduce((s, i) => s + i.product.finalPrice * i.quantity, 0);
  const shipping = shippingFor(subtotal);

  // Wait for the cart to load: otherwise refreshing this page would bounce you back to the cart
  if (!buyNow && !loaded) return <Spinner full label="Loading your cart…" />;
  if (!items.length) return done.current ? null : <Navigate to="/cart" replace />;
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const place = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error('Please fix the highlighted fields');

    setPlacing(true);
    try {
      const body = { shippingAddress: form, paymentMethod: payment };
      if (buyNow) body.items = buyNow.map((i) => ({ productId: i.product._id, size: i.size, color: i.color, quantity: i.quantity }));
      const { data } = await orderApi.create(body);
      const { order, razorpay } = data;

      if (payment === 'COD') {
        done.current = true;                                              // the cart is about to become empty – that is expected now
        navigate(`/order-success/${order.orderId}`, { replace: true });
        toast.success('Order placed successfully!');
        refresh();
        return;
      }

      if (!(await loadRazorpay())) throw new Error('Could not load the payment gateway. Check your connection.');
      let paid = false;
      const rz = new window.Razorpay({
        key: razorpay.keyId, amount: razorpay.amount, currency: razorpay.currency, order_id: razorpay.orderId,
        name: 'KV Footwear', description: `Order ${order.orderId}`,
        prefill: { name: form.name, email: form.email, contact: form.phone }, theme: { color: '#c68642' },
        handler: async (resp) => {
          paid = true;
          try {
            await orderApi.verify({ orderId: order.orderId, ...resp });
            done.current = true;
            navigate(`/order-success/${order.orderId}`, { replace: true });
            toast.success('Payment successful!');
            refresh();
          } catch (err) { toast.error(getErr(err)); setPlacing(false); }
        },
        modal: {
          ondismiss: async () => {
            if (paid) return;
            await orderApi.paymentFailed(order.orderId).catch(() => {});
            toast.error('Payment cancelled. Your items were released.');
            setPlacing(false);
          },
        },
      });
      rz.on('payment.failed', async () => { await orderApi.paymentFailed(order.orderId).catch(() => {}); toast.error('Payment failed. Please try again.'); setPlacing(false); });
      rz.open();
    } catch (err) {
      toast.error(getErr(err));
      refresh(); // stock may have changed
      setPlacing(false);
    }
  };

  return (
    <form onSubmit={place} noValidate className="section grid gap-8 py-10 lg:grid-cols-[1fr_400px]">
      <div className="space-y-8">
        <h1 className="text-4xl font-bold"><span className="gold-text">Checkout</span></h1>

        <section className="glass rounded-3xl p-6">
          <h2 className="mb-5 text-2xl font-bold">Delivery details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(([k, label, type, span]) => (
              <div key={k} className={span}>
                <label htmlFor={k} className="label">{label}</label>
                <input id={k} type={type} value={form[k]} onChange={set(k)} className={`input ${errors[k] ? '!border-red-400' : ''}`} aria-invalid={!!errors[k]} autoComplete={k === 'name' ? 'name' : k} inputMode={k === 'phone' || k === 'pincode' ? 'numeric' : undefined} />
                {errors[k] && <p className="mt-1 text-xs text-red-300">{errors[k]}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="glass rounded-3xl p-6">
          <h2 className="mb-5 text-2xl font-bold">Payment</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[['COD', 'Cash on Delivery', 'Pay when your order arrives', FiDollarSign], ['RAZORPAY', 'Online Payment', pay.online ? 'UPI, cards & netbanking (Razorpay)' : pay.loading ? 'Checking…' : 'Temporarily unavailable – please use Cash on Delivery', FiCreditCard]].map(([v, t, d, Icon]) => {
              const disabled = v === 'RAZORPAY' && !pay.online;
              return (
                <label key={v} className={`flex items-start gap-3 rounded-2xl border p-4 transition ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${payment === v ? 'border-gold bg-gold/10' : 'border-white/10 hover:border-white/30'}`}>
                  <input type="radio" name="payment" value={v} checked={payment === v} disabled={disabled} onChange={() => setPayment(v)} className="mt-1 accent-gold" />
                  <span><span className="flex items-center gap-2 font-semibold"><Icon className="text-gold" />{t}{v === 'RAZORPAY' && pay.online && pay.mode === 'test' && <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">Test mode</span>}</span><span className="text-sm text-beige/60">{d}</span></span>
                </label>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="glass h-fit rounded-3xl p-6 lg:sticky lg:top-24">
        <h2 className="mb-5 text-2xl font-bold">Order summary</h2>
        <ul className="max-h-80 space-y-4 overflow-y-auto pr-1">
          {items.map((i, idx) => (
            <li key={idx} className="flex gap-3">
              <img src={imgUrl(i.product.images[0])} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <div className="flex-1 text-sm"><p className="font-semibold leading-snug">{i.product.name}</p><p className="text-beige/60">{i.size ? `Size ${i.size} · ` : ''}Qty {i.quantity}</p></div>
              <span className="text-sm font-semibold">{money(i.product.finalPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-3 border-t border-white/10 pt-5 text-sm">
          <div className="flex justify-between"><dt className="text-beige/70">Subtotal</dt><dd>{money(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-beige/70">Shipping</dt><dd>{shipping ? money(shipping) : <span className="text-emerald-300">Free</span>}</dd></div>
          <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd className="text-gold">{money(subtotal + shipping)}</dd></div>
        </dl>
        <button disabled={placing} className="btn-primary mt-6 w-full">{placing ? 'Placing order…' : payment === 'COD' ? 'Place Order' : 'Pay Now'}</button>
        <Link to={buyNow ? '/men' : '/cart'} className="mt-3 block text-center text-sm text-beige/60 hover:text-gold">← Back</Link>
      </aside>
    </form>
  );
}
