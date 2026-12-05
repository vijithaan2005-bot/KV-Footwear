const router = require('express').Router();
const c = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.get('/payment-config', c.paymentConfig); // public
router.post('/razorpay-webhook', c.razorpayWebhook); // public: authenticated by Razorpay's signature

router.use(protect);
router.post('/', c.createOrder);
router.post('/verify-payment', c.verifyPayment);
router.post('/:orderId/payment-failed', c.paymentFailed);
router.post('/:orderId/cancel', c.cancelMyOrder);
router.get('/my', c.getMyOrders);
router.get('/:id', c.getOrder);

module.exports = router;
