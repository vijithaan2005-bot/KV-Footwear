const Order = require('../models/Order');
const { releaseStock } = require('./stock');

const EXPIRY_MINUTES = 15;

/** Online-payment orders hold stock until paid. Release it if payment never completes. */
async function expireUnpaidOrders() {
  const cutoff = new Date(Date.now() - EXPIRY_MINUTES * 60 * 1000);
  const stale = await Order.find({
    paymentMethod: 'RAZORPAY', paymentStatus: 'pending', status: 'Pending', createdAt: { $lt: cutoff },
  }).select('_id');

  for (const { _id } of stale) {
    // Claim atomically so stock is released exactly once.
    const claimed = await Order.findOneAndUpdate(
      { _id, status: 'Pending', paymentStatus: 'pending' },
      { status: 'Cancelled', paymentStatus: 'failed', $push: { statusHistory: { status: 'Cancelled', note: 'Payment not completed in time' } } }
    );
    if (claimed) await releaseStock(claimed.items);
  }
}

exports.start = () => {
  const timer = setInterval(() => expireUnpaidOrders().catch((e) => console.error('Order cleanup failed:', e.message)), 5 * 60 * 1000);
  timer.unref();
};
