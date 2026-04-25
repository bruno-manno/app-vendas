function requireRole(...allowed) {
  return (req, res, next) => {
    const role = req.userRole;
    if (!role || !allowed.includes(role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  };
}

module.exports = { requireRole };
