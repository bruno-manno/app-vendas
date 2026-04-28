const { jsonError } = require("../lib/httpError");

function requireRole(...allowed) {
  return (req, res, next) => {
    const role = req.userRole;
    if (!role || !allowed.includes(role)) {
      return jsonError(res, 403, "FORBIDDEN", "Sem permissão para esta ação.");
    }
    return next();
  };
}

module.exports = { requireRole };
