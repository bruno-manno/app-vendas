/**
 * @param { import("knex").Knex } knex
 */
exports.up = async function up(knex) {
  await knex.schema.alterTable("users", (t) => {
    t.string("role", 32).notNullable().defaultTo("buyer");
  });
  await knex.raw(`
    UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users)
  `);
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function down(knex) {
  await knex.schema.alterTable("users", (t) => {
    t.dropColumn("role");
  });
};
