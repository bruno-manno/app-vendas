const bcrypt = require("bcrypt");

/**
 * @param { import("knex").Knex } knex
 */
exports.seed = async function seed(knex) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run seed in production.");
  }

  await knex("order_items").del();
  await knex("orders").del();
  await knex("cart_items").del();
  await knex("carts").del();
  await knex("products").del();
  await knex("categories").del();
  await knex("users").del();

  const catRows = await knex("categories")
    .insert([{ name: "Vestidos" }, { name: "Camisetas" }, { name: "Calças" }])
    .returning("id");

  const ids = catRows.map((r) => (typeof r === "object" && r !== null ? r.id : r));
  const [vid, cid, calId] = ids;

  await knex("products").insert([
    {
      name: "Vestido Floral",
      description: "Vestido leve com estampa floral.",
      price: 120.0,
      category_id: vid,
    },
    {
      name: "Camiseta Básica",
      description: "Camiseta de algodão.",
      price: 45.0,
      category_id: cid,
    },
    {
      name: "Calça Jeans",
      description: "Modelo reto, lavagem média.",
      price: 180.0,
      category_id: calId,
    },
  ]);

  const passwordHash = await bcrypt.hash("demo123", 10);
  const userRows = await knex("users")
    .insert({
      name: "Demo User",
      email: "demo@example.com",
      password_hash: passwordHash,
    })
    .returning("id");

  const uid = typeof userRows[0] === "object" ? userRows[0].id : userRows[0];
  await knex("carts").insert({ user_id: uid });

  console.log(
    JSON.stringify({
      seeded: true,
      demoEmail: "demo@example.com",
      demoPassword: "demo123",
    }),
  );
};
