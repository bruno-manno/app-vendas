const { body } = require("express-validator");

const register = [
  body("name").trim().isLength({ min: 2, max: 255 }).withMessage("Nome deve ter entre 2 e 255 caracteres"),
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 8, max: 128 }).withMessage("Senha deve ter pelo menos 8 caracteres"),
];

const login = [
  body("email").isEmail().normalizeEmail(),
  body("password").notEmpty().withMessage("Senha é obrigatória"),
];

const forgotPassword = [body("email").isEmail().normalizeEmail().withMessage("E-mail inválido")];

const resetPassword = [
  body("token").trim().notEmpty().withMessage("Token é obrigatório"),
  body("newPassword")
    .isLength({ min: 8, max: 128 })
    .withMessage("Nova senha deve ter pelo menos 8 caracteres"),
];

module.exports = { register, login, forgotPassword, resetPassword };
