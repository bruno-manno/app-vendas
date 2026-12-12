const knex = require("../db/knex");

/**
 * Count users with role admin.
 */
async function countAdmins() {
  const row = await knex("users").where({ role: "admin" }).count("* as n").first();
  return Number(row.n);
}

module.exports = { countAdmins };
