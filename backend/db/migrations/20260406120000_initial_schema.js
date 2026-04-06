/**
 * @param { import("knex").Knex } knex
 */
exports.up = async function up(knex) {
  await knex.schema.createTable("users", (t) => {
    t.increments("id").primary();
    t.string("name", 255).notNullable();
    t.string("email", 255).notNullable().unique();
    t.string("password_hash", 255).notNullable();
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("categories", (t) => {
    t.increments("id").primary();
    t.string("name", 255).notNullable();
  });

  await knex.schema.createTable("products", (t) => {
    t.increments("id").primary();
    t.string("name", 255).notNullable();
    t.text("description");
    t.decimal("price", 10, 2).notNullable();
    t
      .integer("category_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("categories")
      .onDelete("RESTRICT");
  });

  await knex.schema.createTable("carts", (t) => {
    t.increments("id").primary();
    t.integer("user_id").unsigned().notNullable().unique().references("id").inTable("users").onDelete("CASCADE");
  });

  await knex.schema.createTable("cart_items", (t) => {
    t.increments("id").primary();
    t.integer("cart_id").unsigned().notNullable().references("id").inTable("carts").onDelete("CASCADE");
    t.integer("product_id").unsigned().notNullable().references("id").inTable("products").onDelete("CASCADE");
    t.integer("quantity").unsigned().notNullable();
    t.unique(["cart_id", "product_id"]);
  });

  await knex.schema.createTable("orders", (t) => {
    t.increments("id").primary();
    t.integer("user_id").unsigned().notNullable().references("id").inTable("users").onDelete("CASCADE");
    t.decimal("total", 12, 2).notNullable();
    t.string("status", 32).notNullable().defaultTo("COMPLETED");
    t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("order_items", (t) => {
    t.increments("id").primary();
    t.integer("order_id").unsigned().notNullable().references("id").inTable("orders").onDelete("CASCADE");
    t.integer("product_id").unsigned().notNullable().references("id").inTable("products").onDelete("RESTRICT");
    t.integer("quantity").unsigned().notNullable();
    t.decimal("price", 10, 2).notNullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists("order_items");
  await knex.schema.dropTableIfExists("orders");
  await knex.schema.dropTableIfExists("cart_items");
  await knex.schema.dropTableIfExists("carts");
  await knex.schema.dropTableIfExists("products");
  await knex.schema.dropTableIfExists("categories");
  await knex.schema.dropTableIfExists("users");
};
