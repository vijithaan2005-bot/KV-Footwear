const ContactMessage = require('../models/ContactMessage');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.submitContact = asyncHandler(async (req, res) => {
  const s = (v) => (typeof v === 'string' ? v.trim() : '');
  const name = s(req.body.name), email = s(req.body.email), phone = s(req.body.phone), subject = s(req.body.subject), message = s(req.body.message);
  if (!name || !email || !subject || !message) throw new ApiError(400, 'Name, email, subject and message are required');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Enter a valid email address');
  if (phone && !/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit phone number');
  await ContactMessage.create({ name, email, phone, subject, message });
  res.status(201).json({ success: true, message: 'Thank you! We have received your message and will reply soon.' });
});
