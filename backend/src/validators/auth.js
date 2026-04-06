const { body } = require("express-validator");

const register = [
  body("name").trim().isLength({ min: 2, max: 255 }).withMessage("Name must be 2–255 characters"),
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 6, max: 128 }).withMessage("Password must be at least 6 characters"),
];

const login = [
  body("email").isEmail().normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

module.exports = { register, login };
