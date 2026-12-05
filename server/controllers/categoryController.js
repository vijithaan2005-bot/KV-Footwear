const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Public list for the storefront. productCount = visible products, so the shop can hide categories that are still empty.
exports.getCategories = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (['men', 'women'].includes(req.query.gender)) filter.gender = req.query.gender;
  const [cats, counts] = await Promise.all([
    Category.find(filter).sort({ gender: 1, name: 1 }),
    Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ success: true, categories: cats.map((c) => ({ ...c.toObject(), productCount: map.get(String(c._id)) || 0 })) });
});

exports.adminListCategories = asyncHandler(async (req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ gender: 1, name: 1 }),
    Product.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ success: true, categories: cats.map((c) => ({ ...c.toObject(), productCount: map.get(String(c._id)) || 0 })) });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, gender, description, image } = req.body;
  res.status(201).json({ success: true, category: await Category.create({ name, gender, description, image }) });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found');
  ['name', 'gender', 'description', 'image', 'isActive'].forEach((k) => { if (req.body[k] !== undefined) cat[k] = req.body[k]; });
  await cat.save();
  res.json({ success: true, category: cat });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  if (await Product.exists({ category: req.params.id })) throw new ApiError(400, 'Remove or move this category\'s products first');
  const cat = await Category.findByIdAndDelete(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found');
  res.json({ success: true, message: 'Category deleted' });
});
