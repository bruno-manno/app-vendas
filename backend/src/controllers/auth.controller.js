const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const knex = require("../db/knex");
const { jsonError, validationError } = require("../lib/httpError");
const { sendPasswordResetEmail } = require("../lib/mail");
const { generateResetToken, hashToken } = require("../lib/resetToken");
const {
  countAdmins,
  parsePocAdminEmails,
  promoteFirstUserIfNoAdmin,
  isPocAdminRegistrationOpen,
} = require("../lib/roles");

const JWT_EXPIRES = "15m";

function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return jwt.sign({ sub: userId }, secret, { expiresIn: JWT_EXPIRES });
}

async function ensureCart(userId) {
  const existing = await knex("carts").where({ user_id: userId }).first();
  if (existing) return existing;
  const [row] = await knex("carts").insert({ user_id: userId }).returning("*");
  return row;
}

function userResponse(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function buildPasswordResetUrl(rawToken) {
  const base = process.env.PASSWORD_RESET_URL_BASE || "appvendas://reset-password";
  const trimmed = base.replace(/\/$/, "");
  const sep = trimmed.includes("?") ? "&" : "?";
  return `${trimmed}${sep}token=${encodeURIComponent(rawToken)}`;
}

async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors);
  }
  const { name, email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await knex("users").where({ email: normalizedEmail }).first();
  if (existing) {
    return jsonError(res, 409, "CONFLICT", "Este e-mail já está cadastrado.");
  }

  await promoteFirstUserIfNoAdmin();

  let role = "buyer";
  if (isPocAdminRegistrationOpen()) {
    role = "admin";
  } else {
    const poc = parsePocAdminEmails();
    const adminCount = await countAdmins();
    role = poc.includes(normalizedEmail) || adminCount === 0 ? "admin" : "buyer";
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await knex("users")
    .insert({
      name: String(name).trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role,
    })
    .returning(["id", "name", "email", "role", "created_at"]);

  await ensureCart(user.id);
  const token = signToken(user.id);
  return res.status(201).json({
    user: userResponse(user),
    token,
    expiresIn: JWT_EXPIRES,
  });
}

async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors);
  }
  const { email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await knex("users").where({ email: normalizedEmail }).first();
  if (!user) {
    return jsonError(res, 401, "UNAUTHORIZED", "E-mail ou senha inválidos.");
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return jsonError(res, 401, "UNAUTHORIZED", "E-mail ou senha inválidos.");
  }
  await promoteFirstUserIfNoAdmin();
  if (isPocAdminRegistrationOpen() && user.role !== "admin") {
    await knex("users").where({ id: user.id }).update({ role: "admin" });
    user.role = "admin";
  }
  const poc = parsePocAdminEmails();
  if (poc.length > 0 && poc.includes(normalizedEmail) && user.role !== "admin") {
    await knex("users").where({ id: user.id }).update({ role: "admin" });
    user.role = "admin";
  }
  await ensureCart(user.id);
  const token = signToken(user.id);
  return res.json({
    user: userResponse(user),
    token,
    expiresIn: JWT_EXPIRES,
  });
}

const FORGOT_PASSWORD_MESSAGE =
  "Se este e-mail estiver cadastrado, você receberá instruções para redefinir a senha.";

async function forgotPassword(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors);
  }
  const email = String(req.body.email).trim().toLowerCase();
  const user = await knex("users").where({ email }).first();
  if (user) {
    await knex("password_reset_tokens").where({ user_id: user.id }).del();
    const { raw, hash } = generateResetToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await knex("password_reset_tokens").insert({
      user_id: user.id,
      token_hash: hash,
      expires_at: expiresAt,
    });
    try {
      await sendPasswordResetEmail({ to: user.email, resetUrl: buildPasswordResetUrl(raw) });
    } catch (e) {
      await knex("password_reset_tokens").where({ user_id: user.id }).del();
      return jsonError(
        res,
        503,
        "EMAIL_UNAVAILABLE",
        "Não foi possível enviar o e-mail. Tente novamente mais tarde.",
      );
    }
  }
  return res.json({ message: FORGOT_PASSWORD_MESSAGE });
}

async function resetPassword(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors);
  }
  const { token, newPassword } = req.body;
  const tokenHash = hashToken(token);
  const row = await knex("password_reset_tokens").where({ token_hash: tokenHash }).first();
  if (!row) {
    return jsonError(res, 400, "INVALID_TOKEN", "Link inválido ou expirado. Solicite um novo.");
  }
  const expires = row.expires_at instanceof Date ? row.expires_at : new Date(row.expires_at);
  if (expires.getTime() < Date.now()) {
    await knex("password_reset_tokens").where({ id: row.id }).del();
    return jsonError(res, 400, "INVALID_TOKEN", "Link expirado. Solicite um novo.");
  }
  const passwordHash = await bcrypt.hash(String(newPassword), 10);
  try {
    await knex.transaction(async (trx) => {
      await trx("users").where({ id: row.user_id }).update({ password_hash: passwordHash });
      await trx("password_reset_tokens").where({ user_id: row.user_id }).del();
    });
  } catch (e) {
    return jsonError(res, 500, "INTERNAL_ERROR", "Não foi possível atualizar a senha.");
  }
  return res.json({ message: "Senha atualizada com sucesso." });
}

module.exports = { register, login, signToken, forgotPassword, resetPassword };
