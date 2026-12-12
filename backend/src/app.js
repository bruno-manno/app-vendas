const express = require("express");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
const authController = require("./controllers/auth.controller");
const productsController = require("./controllers/products.controller");
const categoriesController = require("./controllers/categories.controller");
const cartController = require("./controllers/cart.controller");
const ordersController = require("./controllers/orders.controller");
const usersController = require("./controllers/users.controller");
const { verifyToken } = require("./middlewares/auth");
const { requireRole } = require("./middlewares/role");
const authValidators = require("./validators/auth");
const cartValidators = require("./validators/cart");
const productValidators = require("./validators/product");
const userValidators = require("./validators/users");
const { jsonError } = require("./lib/httpError");
const { resolveCorsOrigin } = require("./lib/corsOptions");

const app = express();

const isTest = process.env.NODE_ENV === "test";

const authLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10_000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "RATE_LIMIT", message: "Muitas tentativas. Aguarde e tente novamente." },
});

const authForgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isTest ? 10_000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "RATE_LIMIT", message: "Muitas solicitações. Aguarde e tente novamente." },
});

const authRegisterLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isTest ? 10_000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "RATE_LIMIT", message: "Muitas tentativas de cadastro. Aguarde." },
});

app.use(
  cors({
    origin: resolveCorsOrigin(process.env.CORS_ORIGIN, process.env.NODE_ENV),
    credentials: true,
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/auth/register", authRegisterLimiter, authValidators.register, authController.register);
app.post("/auth/login", authLoginLimiter, authValidators.login, authController.login);
app.post(
  "/auth/forgot-password",
  authForgotLimiter,
  authValidators.forgotPassword,
  authController.forgotPassword,
);
app.post("/auth/reset-password", authValidators.resetPassword, authController.resetPassword);

app.get("/users/me", verifyToken, usersController.me);
app.put("/users/me", verifyToken, userValidators.updateMe, usersController.updateMe);

app.get("/users", verifyToken, requireRole("admin"), usersController.list);
app.patch(
  "/users/:id/role",
  verifyToken,
  requireRole("admin"),
  userValidators.updateRole,
  usersController.updateRole,
);

app.get("/products", productsController.list);
app.get("/products/:id", productsController.getById);
app.post(
  "/products",
  verifyToken,
  requireRole("admin", "reseller"),
  productValidators.create,
  productsController.create,
);
app.patch(
  "/products/:id",
  verifyToken,
  requireRole("admin", "reseller"),
  productValidators.update,
  productsController.update,
);
app.delete("/products/:id", verifyToken, requireRole("admin"), productsController.remove);

app.get("/categories", categoriesController.list);
app.get("/categories/:id/products", categoriesController.productsByCategory);

app.get("/cart", verifyToken, cartController.getCart);
app.post("/cart/add", verifyToken, cartValidators.add, cartController.add);
app.post("/cart/remove", verifyToken, cartValidators.remove, cartController.remove);

app.post("/checkout", verifyToken, ordersController.checkout);
app.get("/orders", verifyToken, ordersController.listOrders);
app.get("/orders/my", verifyToken, ordersController.listOrders);

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  // Errors raised by Express for a bad request (invalid JSON, malformed URL, body too large).
  if (err.status >= 400 && err.status < 500) {
    return jsonError(res, err.status, "BAD_REQUEST", "Requisição inválida.");
  }
  if (process.env.SENTRY_DSN) {
    try {
      const Sentry = require("@sentry/node");
      Sentry.withScope((scope) => {
        if (req.userId) {
          scope.setUser({ id: String(req.userId) });
        }
        scope.setTag("route", req.originalUrl || req.url || "unknown");
        scope.setContext("request", {
          method: req.method,
          path: req.path,
        });
        Sentry.captureException(err);
      });
    } catch (_) {
      /* optional dependency wiring */
    }
  }
  if (process.env.NODE_ENV !== "production") {
    console.error(err);
  } else {
    console.error(err.message || "Internal server error");
  }
  return jsonError(res, 500, "INTERNAL_ERROR", "Algo deu errado. Tente novamente.");
});

module.exports = app;
