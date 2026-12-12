const bcrypt = require("bcrypt");
const { validationResult } = require("express-validator");
const knex = require("../db/knex");
const { countAdmins } = require("../lib/roles");
const { jsonError, validationError } = require("../lib/httpError");
const { parseId } = require("../lib/limits");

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
    return validationError(res, errors);
  }
  const targetId = parseId(req.params.id);
  if (targetId === null) {
    return jsonError(res, 400, "VALIDATION_ERROR", "ID inválido.");
  }
  const { role } = req.body;
  const target = await knex("users").where({ id: targetId }).first();
  if (!target) {
    return jsonError(res, 404, "NOT_FOUND", "Usuário não encontrado.");
  }
  if (target.role === "admin" && role !== "admin") {
    const n = await countAdmins();
    if (n <= 1) {
      return jsonError(
        res,
        400,
        "VALIDATION_ERROR",
        "Não é possível remover o último administrador.",
      );
    }
  }
  await knex("users").where({ id: targetId }).update({ role });
  const updated = await knex("users").where({ id: targetId }).first();
  return res.json({ user: safeUser(updated) });
}

async function me(req, res) {
  const user = await knex("users").where({ id: req.userId }).first();
  if (!user) {
    return jsonError(res, 404, "NOT_FOUND", "Usuário não encontrado.");
  }
  return res.json({ user: safeUser(user) });
}

async function updateMe(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors);
  }
  const user = await knex("users").where({ id: req.userId }).first();
  if (!user) {
    return jsonError(res, 404, "NOT_FOUND", "Usuário não encontrado.");
  }

  const { name, email, currentPassword, newPassword } = req.body ?? {};
  const patch = {};

  if (name !== undefined) {
    patch.name = String(name).trim();
  }
  if (email !== undefined) {
    const normalizedEmail = String(email).trim().toLowerCase();
    const taken = await knex("users")
      .where({ email: normalizedEmail })
      .whereNot({ id: user.id })
      .first();
    if (taken) {
      return jsonError(res, 409, "CONFLICT", "Este e-mail já está em uso.");
    }
    patch.email = normalizedEmail;
  }

  if (newPassword !== undefined && String(newPassword).length > 0) {
    if (!currentPassword) {
      return jsonError(res, 400, "VALIDATION_ERROR", "Informe a senha atual para alterar a senha.");
    }
    const ok = await bcrypt.compare(String(currentPassword), user.password_hash);
    if (!ok) {
      return jsonError(res, 401, "UNAUTHORIZED", "Senha atual incorreta.");
    }
    patch.password_hash = await bcrypt.hash(String(newPassword), 10);
  }

  if (Object.keys(patch).length === 0) {
    return jsonError(res, 400, "VALIDATION_ERROR", "Nenhum campo para atualizar.");
  }

  await knex("users").where({ id: user.id }).update(patch);
  const updated = await knex("users").where({ id: user.id }).first();
  return res.json({ user: safeUser(updated) });
}

module.exports = { list, updateRole, me, updateMe };
