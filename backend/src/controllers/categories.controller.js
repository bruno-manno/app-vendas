const knex = require("../db/knex");

async function list(req, res) {
  const rows = await knex("categories").select("id", "name").orderBy("id", "asc");
  return res.json({ categories: rows });
}

async function productsByCategory(req, res) {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "Invalid category id" });
  }
  const cat = await knex("categories").where({ id }).first();
  if (!cat) {
    return res.status(404).json({ error: "Category not found" });
  }
  const products = await knex("products")
    .where({ category_id: id })
    .select("id", "name", "description", "price", "category_id")
    .orderBy("id", "asc");
  return res.json({ category: cat, products });
}

module.exports = { list, productsByCategory };
