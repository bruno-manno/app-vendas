const MIN_SECRET_LENGTH = 32;

/**
 * Stops the API from starting in production with a JWT secret that anyone could guess: with it,
 * a token for any user, admins included, can be forged.
 *
 * @param {Record<string, string | undefined>} [env]
 */
function assertProductionConfig(env = process.env) {
  if (env.NODE_ENV !== "production") return;
  const secret = env.JWT_SECRET || "";
  if (secret.length < MIN_SECRET_LENGTH || /change-?me/i.test(secret)) {
    throw new Error(
      `JWT_SECRET must be a random value with at least ${MIN_SECRET_LENGTH} characters in production. ` +
        "Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"",
    );
  }
}

module.exports = { assertProductionConfig };
