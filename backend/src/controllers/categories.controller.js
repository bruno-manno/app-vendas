const knex = require("../db/knex");
const { jsonError } = require("../lib/httpError");
const { parseId } = require("../lib/limits");

async function list(req, res) {
  const rows = await knex("categories").select("id", "name").orderBy("id", "asc");
  return res.json({ categories: rows });
}

async function productsByCategory(req, res) {
  const id = parseId(req.params.id);
  if (id === null) {
    return jsonError(res, 400, "VALIDATION_ERROR", "ID da categoria inválido.");
  }
  const cat = await knex("categories").where({ id }).first();
  if (!cat) {
    return jsonError(res, 404, "NOT_FOUND", "Categoria não encontrada.");
  }
  const products = await knex("products")
    .where({ category_id: id })
    .select("id", "name", "description", "price", "category_id")
    .orderBy("id", "asc");
  return res.json({ category: cat, products });
}

module.exports = { list, productsByCategory };
