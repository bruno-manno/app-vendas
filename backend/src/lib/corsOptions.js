/**
 * CORS origin resolver: strict in production when CORS_ORIGIN is set;
 * permissive in non-production for local dev.
 * @param {string | undefined} corsOriginEnv process.env.CORS_ORIGIN
 * @param {string | undefined} nodeEnv process.env.NODE_ENV
 * @returns {boolean | string | string[] | ((origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => void)}
 */
function resolveCorsOrigin(corsOriginEnv, nodeEnv) {
  const env = nodeEnv || "development";
  const raw = corsOriginEnv;

  if (env === "production") {
    if (!raw || raw === "*") {
      return (origin, cb) => {
        if (!origin) return cb(null, true);
        return cb(new Error("Not allowed by CORS"));
      };
    }
    const list = raw.includes(",")
      ? raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [raw.trim()];
    return (origin, cb) => {
      if (!origin) return cb(null, true);
      if (list.includes(origin)) return cb(null, true);
      return cb(new Error("Not allowed by CORS"));
    };
  }

  if (raw === undefined || raw === "" || raw === "*") {
    return true;
  }
  if (raw.includes(",")) {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return raw;
}

module.exports = { resolveCorsOrigin };
