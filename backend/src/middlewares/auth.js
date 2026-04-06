const jwt = require("jsonwebtoken");

function getBearerToken(req) {
  const h = req.headers.authorization;
  if (!h || typeof h !== "string") return null;
  const [type, token] = h.split(" ");
  if (type !== "Bearer" || !token) return null;
  return token.trim();
}

function verifyToken(req, res, next) {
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
    req.userId = userId;
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = { verifyToken, getBearerToken };
