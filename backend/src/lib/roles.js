const knex = require("../db/knex");

/**
 * Count users with role admin (works across pg count() column shapes).
 */
async function countAdmins() {
  const row = await knex("users").where({ role: "admin" }).count("* as n").first();
  if (!row) return 0;
  const v = row.n ?? row.count ?? Object.values(row)[0];
  const n = Number.parseInt(String(v ?? 0), 10);
  return Number.isFinite(n) ? n : 0;
}

/**
 * If the DB has users but no admin (e.g. legacy data), promote the lowest id to admin.
 */
async function promoteFirstUserIfNoAdmin() {
  const admins = await countAdmins();
  if (admins > 0) return;
  const first = await knex("users").orderBy("id", "asc").first();
  if (first) {
    await knex("users").where({ id: first.id }).update({ role: "admin" });
  }
}

function parsePocAdminEmails() {
  const raw = process.env.POC_ADMIN_EMAILS || "";
  return String(raw)
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** When true, new registrations (and matching logins) get admin — POC / local dev only. */
function isPocAdminRegistrationOpen() {
  const v = process.env.POC_ADMIN_REGISTRATION || "";
  return v === "true" || v === "1" || v === "yes";
}

module.exports = {
  countAdmins,
  promoteFirstUserIfNoAdmin,
  parsePocAdminEmails,
  isPocAdminRegistrationOpen,
};
