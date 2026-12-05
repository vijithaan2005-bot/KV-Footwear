const mongoose = require('mongoose');
const slugify = require('../utils/slugify');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    slug: { type: String, unique: true },
    description: { type: String, default: '' },
    brand: { type: String, required: [true, 'Brand is required'], trim: true },
    gender: { type: String, enum: ['men', 'women'], required: true, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    shoeType: { type: String, required: true, trim: true }, // Sneakers, Formal, Heels...
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0, default: 0 },
    finalPrice: { type: Number, index: true }, // stored so it can be filtered/sorted in queries
    sizes: [Number],
    colors: [String],
    images: [String],

    // Inventory
    totalStock: { type: Number, default: 0, min: 0 },
    availableQty: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    backInStockAt: Date,

    popularity: { type: Number, default: 0 }, // units sold
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    reviews: [reviewSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ name: 'text', brand: 'text', shoeType: 'text' });

productSchema.virtual('discountPercent').get(function discountPercent() {
  return this.discountPrice > 0 && this.discountPrice < this.price
    ? Math.round(((this.price - this.discountPrice) / this.price) * 100)
    : 0;
});

productSchema.virtual('stockStatus').get(function stockStatus() {
  if (this.availableQty <= 0) return 'out_of_stock';
  if (this.availableQty <= this.lowStockThreshold) return 'low_stock';
  return 'in_stock';
});

productSchema.virtual('stockMessage').get(function stockMessage() {
  if (this.availableQty <= 0) return 'Sorry! This product is currently Out of Stock.';
  if (this.availableQty <= this.lowStockThreshold) {
    return this.availableQty <= 2
      ? `Hurry! Only ${this.availableQty} pair${this.availableQty > 1 ? 's' : ''} left.`
      : `This product is running low on stock! Only ${this.availableQty} left.`;
  }
  const backRecently = this.backInStockAt && Date.now() - this.backInStockAt.getTime() < 7 * 24 * 3600 * 1000;
  return backRecently ? 'Back in Stock – Shop Now!' : 'In Stock';
});

productSchema.pre('save', function prepare(next) {
  this.finalPrice = this.discountPrice > 0 && this.discountPrice < this.price ? this.discountPrice : this.price;
  if (this.availableQty > this.totalStock) this.totalStock = this.availableQty;
  if (!this.slug || this.isModified('name')) {
    this.slug = `${slugify(this.name)}-${Math.random().toString(36).slice(2, 7)}`;
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
