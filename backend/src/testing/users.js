const request = require("supertest");
const app = require("../app");
const knex = require("../db/knex");

const PASSWORD = "secret123";
let sequence = 0;

function uniqueEmail(prefix = "user") {
  sequence += 1;
  return `${prefix}_${Date.now()}_${sequence}@example.com`;
}

/** Registers a user through the API and, when asked, sets the role directly in the database. */
async function createUser({ role = "buyer", email = uniqueEmail(role) } = {}) {
  const res = await request(app)
    .post("/auth/register")
    .send({ name: "Test User", email, password: PASSWORD });
  if (res.status !== 201) {
    throw new Error(`Could not register ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  await knex("users").where({ id: res.body.user.id }).update({ role });
  return { id: res.body.user.id, email, token: res.body.token };
}

function as(user) {
  return { Authorization: `Bearer ${user.token}` };
}

module.exports = { PASSWORD, as, createUser, uniqueEmail };
