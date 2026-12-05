const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ContactMessage = require('../models/ContactMessage');
const ApiError = require('../utils/ApiError');
const { getRazorpay, razorpayMode } = require('../config/razorpay');
const asyncHandler = require('../utils/asyncHandler');

const LOW = { $and: [{ $gt: ['$availableQty', 0] }, { $lte: ['$availableQty', '$lowStockThreshold'] }] };

// Online orders that were never paid (failed / abandoned) are not real orders or sales.
const NOT_FAILED = { paymentStatus: { $ne: 'failed' } };
const REAL_SALE = { status: { $ne: 'Cancelled' }, $or: [{ paymentMethod: 'COD' }, { paymentStatus: 'paid' }] };
const IST = 'Asia/Kolkata';
const dayKey = (d) => d.toLocaleDateString('en-CA', { timeZone: IST }); // YYYY-MM-DD

exports.getStats = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 6 * 24 * 3600 * 1000);
  since.setHours(0, 0, 0, 0);
  const [totalProducts, totalCustomers, totalOrders, sales, lowStock, outOfStock, recentOrders, daily, attention, unreadMessages] = await Promise.all([
    Product.countDocuments(),
    User.countDocuments({ role: 'user' }),
    Order.countDocuments(NOT_FAILED),
    Order.aggregate([{ $match: REAL_SALE }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Product.countDocuments({ isActive: true, $expr: LOW }),
    Product.countDocuments({ isActive: true, availableQty: 0 }),
    Order.find(NOT_FAILED).populate('user', 'name').sort({ createdAt: -1 }).limit(6),
    Order.aggregate([
      { $match: { ...REAL_SALE, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: IST } }, total: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
    ]),
    Product.find({ isActive: true, $expr: { $lte: ['$availableQty', '$lowStockThreshold'] } }).select('name images availableQty lowStockThreshold slug').sort({ availableQty: 1 }).limit(6),
    ContactMessage.countDocuments({ isRead: false }),
  ]);

  const byDay = new Map(daily.map((d) => [d._id, d]));
  const salesByDay = Array.from({ length: 7 }, (_, i) => {
    const key = dayKey(new Date(Date.now() - (6 - i) * 24 * 3600 * 1000));
    return { date: key, total: byDay.get(key)?.total || 0, orders: byDay.get(key)?.orders || 0 };
  });

  res.json({
    success: true,
    stats: { totalProducts, totalCustomers, totalOrders, totalSales: sales[0]?.total || 0, lowStock, outOfStock, unreadMessages },
    salesByDay, recentOrders, attention,
    payments: { online: !!getRazorpay(), mode: razorpayMode(), webhook: !!process.env.RAZORPAY_WEBHOOK_SECRET },
  });
});

// ?status=low | out | ok
exports.getInventory = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status === 'out') filter.availableQty = 0;
  else if (req.query.status === 'low') filter.$expr = LOW;
  else if (req.query.status === 'ok') filter.$expr = { $gt: ['$availableQty', '$lowStockThreshold'] };
  const products = await Product.find(filter).select('name slug images brand gender shoeType availableQty totalStock lowStockThreshold finalPrice isActive backInStockAt').sort({ availableQty: 1 });
  res.json({ success: true, products });
});

exports.getCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'user' }).sort({ createdAt: -1 });
  const counts = await Order.aggregate([{ $match: { status: { $ne: 'Cancelled' } } }, { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$totalAmount' } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c]));
  res.json({
    success: true,
    customers: customers.map((u) => ({ ...u.toPublic(), isActive: u.isActive, createdAt: u.createdAt, orders: map.get(String(u._id))?.orders || 0, spent: map.get(String(u._id))?.spent || 0 })),
  });
});

exports.toggleCustomer = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'user' });
  if (!user) throw new ApiError(404, 'Customer not found');
  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, isActive: user.isActive });
});

exports.getMessages = asyncHandler(async (req, res) =>
  res.json({ success: true, messages: await ContactMessage.find().sort({ createdAt: -1 }) }));

exports.markMessageRead = asyncHandler(async (req, res) => {
  const msg = await ContactMessage.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
  if (!msg) throw new ApiError(404, 'Message not found');
  res.json({ success: true, message: msg });
});
