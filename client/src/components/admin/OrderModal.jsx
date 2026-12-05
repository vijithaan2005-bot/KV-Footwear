import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal, Pill, fmtDateTime } from './ui';
import { adminApi } from '../../services/endpoints';
import { getErr, imgUrl, money } from '../../services/api';

const STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export default function OrderModal({ order, onClose, onChanged }) {
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  useEffect(() => { if (order) { setStatus(order.status); setNote(''); setConfirmCancel(false); } }, [order]);
  if (!order) return null;

  const final = ['Cancelled', 'Delivered'].includes(order.status);
  const a = order.shippingAddress;

  const update = async (next) => {
    setBusy(true);
    try {
      const { data } = await adminApi.updateOrderStatus(order._id, { status: next, note: note || undefined });
      toast.success(next === 'Cancelled' ? 'Order cancelled and stock returned' : `Order marked ${next}`);
      onChanged(data.order);
    } catch (e) { toast.error(getErr(e)); } finally { setBusy(false); setConfirmCancel(false); }
  };

  return (
    <Modal open onClose={onClose} title={`Order ${order.orderId}`} wide>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <section><h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-gold">Customer</h3>
            <p className="font-semibold">{a.name}</p><p className="text-sm text-beige/70">{a.email}</p><p className="text-sm text-beige/70">{a.phone}</p>
            <p className="mt-2 text-sm text-beige/80">{a.address}, {a.city}, {a.state} – {a.pincode}</p></section>
          <section><h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-gold">Payment</h3>
            <p className="text-sm">{order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online (Razorpay)'} · <Pill kind={order.paymentStatus}>{order.paymentStatus}</Pill></p>
            {order.razorpay?.paymentId && <p className="mt-1 text-xs text-beige/50">Payment ID: {order.razorpay.paymentId}</p>}
            <p className="mt-1 text-xs text-beige/50">Placed {fmtDateTime(order.createdAt)}</p></section>
          <section><h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-gold">History</h3>
            <ol className="space-y-2 border-l border-white/10 pl-4">{order.statusHistory.map((h, i) => (
              <li key={i} className="relative text-sm"><span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-gold" /><Pill>{h.status}</Pill> <span className="text-xs text-beige/50">{fmtDateTime(h.at)}</span>{h.note && <p className="text-xs text-beige/70">{h.note}</p>}</li>))}</ol></section>
        </div>

        <div className="space-y-5">
          <section><h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-gold">Items</h3>
            <ul className="space-y-3">{order.items.map((i, k) => (
              <li key={k} className="flex gap-3"><img src={imgUrl(i.image)} alt="" className="h-14 w-14 rounded-xl object-cover" />
                <div className="flex-1 text-sm"><p className="font-semibold">{i.name}</p><p className="text-beige/60">{i.size ? `Size ${i.size} · ` : ''}{i.color ? `${i.color} · ` : ''}Qty {i.quantity}</p></div>
                <span className="text-sm font-semibold">{money(i.price * i.quantity)}</span></li>))}</ul>
            <dl className="mt-4 space-y-1 border-t border-white/10 pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-beige/70">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-beige/70">Shipping</dt><dd>{order.shippingFee ? money(order.shippingFee) : 'Free'}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="text-gold">{money(order.totalAmount)}</dd></div></dl></section>

          <section className="rounded-2xl bg-white/5 p-4">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gold">Update status</h3>
            {final ? <p className="text-sm text-beige/70">This order is <strong>{order.status.toLowerCase()}</strong> and can no longer be changed.</p> : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select aria-label="New status" value={status} onChange={(e) => setStatus(e.target.value)} className="input">{STATUSES.filter((s) => s !== 'Cancelled').map((s) => <option key={s}>{s}</option>)}</select>
                  <input aria-label="Note (optional)" className="input" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
                <div className="mt-4 flex flex-wrap justify-between gap-3">
                  {confirmCancel ? (
                    <span className="flex items-center gap-2 text-sm text-red-200">Cancel this order and return the stock?
                      <button disabled={busy} onClick={() => update('Cancelled')} className="btn-primary !px-4 !py-1.5 text-xs !from-red-300 !via-red-400 !to-red-500 !shadow-none">Yes, cancel</button>
                      <button onClick={() => setConfirmCancel(false)} className="btn-ghost !px-4 !py-1.5 text-xs">No</button></span>
                  ) : <button onClick={() => setConfirmCancel(true)} className="btn-ghost !py-2 text-sm text-red-300">Cancel order</button>}
                  <button disabled={busy || status === order.status} onClick={() => update(status)} className="btn-primary !py-2 text-sm">{busy ? 'Saving…' : 'Update status'}</button>
                </div>
              </>)}
          </section>
        </div>
      </div>
    </Modal>
  );
}
