const { validationResult } = require("express-validator");
const knex = require("../db/knex");
const { jsonError, validationError } = require("../lib/httpError");
const { MAX_CART_QUANTITY } = require("../lib/limits");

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
    return validationError(res, errors);
  }
  const productId = Number.parseInt(req.body.productId, 10);
  const quantity = Number.parseInt(req.body.quantity, 10);
  if (!Number.isFinite(productId) || productId < 1) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Produto inválido.");
  }
  if (!Number.isFinite(quantity) || quantity < 1) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Quantidade inválida.");
  }

  const product = await knex("products").where({ id: productId }).first();
  if (!product) {
    return jsonError(res, 404, "NOT_FOUND", "Produto não encontrado.");
  }

  const cart = await getOrCreateCart(req.userId);
  const existing = await knex("cart_items")
    .where({ cart_id: cart.id, product_id: productId })
    .first();
  if ((existing?.quantity ?? 0) + quantity > MAX_CART_QUANTITY) {
    return jsonError(
      res,
      400,
      "VALIDATION_ERROR",
      `O limite é de ${MAX_CART_QUANTITY} unidades por produto.`,
    );
  }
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
    return validationError(res, errors);
  }
  const productId = Number.parseInt(req.body.productId, 10);
  if (!Number.isFinite(productId) || productId < 1) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Produto inválido.");
  }
  const cart = await getOrCreateCart(req.userId);
  const deleted = await knex("cart_items").where({ cart_id: cart.id, product_id: productId }).del();
  if (!deleted) {
    return jsonError(res, 404, "NOT_FOUND", "Item não está no carrinho.");
  }
  return res.json({ ok: true });
}

module.exports = { getCart, add, remove, getOrCreateCart };
