/* Removes MongoDB operators ("$gt", "$ne"…) and dotted keys from req.body / req.query / req.params,
   so user input can never become a query operator (NoSQL injection). */
function clean(o) {
  if (!o || typeof o !== 'object') return o;
  if (Array.isArray(o)) return o.map(clean);
  Object.keys(o).forEach((k) => {
    if (k.startsWith('$') || k.includes('.')) delete o[k];
    else o[k] = clean(o[k]);
  });
  return o;
}

module.exports = (req, res, next) => {
  clean(req.body); clean(req.query); clean(req.params);
  next();
};
