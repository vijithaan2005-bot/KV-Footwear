const fs = require('fs');
const path = require('path');

/** .env treats "#" as the start of a comment, so ADMIN_PASSWORD=My#Pass is silently read as "My".
 *  Returns true when the given key is written in .env with an unquoted "#" in its value. */
exports.hasUnquotedHash = (key) => {
  try {
    const text = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
    const m = text.match(new RegExp(`^\\s*${key}\\s*=\\s*(.*)$`, 'm'));
    if (!m) return false;
    const value = m[1].trim();
    return !/^["']/.test(value) && value.includes('#');
  } catch (e) { return false; }
};
