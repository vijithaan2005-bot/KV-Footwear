const crypto = require('crypto');

module.exports = () => {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `KV-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};
