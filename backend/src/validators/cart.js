const { body } = require("express-validator");

const add = [
  body("productId").isInt({ min: 1 }).withMessage("productId must be a positive integer"),
  body("quantity").isInt({ min: 1 }).withMessage("quantity must be at least 1"),
];

const remove = [body("productId").isInt({ min: 1 }).withMessage("productId must be a positive integer")];

module.exports = { add, remove };
