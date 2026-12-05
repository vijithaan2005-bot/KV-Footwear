const Product = require('../models/Product');
const ApiError = require('./ApiError');

/**
 * Atomically reserve stock for a list of { product, quantity }.
 * Each decrement is a single findOneAndUpdate guarded by availableQty >= quantity,
 * so two concurrent buyers can never push stock below zero (no overselling).
 * If any line fails, everything reserved so far is rolled back.
 */
async function reserveStock(lines) {
  const reserved = [];
  for (const line of lines) {
    const updated = await Product.findOneAndUpdate(
      { _id: line.product, isActive: true, availableQty: { $gte: line.quantity } },
      { $inc: { availableQty: -line.quantity, popularity: line.quantity } },
      { new: true }
    );
    if (!updated) {
      await releaseStock(reserved);
      const p = await Product.findById(line.product);
      if (!p || !p.isActive) throw new ApiError(404, 'A product in your order is no longer available.');
      if (p.availableQty === 0) throw new ApiError(409, `Sorry! ${p.name} is currently Out of Stock.`);
      throw new ApiError(409, `Only ${p.availableQty} pair${p.availableQty > 1 ? 's' : ''} of ${p.name} left. Please reduce the quantity.`);
    }
    reserved.push(line);
  }
}

/** Give stock back (cancelled / failed / expired orders). Flags "Back in Stock" when it was at zero. */
async function releaseStock(lines) {
  for (const line of lines) {
    const updated = await Product.findByIdAndUpdate(
      line.product,
      { $inc: { availableQty: line.quantity, popularity: -line.quantity } },
      { new: true }
    );
    if (updated && updated.availableQty === line.quantity) {
      await Product.updateOne({ _id: updated._id }, { backInStockAt: new Date() });
    }
  }
}

module.exports = { reserveStock, releaseStock };
