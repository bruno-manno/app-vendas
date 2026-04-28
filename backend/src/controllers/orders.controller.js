const knex = require("../db/knex");
const { getOrCreateCart } = require("./cart.controller");
const { jsonError } = require("../lib/httpError");

async function checkout(req, res) {
  const userId = req.userId;
  const cart = await getOrCreateCart(userId);
  const items = await knex("cart_items")
    .where({ cart_id: cart.id })
    .join("products", "cart_items.product_id", "products.id")
    .select(
      "cart_items.product_id",
      "cart_items.quantity",
      "products.price",
      "products.name",
    );

  if (items.length === 0) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Carrinho vazio.");
  }

  let total = 0;
  const lines = items.map((row) => {
    const lineTotal = Number(row.price) * row.quantity;
    total += lineTotal;
    return {
      product_id: row.product_id,
      quantity: row.quantity,
      price: Number(row.price),
    };
  });

  total = Math.round(total * 100) / 100;

  try {
    const order = await knex.transaction(async (trx) => {
      const [o] = await trx("orders")
        .insert({
          user_id: userId,
          total,
          status: "COMPLETED",
        })
        .returning(["id", "user_id", "total", "status", "created_at"]);

      await trx("order_items").insert(
        lines.map((line) => ({
          order_id: o.id,
          product_id: line.product_id,
          quantity: line.quantity,
          price: line.price,
        })),
      );

      await trx("cart_items").where({ cart_id: cart.id }).del();
      return o;
    });

    return res.status(201).json({
      order: {
        id: order.id,
        userId: order.user_id,
        total: Number(order.total),
        status: order.status,
        createdAt: order.created_at,
      },
    });
  } catch (_e) {
    return jsonError(res, 500, "INTERNAL_ERROR", "Não foi possível concluir o pedido.");
  }
}

async function listOrders(req, res) {
  const orders = await knex("orders")
    .where({ user_id: req.userId })
    .select("id", "total", "status", "created_at")
    .orderBy("id", "desc");

  const ids = orders.map((o) => o.id);
  let itemsByOrder = {};
  if (ids.length) {
    const items = await knex("order_items")
      .whereIn("order_id", ids)
      .join("products", "order_items.product_id", "products.id")
      .select(
        "order_items.order_id",
        "order_items.product_id",
        "order_items.quantity",
        "order_items.price",
        "products.name",
      );
    itemsByOrder = items.reduce((acc, row) => {
      const oid = row.order_id;
      if (!acc[oid]) acc[oid] = [];
      acc[oid].push({
        productId: row.product_id,
        name: row.name,
        quantity: row.quantity,
        price: Number(row.price),
      });
      return acc;
    }, {});
  }

  return res.json({
    orders: orders.map((o) => ({
      id: o.id,
      total: Number(o.total),
      status: o.status,
      createdAt: o.created_at,
      items: itemsByOrder[o.id] || [],
    })),
  });
}

module.exports = { checkout, listOrders };
