const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const knex = require("../db/knex");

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

async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { name, email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await knex("users").where({ email: normalizedEmail }).first();
  if (existing) {
    return res.status(409).json({ error: "Email already registered" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await knex("users")
    .insert({
      name: String(name).trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
    })
    .returning(["id", "name", "email", "created_at"]);

  await ensureCart(user.id);
  const token = signToken(user.id);
  return res.status(201).json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.created_at,
    },
    token,
    expiresIn: JWT_EXPIRES,
  });
}

async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await knex("users").where({ email: normalizedEmail }).first();
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  await ensureCart(user.id);
  const token = signToken(user.id);
  return res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.created_at,
    },
    token,
    expiresIn: JWT_EXPIRES,
  });
}

module.exports = { register, login, signToken };
