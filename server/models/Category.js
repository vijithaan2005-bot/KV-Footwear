const mongoose = require('mongoose');
const slugify = require('../utils/slugify');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    gender: { type: String, enum: ['men', 'women'], required: true },
    slug: { type: String, unique: true },
    description: String,
    image: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ name: 1, gender: 1 }, { unique: true });

categorySchema.pre('validate', function setSlug(next) {
  if (this.isModified('name') || this.isModified('gender') || !this.slug) this.slug = `${this.gender}-${slugify(this.name)}`;
  next();
});

module.exports = mongoose.model('Category', categorySchema);
