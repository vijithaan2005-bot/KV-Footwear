const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const send = (res, status, user) => res.status(status).json({ success: true, token: generateToken(user._id), user: user.toPublic() });

exports.register = asyncHandler(async (req, res) => {
  const name = str(req.body.name), email = str(req.body.email), phone = str(req.body.phone);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name || !email || !password) throw new ApiError(400, 'Name, email and password are required');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  if (phone && !/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit phone number');
  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, password, phone });
  send(res, 201, user);
});

async function authenticate(email, password) {
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been disabled');
  return user;
}

const creds = (b) => [str(b.email), typeof b.password === 'string' ? b.password : ''];
exports.login = asyncHandler(async (req, res) => send(res, 200, await authenticate(...creds(req.body))));

exports.adminLogin = asyncHandler(async (req, res) => {
  const user = await authenticate(...creds(req.body));
  if (user.role !== 'admin') throw new ApiError(403, 'Not authorised as admin');
  send(res, 200, user);
});

// JWTs are stateless: the client discards the token. Endpoint kept so the frontend has one logout call.
exports.logout = (req, res) => res.json({ success: true, message: 'Logged out' });

exports.me = (req, res) => res.json({ success: true, user: req.user.toPublic() });

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name;
  if (phone !== undefined) {
    if (phone && !/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit phone number');
    req.user.phone = phone;
  }
  await req.user.save();
  res.json({ success: true, user: req.user.toPublic() });
});
