const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const admin = require('../controllers/adminController');
const products = require('../controllers/productController');
const categories = require('../controllers/categoryController');
const orders = require('../controllers/orderController');

router.use(protect, adminOnly);

router.get('/stats', admin.getStats);

router.get('/products', products.adminListProducts);
router.post('/products', upload.array('images', 6), products.createProduct);
router.put('/products/:id', upload.array('images', 6), products.updateProduct);
router.patch('/products/:id/stock', products.updateStock);
router.delete('/products/:id', products.deleteProduct);

router.get('/inventory', admin.getInventory);

router.get('/categories', categories.adminListCategories);
router.post('/categories', categories.createCategory);
router.put('/categories/:id', categories.updateCategory);
router.delete('/categories/:id', categories.deleteCategory);

router.get('/orders', orders.adminListOrders);
router.patch('/orders/bulk-status', orders.adminBulkStatus);
router.get('/orders/:id', orders.getOrder);
router.patch('/orders/:id/status', orders.adminUpdateStatus);

router.get('/customers', admin.getCustomers);
router.patch('/customers/:id/toggle', admin.toggleCustomer);

router.get('/messages', admin.getMessages);
router.patch('/messages/:id/read', admin.markMessageRead);

module.exports = router;
