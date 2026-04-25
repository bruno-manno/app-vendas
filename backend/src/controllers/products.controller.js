const { validationResult } = require("express-validator");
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

async function create(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { name, description, price, categoryId } = req.body;
  const cat = await knex("categories").where({ id: categoryId }).first();
  if (!cat) {
    return res.status(404).json({ error: "Category not found" });
  }
  const [row] = await knex("products")
    .insert({
      name: String(name).trim(),
      description: description != null ? String(description) : null,
      price,
      category_id: categoryId,
    })
    .returning(["id", "name", "description", "price", "category_id"]);
  const out = await knex("products")
    .select(
      "products.id",
      "products.name",
      "products.description",
      "products.price",
      "products.category_id",
      "categories.name as category_name",
    )
    .leftJoin("categories", "products.category_id", "categories.id")
    .where("products.id", row.id)
    .first();
  return res.status(201).json({ product: out });
}

async function update(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "Invalid product id" });
  }
  const existing = await knex("products").where({ id }).first();
  if (!existing) {
    return res.status(404).json({ error: "Product not found" });
  }
  const { name, description, price, categoryId } = req.body;
  const patch = {};
  if (name !== undefined) patch.name = String(name).trim();
  if (description !== undefined) patch.description = description == null ? null : String(description);
  if (price !== undefined) patch.price = price;
  if (categoryId !== undefined) {
    const cat = await knex("categories").where({ id: categoryId }).first();
    if (!cat) {
      return res.status(404).json({ error: "Category not found" });
    }
    patch.category_id = categoryId;
  }
  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }
  await knex("products").where({ id }).update(patch);
  const out = await knex("products")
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
  return res.json({ product: out });
}

async function remove(req, res) {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "Invalid product id" });
  }
  const deleted = await knex("products").where({ id }).del();
  if (!deleted) {
    return res.status(404).json({ error: "Product not found" });
  }
  return res.status(204).send();
}

module.exports = { list, getById, create, update, remove };
