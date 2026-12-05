import api from './api';

export const authApi = {
  login: (body) => api.post('/auth/login', body),
  register: (body) => api.post('/auth/register', body),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const productApi = {
  list: (params) => api.get('/products', { params }),
  filters: (params) => api.get('/products/filters', { params }),
  get: (idOrSlug) => api.get(`/products/${idOrSlug}`),
  review: (id, body) => api.post(`/products/${id}/reviews`, body),
};

export const categoryApi = { list: (params) => api.get('/categories', { params }) };

export const cartApi = {
  get: () => api.get('/cart'),
  add: (body) => api.post('/cart', body),
  update: (itemId, body) => api.put(`/cart/${itemId}`, body),
  remove: (itemId) => api.delete(`/cart/${itemId}`),
  clear: () => api.delete('/cart'),
};

export const wishlistApi = {
  get: () => api.get('/wishlist'),
  add: (productId) => api.post('/wishlist', { productId }),
  remove: (productId) => api.delete(`/wishlist/${productId}`),
  moveToCart: (productId, body) => api.post(`/wishlist/${productId}/move-to-cart`, body),
};

export const orderApi = {
  paymentConfig: () => api.get('/orders/payment-config'),
  create: (body) => api.post('/orders', body),
  verify: (body) => api.post('/orders/verify-payment', body),
  paymentFailed: (orderId) => api.post(`/orders/${orderId}/payment-failed`),
  cancel: (orderId) => api.post(`/orders/${orderId}/cancel`),
  mine: () => api.get('/orders/my'),
  get: (id) => api.get(`/orders/${id}`),
};

export const adminApi = {
  login: (body) => api.post('/auth/admin/login', body),
  stats: () => api.get('/admin/stats'),
  products: (params) => api.get('/admin/products', { params }),
  createProduct: (formData) => api.post('/admin/products', formData),
  updateProduct: (id, formData) => api.put(`/admin/products/${id}`, formData),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  updateStock: (id, body) => api.patch(`/admin/products/${id}/stock`, body),
  inventory: (params) => api.get('/admin/inventory', { params }),
  categories: () => api.get('/admin/categories'),
  createCategory: (body) => api.post('/admin/categories', body),
  updateCategory: (id, body) => api.put(`/admin/categories/${id}`, body),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  orders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, body) => api.patch(`/admin/orders/${id}/status`, body),
  bulkOrderStatus: (body) => api.patch('/admin/orders/bulk-status', body),
  customers: () => api.get('/admin/customers'),
  toggleCustomer: (id) => api.patch(`/admin/customers/${id}/toggle`),
  messages: () => api.get('/admin/messages'),
  markMessageRead: (id) => api.patch(`/admin/messages/${id}/read`),
};

export const contactApi = { send: (body) => api.post('/contact', body) };
