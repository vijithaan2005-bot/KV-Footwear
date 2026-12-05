/* Seeds categories, sample products, an admin and a demo customer.  Run: npm run seed */
require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');

const { EXTRA_ROWS, buildProduct } = require('./seedData');
const { hasUnquotedHash } = require('./utils/envCheck');

const MEN = ['Sneakers', 'Formal', 'Casual', 'Sports', 'Sandals'];
const WOMEN = ['Heels', 'Flats', 'Sneakers', 'Sandals', 'Casual', 'Sports'];

// [gender, type, name, brand, price, discountPrice, colors, qty, rating]
const ROWS = [
  ['men', 'Sneakers', 'Cocoa Street Runner', 'KV Originals', 4999, 3999, ['Brown', 'Beige'], 24, 4.6],
  ['men', 'Sneakers', 'Caramel Court Classic', 'KV Originals', 5499, 4499, ['Tan', 'White'], 3, 4.4],
  ['men', 'Sneakers', 'Espresso High-Top', 'Urbanstep', 6299, 0, ['Black', 'Brown'], 15, 4.2],
  ['men', 'Formal', 'Oxford Heritage Brogue', 'Regal Walk', 7999, 6499, ['Dark Brown', 'Black'], 12, 4.8],
  ['men', 'Formal', 'Chocolate Derby', 'Regal Walk', 6999, 0, ['Brown'], 0, 4.5],
  ['men', 'Formal', 'Executive Loafer', 'KV Originals', 5799, 4799, ['Tan', 'Black'], 18, 4.3],
  ['men', 'Casual', 'Suede Desert Boot', 'Urbanstep', 4599, 3799, ['Sand', 'Brown'], 20, 4.5],
  ['men', 'Casual', 'Canvas Everyday Slip-on', 'Urbanstep', 2499, 1999, ['Beige', 'Navy'], 40, 4.1],
  ['men', 'Sports', 'AeroFlex Trainer', 'StrideX', 5199, 4299, ['Black', 'Orange'], 30, 4.7],
  ['men', 'Sports', 'Trail Pro Runner', 'StrideX', 6499, 0, ['Olive', 'Brown'], 2, 4.3],
  ['men', 'Sandals', 'Leather Strap Sandal', 'KV Originals', 2999, 2399, ['Tan', 'Brown'], 35, 4.2],
  ['men', 'Sandals', 'Comfort Slide', 'StrideX', 1499, 0, ['Black', 'Grey'], 50, 4.0],
  ['women', 'Heels', 'Golden Hour Stiletto', 'Lumière', 5999, 4799, ['Gold', 'Nude'], 14, 4.7],
  ['women', 'Heels', 'Mocha Block Heel', 'Lumière', 4499, 3599, ['Mocha', 'Black'], 22, 4.5],
  ['women', 'Heels', 'Velvet Kitten Heel', 'Lumière', 3999, 0, ['Burgundy', 'Cream'], 3, 4.4],
  ['women', 'Flats', 'Caramel Ballet Flat', 'KV Originals', 2799, 2199, ['Caramel', 'Black'], 28, 4.6],
  ['women', 'Flats', 'Pointed Toe Mule', 'Lumière', 3299, 0, ['Beige', 'Brown'], 16, 4.3],
  ['women', 'Sneakers', 'Cream Cloud Sneaker', 'KV Originals', 4799, 3899, ['Cream', 'Rose'], 26, 4.8],
  ['women', 'Sneakers', 'Chunky Platform Trainer', 'Urbanstep', 5599, 0, ['White', 'Brown'], 0, 4.2],
  ['women', 'Sandals', 'Braided Summer Sandal', 'Lumière', 2599, 1999, ['Tan', 'Gold'], 32, 4.4],
  ['women', 'Sandals', 'Cushion Slide', 'StrideX', 1799, 0, ['Cream', 'Brown'], 45, 4.1],
  ['women', 'Casual', 'Everyday Loafer', 'KV Originals', 3499, 2899, ['Brown', 'Black'], 19, 4.5],
  ['women', 'Casual', 'Suede Ankle Boot', 'Urbanstep', 5299, 4299, ['Mocha', 'Sand'], 2, 4.6],
  ['women', 'Sports', 'Pulse Running Shoe', 'StrideX', 4999, 3999, ['Pink', 'Grey'], 27, 4.6],
  ['women', 'Sports', 'Studio Training Shoe', 'StrideX', 4299, 0, ['Black', 'Rose'], 21, 4.3],
];

(async () => {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    console.error('Refusing to seed in production: this DELETES all products and categories.\nUse "npm run create-admin" to add an admin only, or pass --force if you really mean it.');
    process.exit(1);
  }
  await connectDB();

  await Promise.all([Category.deleteMany({}), Product.deleteMany({})]);
  const cats = await Category.insertMany([
    ...MEN.map((name) => ({ name, gender: 'men', slug: `men-${name.toLowerCase()}` })),
    ...WOMEN.map((name) => ({ name, gender: 'women', slug: `women-${name.toLowerCase()}` })),
  ]);
  const catOf = (g, t) => cats.find((c) => c.gender === g && c.name === t);

  const ALL = [...ROWS, ...EXTRA_ROWS];           // 25 original products + the budget range (from ₹500)
  for (const [i, row] of ALL.entries()) {
    await Product.create(buildProduct(row, i, catOf(row[0], row[1])._id));
  }

  if (hasUnquotedHash('ADMIN_PASSWORD')) console.warn('WARNING: ADMIN_PASSWORD in .env contains a "#" – everything after it is ignored. Wrap the password in double quotes.');
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@kvfootwear.com').toLowerCase();
  if (!(await User.findOne({ email: adminEmail }))) {
    await User.create({ name: 'KV Admin', email: adminEmail, password: process.env.ADMIN_PASSWORD || 'Admin@12345', role: 'admin' });
  }
  if (!(await User.findOne({ email: 'demo@kvfootwear.com' }))) {
    await User.create({ name: 'Demo Customer', email: 'demo@kvfootwear.com', password: 'Demo@12345', phone: '9876543210' });
  }

  console.log(`Seeded ${cats.length} categories and ${ALL.length} products.`);
  console.log(`Admin:    ${adminEmail} / ${process.env.ADMIN_PASSWORD || 'Admin@12345'}`);
  console.log('Customer: demo@kvfootwear.com / Demo@12345');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
