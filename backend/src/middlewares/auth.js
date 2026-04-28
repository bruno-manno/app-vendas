const jwt = require("jsonwebtoken");
const knex = require("../db/knex");
const { jsonError } = require("../lib/httpError");

function getBearerToken(req) {
  const h = req.headers.authorization;
  if (!h || typeof h !== "string") return null;
  const [type, token] = h.split(" ");
  if (type !== "Bearer" || !token) return null;
  return token.trim();
}

async function verifyToken(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return jsonError(res, 500, "SERVER_MISCONFIG", "Configuração do servidor incompleta.");
  }
  const token = getBearerToken(req);
  if (!token) {
    return jsonError(res, 401, "UNAUTHORIZED", "Autenticação necessária.");
  }
  try {
    const payload = jwt.verify(token, secret);
    const raw = payload && payload.sub;
    const userId = typeof raw === "string" ? Number.parseInt(raw, 10) : raw;
    if (!payload || !Number.isFinite(userId)) {
      return jsonError(res, 401, "UNAUTHORIZED", "Token inválido.");
    }
    const user = await knex("users").where({ id: userId }).first();
    if (!user) {
      return jsonError(res, 401, "UNAUTHORIZED", "Usuário não encontrado.");
    }
    req.userId = user.id;
    req.userRole = user.role;
    return next();
  } catch (e) {
    if (e && (e.name === "JsonWebTokenError" || e.name === "TokenExpiredError")) {
      return jsonError(res, 401, "UNAUTHORIZED", "Token inválido ou expirado.");
    }
    return next(e);
  }
}

module.exports = { verifyToken, getBearerToken };
