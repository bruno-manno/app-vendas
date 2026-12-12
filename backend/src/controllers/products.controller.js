const { validationResult } = require("express-validator");
const knex = require("../db/knex");
const { jsonError, validationError } = require("../lib/httpError");
const { parseId } = require("../lib/limits");

function productListQuery() {
  return knex("products")
    .select(
      "products.id",
      "products.name",
      "products.description",
      "products.price",
      "products.category_id",
      "categories.name as category_name",
    )
    .leftJoin("categories", "products.category_id", "categories.id");
}

async function list(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  // PostgreSQL text cannot hold a null byte.
  if (search.includes("\0")) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Busca inválida.");
  }
  let q = productListQuery();
  if (search.length > 0) {
    q = q.whereILike("products.name", `%${search}%`);
  }
  const rows = await q.orderBy("products.id", "asc");
  return res.json({ products: rows });
}

async function getById(req, res) {
  const id = parseId(req.params.id);
  if (id === null) {
    return jsonError(res, 400, "VALIDATION_ERROR", "ID do produto inválido.");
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
    return jsonError(res, 404, "NOT_FOUND", "Produto não encontrado.");
  }
  return res.json({ product: row });
}

async function create(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors);
  }
  const { name, description, price, categoryId } = req.body;
  const cat = await knex("categories").where({ id: categoryId }).first();
  if (!cat) {
    return jsonError(res, 404, "NOT_FOUND", "Categoria não encontrada.");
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
    return validationError(res, errors);
  }
  const id = parseId(req.params.id);
  if (id === null) {
    return jsonError(res, 400, "VALIDATION_ERROR", "ID do produto inválido.");
  }
  const existing = await knex("products").where({ id }).first();
  if (!existing) {
    return jsonError(res, 404, "NOT_FOUND", "Produto não encontrado.");
  }
  const { name, description, price, categoryId } = req.body ?? {};
  const patch = {};
  if (name !== undefined) patch.name = String(name).trim();
  if (description !== undefined)
    patch.description = description == null ? null : String(description);
  if (price !== undefined) patch.price = price;
  if (categoryId !== undefined) {
    const cat = await knex("categories").where({ id: categoryId }).first();
    if (!cat) {
      return jsonError(res, 404, "NOT_FOUND", "Categoria não encontrada.");
    }
    patch.category_id = categoryId;
  }
  if (Object.keys(patch).length === 0) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Nenhum campo para atualizar.");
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
  const id = parseId(req.params.id);
  if (id === null) {
    return jsonError(res, 400, "VALIDATION_ERROR", "ID do produto inválido.");
  }
  const deleted = await knex("products").where({ id }).del();
  if (!deleted) {
    return jsonError(res, 404, "NOT_FOUND", "Produto não encontrado.");
  }
  return res.status(204).send();
}

module.exports = { list, getById, create, update, remove };
