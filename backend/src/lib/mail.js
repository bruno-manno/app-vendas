const { Resend } = require("resend");

/**
 * @param {{ to: string; resetUrl: string }} opts
 * @returns {Promise<{ ok: boolean; skipped?: boolean }>}
 */
async function sendPasswordResetEmail({ to, resetUrl }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== "test") {
      console.warn("[mail] RESEND_API_KEY or EMAIL_FROM missing; skip sending reset email");
    }
    return { ok: false, skipped: true };
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: [to],
    subject: "Redefinição de senha",
    html: `<p>Você solicitou redefinir sua senha.</p><p><a href="${resetUrl}">Clique aqui para redefinir</a></p><p>Ou copie o link: ${resetUrl}</p><p>Este link expira em 1 hora.</p>`,
  });

  if (error) {
    throw new Error(error.message || "Resend API error");
  }
  return { ok: true };
}

module.exports = { sendPasswordResetEmail };
