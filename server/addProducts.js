/* Adds the budget range (₹500 and up) to an EXISTING shop. It never deletes anything and is safe to run twice:
   products that already exist (same name + collection) are skipped.   Usage:  npm run seed:more */
require('dotenv').config();
const connectDB = require('./config/db');
const Category = require('./models/Category');
const Product = require('./models/Product');
const { EXTRA_ROWS, buildProduct } = require('./seedData');

(async () => {
  await connectDB();
  let added = 0, skipped = 0;
  for (const [i, row] of EXTRA_ROWS.entries()) {
    const [gender, type, name] = row;
    if (await Product.exists({ name, gender })) { skipped += 1; continue; }
    let cat = await Category.findOne({ gender, name: type });
    if (!cat) cat = await Category.create({ gender, name: type });   // category missing? create it
    await Product.create(buildProduct(row, 100 + i, cat._id));
    added += 1;
  }
  console.log(`Added ${added} product(s), skipped ${skipped} that already exist. Cheapest: ₹${Math.min(...EXTRA_ROWS.map((r) => r[5] || r[4]))}.`);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
