const router = require('express').Router();
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', c.register);
router.post('/login', c.login);
router.post('/admin/login', c.adminLogin);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.put('/profile', protect, c.updateProfile);

module.exports = router;
