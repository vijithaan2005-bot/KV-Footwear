// Display-only estimates. The server recalculates every price and fee at checkout.
export const FREE_SHIPPING_ABOVE = 1999;
export const SHIPPING_FEE = 99;
export const shippingFor = (subtotal) => (subtotal >= FREE_SHIPPING_ABOVE || subtotal === 0 ? 0 : SHIPPING_FEE);
export const ORDER_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
