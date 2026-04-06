const { validationResult } = require("express-validator");
const knex = require("../db/knex");

async function getOrCreateCart(userId) {
  let cart = await knex("carts").where({ user_id: userId }).first();
  if (!cart) {
    const [row] = await knex("carts").insert({ user_id: userId }).returning("*");
    cart = row;
  }
  return cart;
}

async function getCart(req, res) {
  const cart = await getOrCreateCart(req.userId);
  const items = await knex("cart_items")
    .where({ cart_id: cart.id })
    .join("products", "cart_items.product_id", "products.id")
    .select(
      "cart_items.id as cart_item_id",
      "cart_items.product_id",
      "cart_items.quantity",
      "products.name",
      "products.description",
      "products.price",
    )
    .orderBy("cart_items.id", "asc");

  const subtotal = items.reduce((sum, row) => sum + Number(row.price) * row.quantity, 0);
  return res.json({
    cart: { id: cart.id },
    items,
    subtotal: Math.round(subtotal * 100) / 100,
  });
}

async function add(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const productId = Number.parseInt(req.body.productId, 10);
  const quantity = Number.parseInt(req.body.quantity, 10);
  if (!Number.isFinite(productId) || productId < 1) {
    return res.status(400).json({ error: "Invalid productId" });
  }
  if (!Number.isFinite(quantity) || quantity < 1) {
    return res.status(400).json({ error: "Invalid quantity" });
  }

  const product = await knex("products").where({ id: productId }).first();
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const cart = await getOrCreateCart(req.userId);
  const existing = await knex("cart_items").where({ cart_id: cart.id, product_id: productId }).first();
  if (existing) {
    await knex("cart_items")
      .where({ id: existing.id })
      .update({ quantity: existing.quantity + quantity });
  } else {
    await knex("cart_items").insert({
      cart_id: cart.id,
      product_id: productId,
      quantity,
    });
  }
  return res.status(201).json({ ok: true });
}

async function remove(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const productId = Number.parseInt(req.body.productId, 10);
  if (!Number.isFinite(productId) || productId < 1) {
    return res.status(400).json({ error: "Invalid productId" });
  }
  const cart = await getOrCreateCart(req.userId);
  const deleted = await knex("cart_items").where({ cart_id: cart.id, product_id: productId }).del();
  if (!deleted) {
    return res.status(404).json({ error: "Item not in cart" });
  }
  return res.json({ ok: true });
}

module.exports = { getCart, add, remove, getOrCreateCart };
