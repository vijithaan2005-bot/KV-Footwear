const router = require('express').Router();
const c = require('../controllers/productController');
const { protect } = require('../middleware/auth');

router.get('/', c.getProducts);
router.get('/filters', c.getFilterOptions);
router.post('/:id/reviews', protect, c.addReview);
router.get('/:idOrSlug', c.getProduct);

module.exports = router;
