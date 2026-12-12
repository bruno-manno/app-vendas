const { body } = require("express-validator");
const { MAX_CART_QUANTITY, MAX_INT4 } = require("../lib/limits");

const add = [
  body("productId").isInt({ min: 1, max: MAX_INT4 }).withMessage("Produto inválido."),
  body("quantity")
    .isInt({ min: 1, max: MAX_CART_QUANTITY })
    .withMessage(`A quantidade deve ser de 1 a ${MAX_CART_QUANTITY}.`),
];

const remove = [
  body("productId").isInt({ min: 1, max: MAX_INT4 }).withMessage("Produto inválido."),
];

module.exports = { add, remove };
