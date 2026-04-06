const knex = require("../db/knex");

async function list(req, res) {
  const rows = await knex("products")
    .select(
      "products.id",
      "products.name",
      "products.description",
      "products.price",
      "products.category_id",
      "categories.name as category_name",
    )
    .leftJoin("categories", "products.category_id", "categories.id")
    .orderBy("products.id", "asc");
  return res.json({ products: rows });
}

async function getById(req, res) {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "Invalid product id" });
  }
  const row = await knex("products")
    .select(
      "products.id",
      "products.name",
      "products.description",
      "products.price",
      "products.category_id",
      "categories.name as category_name",
    )
    .leftJoin("categories", "products.category_id", "categories.id")
    .where("products.id", id)
    .first();
  if (!row) {
    return res.status(404).json({ error: "Product not found" });
  }
  return res.json({ product: row });
}

module.exports = { list, getById };
