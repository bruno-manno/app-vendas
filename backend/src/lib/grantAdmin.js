const { body, validationResult } = require("express-validator");
const knex = require("../db/knex");

/**
 * Makes an existing account an admin. Only meant to be called by an operator with access to the
 * server (see scripts/grant-admin.js): no HTTP route may use it.
 *
 * @param {unknown} typedEmail
 * @returns {Promise<{ id: number; name: string; email: string; role: string }>}
 */
async function grantAdmin(typedEmail) {
  // Same normalization as registration, which is how the e-mail is stored.
  const req = { body: { email: String(typedEmail ?? "").trim() } };
  await body("email").isEmail().normalizeEmail().run(req);
  if (!validationResult(req).isEmpty()) {
    throw new Error("E-mail inválido.");
  }
  const [user] = await knex("users")
    .where({ email: req.body.email })
    .update({ role: "admin" })
    .returning(["id", "name", "email", "role"]);
  if (!user) {
    throw new Error(`Nenhuma conta com o e-mail ${req.body.email}. Cadastre-a no app antes.`);
  }
  return user;
}

module.exports = { grantAdmin };
