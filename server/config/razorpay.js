const Razorpay = require('razorpay');

let instance = null;

/** 'test' | 'live' | null (null = keys missing or still the placeholder from .env.example) */
exports.razorpayMode = () => {
  const id = process.env.RAZORPAY_KEY_ID || '';
  if (!id || !process.env.RAZORPAY_KEY_SECRET || id.includes('xxxx')) return null;
  return id.startsWith('rzp_live_') ? 'live' : 'test';
};

exports.getRazorpay = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET || RAZORPAY_KEY_ID.includes('xxxx')) return null;
  if (!instance) instance = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
  return instance;
};
