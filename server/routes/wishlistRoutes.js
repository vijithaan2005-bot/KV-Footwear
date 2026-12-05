const router = require('express').Router();
const c = require('../controllers/wishlistController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', c.getWishlist);
router.post('/', c.addToWishlist);
router.post('/:productId/move-to-cart', c.moveToCart);
router.delete('/:productId', c.removeFromWishlist);

module.exports = router;
