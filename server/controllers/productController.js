const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const csv = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

// Accepts arrays, JSON strings ('["a","b"]') or comma-separated strings (multipart forms).
function parseList(v) {
  if (v === undefined || v === null || v === '') return [];
  if (Array.isArray(v)) return v;
  try { const j = JSON.parse(v); if (Array.isArray(j)) return j; } catch (e) { /* fall through */ }
  return csv(v);
}

/* ---------------- public ---------------- */
exports.getProducts = asyncHandler(async (req, res) => {
  const S = (v) => (typeof v === 'string' ? v : undefined); // query params must be plain strings
  const { gender, category, shoeType, brand, color, size, minPrice, maxPrice, q, sort, inStock } = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, S(v)]));
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 12, 48);

  const filter = { isActive: true };
  if (gender) filter.gender = gender;
  if (category) { const c = await Category.findOne({ slug: category }); filter.category = c ? c._id : null; }
  if (shoeType) filter.shoeType = { $in: csv(shoeType) };
  if (brand) filter.brand = { $in: csv(brand) };
  if (color) filter.colors = { $in: csv(color).map((c) => new RegExp(`^${c}$`, 'i')) };
  if (size) filter.sizes = { $in: csv(size).map(Number) };
  if (minPrice || maxPrice) {
    filter.finalPrice = {};
    if (minPrice) filter.finalPrice.$gte = Number(minPrice);
    if (maxPrice) filter.finalPrice.$lte = Number(maxPrice);
  }
  if (inStock === 'true') filter.availableQty = { $gt: 0 };
  if (q) filter.$text = { $search: q };

  const sorts = {
    price_asc: { finalPrice: 1 }, price_desc: { finalPrice: -1 },
    popularity: { popularity: -1 }, rating: { rating: -1 }, newest: { createdAt: -1 },
  };

  const [products, total] = await Promise.all([
    Product.find(filter).select('-reviews').sort(sorts[sort] || sorts.newest).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, products, total, page, pages: Math.ceil(total / limit) });
});

// Distinct filter options for the sidebar (brands, colours, types, sizes, price bounds)
exports.getFilterOptions = asyncHandler(async (req, res) => {
  const match = { isActive: true };
  if (req.query.gender) match.gender = req.query.gender;
  const [brands, colors, shoeTypes, sizes, price] = await Promise.all([
    Product.distinct('brand', match), Product.distinct('colors', match),
    Product.distinct('shoeType', match), Product.distinct('sizes', match),
    Product.aggregate([{ $match: match }, { $group: { _id: null, min: { $min: '$finalPrice' }, max: { $max: '$finalPrice' } } }]),
  ]);
  res.json({
    success: true, brands: brands.sort(), colors: colors.sort(), shoeTypes: shoeTypes.sort(),
    sizes: sizes.sort((a, b) => a - b), priceRange: price[0] ? { min: price[0].min, max: price[0].max } : { min: 0, max: 0 },
  });
});

exports.getProduct = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOne({ ...query, isActive: true }).populate('category', 'name gender slug');
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, product });
});

exports.addReview = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!(rating >= 1 && rating <= 5)) throw new ApiError(400, 'Rating must be between 1 and 5');
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  if (product.reviews.some((r) => String(r.user) === String(req.user._id))) throw new ApiError(400, 'You have already reviewed this product');

  product.reviews.push({ user: req.user._id, name: req.user.name, rating, comment: req.body.comment });
  product.numReviews = product.reviews.length;
  product.rating = Math.round((product.reviews.reduce((s, r) => s + r.rating, 0) / product.numReviews) * 10) / 10;
  await product.save();
  res.status(201).json({ success: true, product });
});

/* ---------------- admin ---------------- */
function buildFields(body) {
  const f = {};
  ['name', 'description', 'brand', 'gender', 'category', 'shoeType'].forEach((k) => { if (body[k] !== undefined) f[k] = body[k]; });
  ['price', 'discountPrice', 'lowStockThreshold'].forEach((k) => { if (body[k] !== undefined && body[k] !== '') f[k] = Number(body[k]); });
  if (body.sizes !== undefined) f.sizes = parseList(body.sizes).map(Number).filter(Boolean);
  if (body.colors !== undefined) f.colors = parseList(body.colors);
  if (body.isActive !== undefined) f.isActive = body.isActive === true || body.isActive === 'true';
  return f;
}

exports.adminListProducts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.gender) filter.gender = req.query.gender;
  if (req.query.q) filter.name = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const products = await Product.find(filter).select('-reviews').populate('category', 'name').sort({ createdAt: -1 });
  res.json({ success: true, products });
});

exports.createProduct = asyncHandler(async (req, res) => {
  const fields = buildFields(req.body);
  const cat = await Category.findById(fields.category);
  if (!cat) throw new ApiError(400, 'Valid category is required');
  fields.gender = cat.gender;

  const uploaded = (req.files || []).map((f) => `/uploads/${f.filename}`);
  const images = [...uploaded, ...parseList(req.body.imageUrls)];
  if (!images.length) throw new ApiError(400, 'At least one product image is required');

  const qty = Math.max(Number(req.body.availableQty) || 0, 0);
  const product = await Product.create({ ...fields, images, availableQty: qty, totalStock: Number(req.body.totalStock) || qty });
  res.status(201).json({ success: true, product });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  const fields = buildFields(req.body);
  if (fields.category) {
    const cat = await Category.findById(fields.category);
    if (!cat) throw new ApiError(400, 'Invalid category');
    fields.gender = cat.gender;
  }
  Object.assign(product, fields);

  if (req.body.existingImages !== undefined || req.files?.length || req.body.imageUrls !== undefined) {
    const keep = req.body.existingImages !== undefined ? parseList(req.body.existingImages) : product.images;
    product.images = [...keep, ...parseList(req.body.imageUrls), ...(req.files || []).map((f) => `/uploads/${f.filename}`)];
    if (!product.images.length) throw new ApiError(400, 'A product needs at least one image');
  }
  if (req.body.availableQty !== undefined) applyStock(product, Number(req.body.availableQty));
  await product.save();
  res.json({ success: true, product });
});

function applyStock(product, qty) {
  if (!Number.isFinite(qty) || qty < 0) throw new ApiError(400, 'Quantity must be 0 or more');
  if (product.availableQty === 0 && qty > 0) product.backInStockAt = new Date();
  product.availableQty = Math.floor(qty);
}

exports.updateStock = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  if (req.body.availableQty !== undefined) applyStock(product, Number(req.body.availableQty));
  if (req.body.lowStockThreshold !== undefined) product.lowStockThreshold = Math.max(Number(req.body.lowStockThreshold) || 0, 0);
  if (req.body.totalStock !== undefined) product.totalStock = Math.max(Number(req.body.totalStock) || 0, product.availableQty);
  await product.save();
  res.json({ success: true, product });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
  ]);
  res.json({ success: true, message: 'Product deleted' });
});
