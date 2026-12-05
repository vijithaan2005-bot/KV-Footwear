const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateOrderId = require('../utils/generateOrderId');
const { reserveStock, releaseStock } = require('../utils/stock');
const { getRazorpay, razorpayMode } = require('../config/razorpay');

const CANCELLABLE = ['Pending', 'Confirmed'];

function validateAddress(a = {}) {
  const required = ['name', 'email', 'phone', 'address', 'city', 'state', 'pincode'];
  const missing = required.filter((k) => !String(a[k] || '').trim());
  if (missing.length) throw new ApiError(400, `Missing delivery details: ${missing.join(', ')}`);
  if (!/^\S+@\S+\.\S+$/.test(a.email)) throw new ApiError(400, 'Enter a valid email address');
  if (!/^[6-9]\d{9}$/.test(a.phone)) throw new ApiError(400, 'Enter a valid 10-digit phone number');
  if (!/^\d{6}$/.test(a.pincode)) throw new ApiError(400, 'Enter a valid 6-digit pincode');
}

// Atomically flips an order to Cancelled (once) and returns stock. Safe against double-clicks / races.
async function cancelAndRestock(filter, note) {
  const claimed = await Order.findOneAndUpdate(
    filter,
    { status: 'Cancelled', $push: { statusHistory: { status: 'Cancelled', note } } },
    { new: false }
  );
  if (claimed) await releaseStock(claimed.items);
  return claimed;
}

// Tells the checkout page whether online payment is switched on (no secrets are exposed).
exports.paymentConfig = (req, res) => res.json({ success: true, online: !!getRazorpay(), mode: razorpayMode() });

exports.createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = 'COD' } = req.body;
  let { items } = req.body;
  validateAddress(shippingAddress);
  if (!['COD', 'RAZORPAY'].includes(paymentMethod)) throw new ApiError(400, 'Invalid payment method');
  const razorpay = paymentMethod === 'RAZORPAY' ? getRazorpay() : null;
  if (paymentMethod === 'RAZORPAY' && !razorpay) throw new ApiError(503, 'Online payment is not configured yet. Please choose Cash on Delivery.');

  // "Buy Now" sends items directly; otherwise checkout from the saved cart.
  let fromCart = false;
  if (!Array.isArray(items) || !items.length) {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || !cart.items.length) throw new ApiError(400, 'Your cart is empty');
    items = cart.items.map((i) => ({ productId: i.product, size: i.size, color: i.color, quantity: i.quantity }));
    fromCart = true;
  }

  // Prices ALWAYS come from the database, never from the client.
  const ids = [...new Set(items.map((i) => String(i.productId)))];
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid product in order');
  const products = await Product.find({ _id: { $in: ids }, isActive: true });
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = items.map((i) => {
    const p = byId.get(String(i.productId));
    if (!p) throw new ApiError(404, 'A product in your order is no longer available.');
    const quantity = Number(i.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError(400, 'Invalid quantity');
    if (p.sizes.length && !p.sizes.includes(Number(i.size))) throw new ApiError(400, `Please select a valid size for ${p.name}`);
    return { product: p._id, name: p.name, image: p.images[0], size: i.size ? Number(i.size) : undefined, color: i.color, quantity, price: p.finalPrice };
  });

  const lines = orderItems.map((i) => ({ product: i.product, quantity: i.quantity }));
  await reserveStock(lines); // atomic, throws a friendly 409 if anything is short

  const subtotal = orderItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const freeAbove = Number(process.env.FREE_SHIPPING_ABOVE || 1999);
  const shippingFee = subtotal >= freeAbove ? 0 : Number(process.env.SHIPPING_FEE || 99);
  const isCOD = paymentMethod === 'COD';

  let order;
  try {
    order = await Order.create({
      orderId: generateOrderId(), user: req.user._id, items: orderItems, shippingAddress,
      paymentMethod, paymentStatus: 'pending', subtotal, shippingFee, totalAmount: subtotal + shippingFee,
      status: isCOD ? 'Confirmed' : 'Pending',
      statusHistory: [{ status: isCOD ? 'Confirmed' : 'Pending', note: isCOD ? 'Order placed (Cash on Delivery)' : 'Awaiting online payment' }],
    });
  } catch (err) {
    await releaseStock(lines);
    throw err;
  }

  let rzp;
  if (!isCOD) {
    try {
      const rzOrder = await razorpay.orders.create({ amount: Math.round(order.totalAmount * 100), currency: 'INR', receipt: order.orderId });
      order.razorpay.orderId = rzOrder.id;
      await order.save();
      rzp = { orderId: rzOrder.id, amount: rzOrder.amount, currency: rzOrder.currency, keyId: process.env.RAZORPAY_KEY_ID };
    } catch (err) {
      await cancelAndRestock({ _id: order._id, status: 'Pending' }, 'Could not start online payment');
      throw new ApiError(502, 'Could not start online payment. Please try again.');
    }
  }

  if (fromCart && isCOD) await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.status(201).json({ success: true, order, razorpay: rzp });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findOne({ orderId, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentStatus === 'paid') return res.json({ success: true, order });
  if (order.status === 'Cancelled') throw new ApiError(409, 'This order expired or was cancelled. If money was deducted it will be refunded.');
  if (order.razorpay.orderId !== razorpay_order_id) throw new ApiError(400, 'Payment does not match this order');

  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  const valid = razorpay_signature && expected.length === razorpay_signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));
  if (!valid) throw new ApiError(400, 'Payment verification failed');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'Pending' },
    { paymentStatus: 'paid', status: 'Confirmed', 'razorpay.paymentId': razorpay_payment_id, 'razorpay.signature': razorpay_signature,
      $push: { statusHistory: { status: 'Confirmed', note: 'Payment received' } } },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This order can no longer be confirmed');
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json({ success: true, order: updated });
});

