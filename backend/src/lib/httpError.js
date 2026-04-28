/**
 * @param {import("express").Response} res
 * @param {number} status
 * @param {string} error
 * @param {string} message
 */
function jsonError(res, status, error, message) {
  return res.status(status).json({ error, message });
}

/**
 * @param {import("express").Response} res
 * @param {import("express-validator").Result} validationResult
 */
function validationError(res, validationResult) {
  const arr = validationResult.array({ onlyFirstError: true });
  const first = arr[0];
  const message =
    first && typeof first === "object" && "msg" in first && typeof first.msg === "string"
      ? first.msg
      : "Dados inválidos.";
  return jsonError(res, 400, "VALIDATION_ERROR", message);
}

module.exports = { jsonError, validationError };
