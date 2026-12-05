const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

async function buildResponse(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({ path: 'items.product', select: '-reviews' });
  if (!cart) return { items: [], subtotal: 0, totalItems: 0 };

  // Drop items whose product was deleted
  const live = cart.items.filter((i) => i.product);
  if (live.length !== cart.items.length) { cart.items = live; await cart.save(); }

  const items = live.map((i) => {
    const p = i.product;
    const available = p.isActive && i.quantity <= p.availableQty;
    return {
      _id: i._id, product: p, size: i.size, color: i.color, quantity: i.quantity,
      lineTotal: p.finalPrice * i.quantity, maxQty: p.availableQty, available,
      message: !p.isActive || p.availableQty === 0 ? p.stockMessage : i.quantity > p.availableQty ? `Only ${p.availableQty} left` : null,
    };
  });
  return {
    items,
    subtotal: items.reduce((s, i) => s + i.lineTotal, 0),
    totalItems: items.reduce((s, i) => s + i.quantity, 0),
    hasUnavailable: items.some((i) => !i.available),
  };
}

function checkSelection(product, size, qty) {
  if (!product || !product.isActive) throw new ApiError(404, 'Product not found');
  if (!Number.isInteger(qty) || qty < 1) throw new ApiError(400, 'Quantity must be at least 1');
  if (product.sizes.length && !product.sizes.includes(Number(size))) throw new ApiError(400, 'Please select a valid size');
  if (product.availableQty === 0) throw new ApiError(409, product.stockMessage);
}

// Shared with the wishlist "move to cart" flow
async function addItem(userId, { productId, size, color, quantity = 1 }) {
  const qty = Number(quantity);
  const product = await Product.findById(productId);
  checkSelection(product, size, qty);

  const cart = (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });
  const sameProduct = cart.items.filter((i) => String(i.product) === String(productId));
  const inCart = sameProduct.reduce((s, i) => s + i.quantity, 0);
  if (inCart + qty > product.availableQty) {
    throw new ApiError(400, `Only ${product.availableQty} pair${product.availableQty > 1 ? 's' : ''} available${inCart ? ` (you already have ${inCart} in your cart)` : ''}`);
  }
  const existing = sameProduct.find((i) => i.size === (size ? Number(size) : undefined) && (i.color || '') === (color || ''));
  if (existing) existing.quantity += qty;
  else cart.items.push({ product: productId, size: size ? Number(size) : undefined, color, quantity: qty });
  await cart.save();
}

exports.addItem = addItem;
exports.getCart = asyncHandler(async (req, res) => res.json({ success: true, cart: await buildResponse(req.user._id) }));

exports.addToCart = asyncHandler(async (req, res) => {
  await addItem(req.user._id, req.body);
  res.status(201).json({ success: true, cart: await buildResponse(req.user._id) });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const qty = Number(req.body.quantity);
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart && cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');

  const product = await Product.findById(item.product);
  checkSelection(product, item.size, qty);
  const others = cart.items.filter((i) => String(i.product) === String(item.product) && !i._id.equals(item._id)).reduce((s, i) => s + i.quantity, 0);
  if (others + qty > product.availableQty) throw new ApiError(400, `Only ${product.availableQty} pair${product.availableQty > 1 ? 's' : ''} available`);

  item.quantity = qty;
  if (req.body.size !== undefined) {
    if (!product.sizes.includes(Number(req.body.size))) throw new ApiError(400, 'Please select a valid size');
    item.size = Number(req.body.size);
  }
  await cart.save();
  res.json({ success: true, cart: await buildResponse(req.user._id) });
});

exports.removeCartItem = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $pull: { items: { _id: req.params.itemId } } });
  res.json({ success: true, cart: await buildResponse(req.user._id) });
});

exports.clearCart = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json({ success: true, cart: await buildResponse(req.user._id) });
});
