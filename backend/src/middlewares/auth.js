const jwt = require("jsonwebtoken");
const knex = require("../db/knex");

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
    return res.status(500).json({ error: "Server misconfiguration" });
  }
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    const payload = jwt.verify(token, secret);
    const raw = payload && payload.sub;
    const userId = typeof raw === "string" ? Number.parseInt(raw, 10) : raw;
    if (!payload || !Number.isFinite(userId)) {
      return res.status(401).json({ error: "Invalid token" });
    }
    const user = await knex("users").where({ id: userId }).first();
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    req.userId = user.id;
    req.userRole = user.role;
    return next();
  } catch (e) {
    if (e && (e.name === "JsonWebTokenError" || e.name === "TokenExpiredError")) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
    return next(e);
  }
}

module.exports = { verifyToken, getBearerToken };
