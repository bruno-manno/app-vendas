const express = require("express");
const cors = require("cors");
const authController = require("./controllers/auth.controller");
const productsController = require("./controllers/products.controller");
const categoriesController = require("./controllers/categories.controller");
const cartController = require("./controllers/cart.controller");
const ordersController = require("./controllers/orders.controller");
const { verifyToken } = require("./middlewares/auth");
const authValidators = require("./validators/auth");
const cartValidators = require("./validators/cart");

const app = express();

const corsOrigin = process.env.CORS_ORIGIN;
app.use(
  cors({
    origin: corsOrigin === undefined || corsOrigin === "" ? true : corsOrigin === "*" ? true : corsOrigin,
    credentials: true,
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/auth/register", authValidators.register, authController.register);
app.post("/auth/login", authValidators.login, authController.login);

app.get("/products", productsController.list);
app.get("/products/:id", productsController.getById);

app.get("/categories", categoriesController.list);
app.get("/categories/:id/products", categoriesController.productsByCategory);

app.get("/cart", verifyToken, cartController.getCart);
app.post("/cart/add", verifyToken, cartValidators.add, cartController.add);
app.post("/cart/remove", verifyToken, cartValidators.remove, cartController.remove);

app.post("/checkout", verifyToken, ordersController.checkout);
app.get("/orders", verifyToken, ordersController.listOrders);

module.exports = app;
