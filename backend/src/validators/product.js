const { body } = require("express-validator");

const create = [
  body("name").trim().isLength({ min: 2, max: 255 }),
  body("description").optional({ nullable: true }).isString(),
  body("price").isFloat({ min: 0.01 }),
  body("categoryId").isInt({ min: 1 }),
];

const update = [
  body("name").optional().trim().isLength({ min: 2, max: 255 }),
  body("description").optional({ nullable: true }).isString(),
  body("price").optional().isFloat({ min: 0.01 }),
  body("categoryId").optional().isInt({ min: 1 }),
];

module.exports = { create, update };
