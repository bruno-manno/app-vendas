const { body } = require("express-validator");
const { MAX_INT4, MAX_PRICE } = require("../lib/limits");

const create = [
  body("name").trim().isLength({ min: 2, max: 255 }),
  body("description").optional({ nullable: true }).isString(),
  body("price").isFloat({ min: 0.01, max: MAX_PRICE }).withMessage("Preço inválido."),
  body("categoryId").isInt({ min: 1, max: MAX_INT4 }).withMessage("Categoria inválida."),
];

const update = [
  body("name").optional().trim().isLength({ min: 2, max: 255 }),
  body("description").optional({ nullable: true }).isString(),
  body("price").optional().isFloat({ min: 0.01, max: MAX_PRICE }).withMessage("Preço inválido."),
  body("categoryId").optional().isInt({ min: 1, max: MAX_INT4 }).withMessage("Categoria inválida."),
];

module.exports = { create, update };
