/** Largest value of a PostgreSQL `integer` column. */
const MAX_INT4 = 2147483647;
/** Largest value of `products.price`, a numeric(10,2). */
const MAX_PRICE = 99999999.99;
const MAX_CART_QUANTITY = 999;

/**
 * Parses an id from the URL. Returns null unless it is a positive integer that fits the column.
 * @param {unknown} raw
 * @returns {number | null}
 */
function parseId(raw) {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id >= 1 && id <= MAX_INT4 ? id : null;
}

module.exports = { MAX_INT4, MAX_PRICE, MAX_CART_QUANTITY, parseId };