// Called by the frontend when the Razorpay popup is dismissed / fails, so stock is freed immediately.
/* Razorpay calls this server-to-server. Configure it in Razorpay Dashboard → Webhooks (events: payment.captured, order.paid)
   with the same secret as RAZORPAY_WEBHOOK_SECRET. The raw body is signature-checked, so it cannot be forged. */
exports.razorpayWebhook = asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new ApiError(503, 'Webhook is not configured');
  const sig = String(req.headers['x-razorpay-signature'] || '');
  const expected = crypto.createHmac('sha256', secret).update(req.rawBody || '').digest('hex');
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) throw new ApiError(400, 'Invalid signature');

  const { event, payload } = req.body || {};
  if (event === 'payment.captured' || event === 'order.paid') {
    const pay = payload?.payment?.entity;
    const rzOrderId = pay?.order_id || payload?.order?.entity?.id;
    const order = rzOrderId && (await Order.findOne({ 'razorpay.orderId': rzOrderId }));
    if (order && order.paymentStatus !== 'paid') {
      if (order.status === 'Pending') {
        await Order.updateOne({ _id: order._id, status: 'Pending' }, {
          paymentStatus: 'paid', status: 'Confirmed', 'razorpay.paymentId': pay?.id,
          $push: { statusHistory: { status: 'Confirmed', note: 'Payment confirmed by Razorpay' } },
        });
      } else {
        // money arrived after the order expired / was cancelled (stock already released): flag it for a manual refund
        await Order.updateOne({ _id: order._id }, {
          paymentStatus: 'paid', 'razorpay.paymentId': pay?.id,
          $push: { statusHistory: { status: order.status, note: 'Payment received after the order was cancelled – refund required' } },
        });
      }
    }
  }
  res.json({ success: true });
});

exports.paymentFailed = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.orderId, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, paymentMethod: 'RAZORPAY', paymentStatus: 'pending', status: 'Pending' },
    { status: 'Cancelled', paymentStatus: 'failed', $push: { statusHistory: { status: 'Cancelled', note: 'Payment failed or was dismissed' } } }
  );
  if (claimed) await releaseStock(claimed.items);
  res.json({ success: true });
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id, $nor: [{ paymentMethod: 'RAZORPAY', paymentStatus: 'failed' }] }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

exports.getOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await Order.findOne(mongoose.isValidObjectId(id) ? { _id: id } : { orderId: id }).populate('user', 'name email phone');
  if (!order) throw new ApiError(404, 'Order not found');
  const ownerId = String(order.user._id || order.user);
  if (req.user.role !== 'admin' && ownerId !== String(req.user._id)) throw new ApiError(403, 'Not your order');
  res.json({ success: true, order });
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.orderId, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  const claimed = await cancelAndRestock({ _id: order._id, status: { $in: CANCELLABLE } }, 'Cancelled by customer');
  if (!claimed) throw new ApiError(400, `Orders that are ${order.status.toLowerCase()} cannot be cancelled`);
  res.json({ success: true, order: await Order.findById(order._id) });
});

/* ---------------- admin ---------------- */
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const IST_DAY = (d, end) => new Date(`${d}T${end ? '23:59:59.999' : '00:00:00'}+05:30`); // dates are interpreted as India time
const unpaidOnline = (o) => o.paymentMethod === 'RAZORPAY' && o.paymentStatus !== 'paid';

