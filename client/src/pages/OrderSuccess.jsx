import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiCheck } from 'react-icons/fi';
import Spinner from '../components/ui/Spinner';
import { orderApi } from '../services/endpoints';
import { getErr, imgUrl, money } from '../services/api';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function OrderSuccess() {
  useDocumentTitle('Order confirmed');
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { orderApi.get(orderId).then((r) => setOrder(r.data.order)).catch((e) => setError(getErr(e))); }, [orderId]);

  if (error) return <div className="section py-24 text-center text-red-300">{error}</div>;
  if (!order) return <Spinner full />;
  const a = order.shippingAddress;

  return (
    <div className="section max-w-3xl py-12">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }} className="mx-auto mb-6 grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-beige to-gold text-4xl text-choc-900 shadow-glow"><FiCheck /></motion.div>
      <h1 className="text-center text-4xl font-bold">Order <span className="gold-text">confirmed!</span></h1>
      <p className="mt-3 text-center text-beige/70">Thank you, {a.name.split(' ')[0]}. A confirmation will be sent to {a.email}.</p>

      <div className="glass mt-10 rounded-3xl p-6">
        <div className="flex flex-wrap justify-between gap-4 border-b border-white/10 pb-5 text-sm">
          <div><p className="text-beige/60">Order ID</p><p className="text-lg font-bold text-gold">{order.orderId}</p></div>
          <div><p className="text-beige/60">Payment</p><p className="font-semibold">{order.paymentMethod === 'COD' ? 'Cash on Delivery' : `Online (${order.paymentStatus})`}</p></div>
          <div><p className="text-beige/60">Status</p><p className="font-semibold">{order.status}</p></div>
        </div>
        <ul className="space-y-4 py-5">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex gap-4"><img src={imgUrl(i.image)} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <div className="flex-1 text-sm"><p className="font-semibold">{i.name}</p><p className="text-beige/60">{i.size ? `Size ${i.size} · ` : ''}Qty {i.quantity}</p></div>
              <span className="font-semibold">{money(i.price * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-white/10 pt-5 text-sm">
          <div className="flex justify-between"><dt className="text-beige/70">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-beige/70">Shipping</dt><dd>{order.shippingFee ? money(order.shippingFee) : 'Free'}</dd></div>
          <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd className="text-gold">{money(order.totalAmount)}</dd></div>
        </dl>
        <div className="mt-5 rounded-2xl bg-white/5 p-4 text-sm text-beige/80"><p className="mb-1 font-semibold text-beige">Delivering to</p>{a.name}, {a.address}, {a.city}, {a.state} – {a.pincode} · {a.phone}</div>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-4"><Link to="/orders" className="btn-primary">View my orders</Link><Link to="/" className="btn-ghost">Continue shopping</Link></div>
    </div>
  );
}
