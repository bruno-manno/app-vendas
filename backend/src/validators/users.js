const { body, param } = require("express-validator");

const updateRole = [
  param("id").isInt({ min: 1 }),
  body("role").isIn(["buyer", "reseller", "admin"]),
];

const updateMe = [
  body("name").optional().trim().isLength({ min: 2, max: 255 }).withMessage("Nome deve ter entre 2 e 255 caracteres"),
  body("email").optional().isEmail().normalizeEmail(),
  body("newPassword")
    .optional()
    .isLength({ min: 8, max: 128 })
    .withMessage("Nova senha deve ter pelo menos 8 caracteres"),
  body("currentPassword")
    .if(body("newPassword").exists({ checkFalsy: true }))
    .notEmpty()
    .withMessage("Informe a senha atual para alterar a senha."),
];

module.exports = { updateRole, updateMe };