// ?status & q & sort=newest|oldest|amount_desc|amount_asc & from/to=YYYY-MM-DD & page & limit(≤100)
exports.adminListOrders = asyncHandler(async (req, res) => {
  const S = (v) => (typeof v === 'string' ? v : '');
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const base = { paymentStatus: { $ne: 'failed' } };            // abandoned / failed online payments are not real orders
  const q = S(req.query.q).trim();
  if (q) base.orderId = new RegExp(escapeRe(q), 'i');
  const from = S(req.query.from), to = S(req.query.to);
  if (from || to) {
    base.createdAt = {};
    for (const [val, end, key] of [[from, false, '$gte'], [to, true, '$lte']]) {
      if (!val) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val) || Number.isNaN(IST_DAY(val, end).getTime())) throw new ApiError(400, 'Dates must look like 2026-12-31');
      base.createdAt[key] = IST_DAY(val, end);
    }
  }
  const filter = { ...base };
  if (Order.STATUSES.includes(S(req.query.status))) filter.status = req.query.status;

  const sorts = { newest: { createdAt: -1, _id: -1 }, oldest: { createdAt: 1, _id: 1 }, amount_desc: { totalAmount: -1, _id: -1 }, amount_asc: { totalAmount: 1, _id: 1 } };
  const [orders, total, grouped] = await Promise.all([
    Order.find(filter).populate('user', 'name email').sort(sorts[S(req.query.sort)] || sorts.newest).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
    Order.aggregate([{ $match: base }, { $group: { _id: '$status', n: { $sum: 1 } } }]), // per-status counts for the tabs (ignores the status filter)
  ]);
  const counts = Object.fromEntries(Order.STATUSES.map((st) => [st, 0]));
  grouped.forEach((g) => { counts[g._id] = g.n; });
  res.json({ success: true, orders, total, page, pages: Math.ceil(total / limit), counts });
});

// Changes ONE order (the one in the URL) – nothing else is touched.
exports.adminUpdateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  if (!Order.STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status === 'Cancelled') throw new ApiError(400, 'A cancelled order cannot be changed');
  if (order.status === 'Delivered' && status !== 'Delivered') throw new ApiError(400, 'A delivered order cannot be changed');

  if (status === 'Cancelled') {
    const claimed = await cancelAndRestock({ _id: order._id, status: { $nin: ['Cancelled', 'Delivered'] } }, note || 'Cancelled by admin');
    if (!claimed) throw new ApiError(409, 'Order could not be cancelled');
    if (order.paymentStatus === 'paid') await Order.updateOne({ _id: order._id }, { paymentStatus: 'refunded' });
    return res.json({ success: true, order: await Order.findById(order._id).populate('user', 'name email') });
  }
  if (status === order.status) return res.json({ success: true, order: await Order.findById(order._id).populate('user', 'name email') });
  if (unpaidOnline(order) && status !== 'Pending') throw new ApiError(400, 'This online order has not been paid yet, so it cannot be moved forward.');

  const set = { status };
  if (status === 'Delivered') set.paymentStatus = 'paid'; // COD is collected on delivery
  // atomic: if the customer cancelled a moment ago the update is refused instead of overwriting the cancellation
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: { $nin: ['Cancelled', 'Delivered'] } },
    { $set: set, $push: { statusHistory: { status, note } } },
    { new: true }
  ).populate('user', 'name email');
  if (!updated) throw new ApiError(409, 'This order was just cancelled or delivered, so it can no longer be updated.');
  res.json({ success: true, order: updated });
});

// Applies ONE status to the orders you ticked. Each order is checked and updated on its own; problems are reported per order.
exports.adminBulkStatus = asyncHandler(async (req, res) => {
  const { ids, status, note } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) throw new ApiError(400, 'Tick at least one order');
  if (ids.length > 200) throw new ApiError(400, 'Please select 200 orders or fewer at a time');
  if (!Order.STATUSES.includes(status) || status === 'Cancelled') throw new ApiError(400, 'Bulk update supports Pending, Confirmed, Processing, Shipped and Delivered. Cancel orders one at a time.');

  const result = { updated: [], skipped: [], failed: [] };
  for (const id of [...new Set(ids)]) {
    if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) { result.failed.push({ id: String(id), reason: 'Invalid order' }); continue; }
    const order = await Order.findById(id).select('orderId status paymentMethod paymentStatus');
    if (!order) { result.failed.push({ id, reason: 'Order not found' }); continue; }
    if (order.status === status) { result.skipped.push({ orderId: order.orderId, reason: `Already ${status}` }); continue; }
    if (['Cancelled', 'Delivered'].includes(order.status)) { result.skipped.push({ orderId: order.orderId, reason: `${order.status} orders cannot be changed` }); continue; }
    if (unpaidOnline(order) && status !== 'Pending') { result.skipped.push({ orderId: order.orderId, reason: 'Online payment not received yet' }); continue; }
    const set = { status };
    if (status === 'Delivered') set.paymentStatus = 'paid';
    const upd = await Order.findOneAndUpdate({ _id: id, status: { $nin: ['Cancelled', 'Delivered'] } }, { $set: set, $push: { statusHistory: { status, note: note || 'Updated together with other orders' } } }, { new: true });
    if (upd) result.updated.push({ id, orderId: order.orderId }); else result.skipped.push({ orderId: order.orderId, reason: 'Order changed just now' });
  }
  res.json({ success: true, ...result });
});
