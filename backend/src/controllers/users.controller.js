const { validationResult } = require("express-validator");
const knex = require("../db/knex");
const { countAdmins } = require("../lib/roles");

function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

async function list(req, res) {
  const rows = await knex("users")
    .select("id", "name", "email", "role", "created_at")
    .orderBy("id", "asc");
  return res.json({ users: rows.map(safeUser) });
}

async function updateRole(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const targetId = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(targetId)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  const { role } = req.body;
  const target = await knex("users").where({ id: targetId }).first();
  if (!target) {
    return res.status(404).json({ error: "User not found" });
  }
  if (target.role === "admin" && role !== "admin") {
    const n = await countAdmins();
    if (n <= 1) {
      return res.status(400).json({ error: "Cannot remove the last admin" });
    }
  }
  await knex("users").where({ id: targetId }).update({ role });
  const updated = await knex("users").where({ id: targetId }).first();
  return res.json({ user: safeUser(updated) });
}

module.exports = { list, updateRole };
