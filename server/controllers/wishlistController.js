const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { addItem } = require('./cartController');

async function load(userId) {
  const w = await Wishlist.findOne({ user: userId }).populate({ path: 'products', select: '-reviews', match: { isActive: true } });
  const products = w ? w.products.filter(Boolean) : [];
  return { products, count: products.length };
}

exports.getWishlist = asyncHandler(async (req, res) => res.json({ success: true, wishlist: await load(req.user._id) }));

exports.addToWishlist = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.body.productId, isActive: true }))) throw new ApiError(404, 'Product not found');
  await Wishlist.updateOne({ user: req.user._id }, { $addToSet: { products: req.body.productId } }, { upsert: true });
  res.status(201).json({ success: true, wishlist: await load(req.user._id) });
});

exports.removeFromWishlist = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json({ success: true, wishlist: await load(req.user._id) });
});

// Adds to cart (validating size + stock), then removes from the wishlist
exports.moveToCart = asyncHandler(async (req, res) => {
  await addItem(req.user._id, { ...req.body, productId: req.params.productId });
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json({ success: true, wishlist: await load(req.user._id), message: 'Moved to cart' });
});
