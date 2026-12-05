require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const orderCleanup = require('./utils/orderCleanup');
const sanitize = require('./middleware/sanitize');

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set in .env');
const isProd = process.env.NODE_ENV === 'production';
if (isProd && process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters in production');
const serveClient = process.env.SERVE_CLIENT === 'true';

const app = express();
if (isProd) app.set('trust proxy', 1); // behind Render / Railway / Nginx: real client IPs for rate limiting
// CSP is off only when this server also serves the React app (it loads Google Fonts, Razorpay and remote product images)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: serveClient ? false : undefined }));
// Allowed browser origins: CLIENT_URL (comma-separated). In development ANY localhost port is accepted too,
// so it still works when Vite picks 5174 because 5173 is busy.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
const localDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin) || (!isProd && localDev.test(origin))), credentials: true }));
app.use(express.json({ limit: '1mb', verify: (req, res, buf) => { req.rawBody = buf; } })); // rawBody is needed to verify Razorpay webhooks
app.use(express.urlencoded({ extended: true }));
app.use(sanitize);
if (process.env.NODE_ENV !== 'test') app.use(morgan(isProd ? 'combined' : 'dev'));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }), require('./routes/authRoutes'));
app.use('/api/contact', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), require('./routes/contactRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Optional single-service hosting: Express also serves the built React app (client/dist) with SPA fallback
if (serveClient) {
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist, { index: false, maxAge: '7d' }));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
connectDB()
  .then(() => {
    orderCleanup.start();
    const mode = require('./config/razorpay').razorpayMode();
    console.log(mode ? `Online payment (Razorpay): ENABLED in ${mode.toUpperCase()} mode` : 'Online payment (Razorpay): NOT configured – customers can only pay by Cash on Delivery. Add RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to server/.env');
    app.listen(PORT, () => console.log(`KV Footwear API running on http://localhost:${PORT}`));
  })
  .catch((err) => { console.error('Failed to start:', err.message); process.exit(1); });

module.exports = app;
