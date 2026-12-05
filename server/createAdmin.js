/* Creates an admin account (or resets its password / promotes an existing customer) WITHOUT touching products or orders.

   Easiest:   npm run create-admin -- you@yourshop.com "YourStrongPassword"
   Or put ADMIN_EMAIL and ADMIN_PASSWORD in server/.env and run:   npm run create-admin
   (if the password contains a # sign, wrap it in double quotes in .env:  ADMIN_PASSWORD="My#Pass1") */
require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const { hasUnquotedHash } = require('./utils/envCheck');

const [argEmail, argPassword] = process.argv.slice(2);
const email = (argEmail || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = argPassword || process.env.ADMIN_PASSWORD || '';

(async () => {
  if (!argPassword && hasUnquotedHash('ADMIN_PASSWORD')) {
    console.error('Your ADMIN_PASSWORD in .env contains a "#". In .env a "#" starts a comment, so only the text BEFORE it would be saved as the password.\n' +
      'Fix it by wrapping the password in double quotes:   ADMIN_PASSWORD="My#Pass1"\n' +
      'or pass it directly:   npm run create-admin -- you@yourshop.com "My#Pass1"');
    process.exit(1);
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    console.error('Usage:  npm run create-admin -- you@yourshop.com "a-password-of-8-or-more-characters"\n(or set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env)');
    process.exit(1);
  }
  await connectDB();
  const user = await User.findOne({ email }).select('+password');
  if (user) { user.role = 'admin'; user.password = password; user.isActive = true; await user.save(); console.log(`Updated admin account: ${email}`); }
  else { await User.create({ name: 'Admin', email, password, role: 'admin' }); console.log(`Created admin account: ${email}`); }
  console.log(`Password saved: ${password.length} characters. Sign in at /admin/login with exactly this email and password.`);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
