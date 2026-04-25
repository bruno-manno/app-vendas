const { body, param } = require("express-validator");

const updateRole = [
  param("id").isInt({ min: 1 }),
  body("role").isIn(["buyer", "reseller", "admin"]),
];

module.exports = { updateRole };
