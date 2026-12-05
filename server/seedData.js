const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;
// Placeholder photos (hot-linked). Replace any of them from the admin dashboard with your own uploads.
const IMG = {
  sneakers: [U('photo-1542291026-7eec264c27ff'), U('photo-1549298916-b41d501d3772'), U('photo-1460353581641-37baddab0fa2')],
  formal: [U('photo-1614252235316-8c857d38b5f4'), U('photo-1533867617858-e7b97e060509')],
  casual: [U('photo-1491553895911-0055eca6402d'), U('photo-1560769629-975ec94e6a86')],
  sports: [U('photo-1606107557195-0e29a4b5b4aa'), U('photo-1595950653106-6c9ebd614d3a')],
  sandals: [U('photo-1603487742131-4160ec999306'), U('photo-1562273138-f46be4ebdf33')],
  heels: [U('photo-1543163521-1bf539c55dd2'), U('photo-1515347619252-60a4bf4fff4f')],
  flats: [U('photo-1535043934128-cf0b28d52f95'), U('photo-1566150905458-1bf1fc113f0d')],
};

const MEN_SIZES = [6, 7, 8, 9, 10, 11];
const WOMEN_SIZES = [4, 5, 6, 7, 8];

// Budget range: every final price is ₹500 or more.   [gender, type, name, brand, price(MRP), discountPrice, colors, qty, rating]
const EXTRA_ROWS = [
  // ---- men
  ['men', 'Sandals', 'Everyday Flip-Flop', 'StrideX', 799, 500, ['Black', 'Navy'], 60, 4.0],
  ['men', 'Sandals', 'Cushion Slider', 'StrideX', 649, 0, ['Black', 'Grey'], 55, 4.0],
  ['men', 'Sandals', 'Comfort Slide Lite', 'StrideX', 899, 599, ['Grey', 'Brown'], 45, 4.1],
  ['men', 'Sandals', 'Strap Walker Sandal', 'Urbanstep', 1199, 799, ['Tan', 'Brown'], 30, 4.2],
  ['men', 'Casual', 'Canvas Lace-Up', 'Urbanstep', 1099, 699, ['Beige', 'Navy'], 40, 4.1],
  ['men', 'Casual', 'City Slip-On', 'Urbanstep', 1299, 899, ['Black', 'Grey'], 28, 4.3],
  ['men', 'Casual', 'Weekend Moccasin', 'KV Originals', 1599, 1199, ['Tan', 'Brown'], 22, 4.4],
  ['men', 'Sneakers', 'Street Starter', 'KV Originals', 1499, 999, ['White', 'Black'], 35, 4.2],
  ['men', 'Sneakers', 'Retro Low Sneaker', 'KV Originals', 1899, 1399, ['Cream', 'Brown'], 2, 4.4],
  ['men', 'Sports', 'Jog Easy Trainer', 'StrideX', 1399, 999, ['Black', 'Blue'], 40, 4.2],
  ['men', 'Sports', 'Gym Basic Shoe', 'StrideX', 1799, 1299, ['Grey', 'Orange'], 26, 4.3],
  ['men', 'Formal', 'Office Slip-On', 'Regal Walk', 1799, 1299, ['Black', 'Brown'], 20, 4.2],
  ['men', 'Formal', 'Classic Lace Formal', 'Regal Walk', 2299, 1699, ['Black', 'Dark Brown'], 14, 4.4],
  // ---- women
  ['women', 'Sandals', 'Everyday Slider', 'StrideX', 699, 500, ['Cream', 'Pink'], 60, 4.0],
  ['women', 'Sandals', 'Beach Flip-Flop', 'StrideX', 749, 549, ['Brown', 'Gold'], 50, 4.1],
  ['women', 'Sandals', 'Strappy Summer Sandal', 'Lumière', 1199, 799, ['Tan', 'Gold'], 32, 4.3],
  ['women', 'Flats', 'Soft Ballet Flat', 'Lumière', 999, 699, ['Black', 'Nude'], 40, 4.2],
  ['women', 'Flats', 'Pointed Daily Flat', 'Lumière', 1299, 899, ['Beige', 'Brown'], 30, 4.3],
  ['women', 'Flats', 'Bow Mary Jane', 'KV Originals', 1599, 1199, ['Black', 'Burgundy'], 20, 4.4],
  ['women', 'Casual', 'Canvas Slip-On', 'Urbanstep', 1099, 749, ['White', 'Pink'], 38, 4.1],
  ['women', 'Casual', 'Comfort Loafer', 'KV Originals', 1499, 999, ['Tan', 'Black'], 26, 4.3],
  ['women', 'Sneakers', 'City Starter Sneaker', 'KV Originals', 1599, 1099, ['White', 'Rose'], 34, 4.3],
  ['women', 'Sneakers', 'Pastel Low Sneaker', 'KV Originals', 1999, 1499, ['Cream', 'Pink'], 3, 4.5],
  ['women', 'Sports', 'Walk Easy Trainer', 'StrideX', 1399, 999, ['Grey', 'Pink'], 36, 4.2],
  ['women', 'Heels', 'Block Heel Sandal', 'Lumière', 1499, 999, ['Nude', 'Black'], 24, 4.3],
  ['women', 'Heels', 'Party Kitten Heel', 'Lumière', 1899, 1399, ['Gold', 'Black'], 12, 4.4],
];

/** Fields for Product.create() – i is the row's position (rotates photos, spreads popularity). */
function buildProduct([gender, type, name, brand, price, discountPrice, colors, qty, rating], i, category) {
  const pool = IMG[type.toLowerCase()] || IMG.casual;
  return {
    name, brand, gender, shoeType: type, category, price, discountPrice, colors,
    sizes: gender === 'men' ? MEN_SIZES : WOMEN_SIZES,
    images: [pool[i % pool.length], ...pool.filter((_, k) => k !== i % pool.length)],
    description: `${name} by ${brand}: crafted for all-day comfort with a premium finish, cushioned insole and a durable outsole. A timeless ${type.toLowerCase()} pair for every occasion.`,
    availableQty: qty, totalStock: Math.max(qty, 50), lowStockThreshold: 5,
    rating, numReviews: Math.floor(rating * 6), popularity: (i * 7) % 40,
  };
}

module.exports = { IMG, MEN_SIZES, WOMEN_SIZES, EXTRA_ROWS, buildProduct };
