const nodemailer = require('nodemailer');
const config = require('../config/config');
const logger = require('../config/logger');

const transport = nodemailer.createTransport(config.email.smtp);
/* istanbul ignore next */
if (config.env !== 'test') {
  transport
    .verify()
    .then(() => logger.info('Connected to email server'))
    .catch(() => logger.warn('Unable to connect to email server. Make sure you have configured the SMTP options in .env'));
}

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ── Helper: envuelve contenido en plantilla HTML de Ferans ────────────────────
const htmlTemplate = (titulo, contenido) => `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${titulo}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
          <!-- Header -->
          <tr>
            <td style="background:#1c1917;padding:28px 40px;text-align:center;">
              <span style="font-size:22px;font-weight:900;color:#ffffff;letter-spacing:2px;">FERANS</span>
              <span style="color:#c9973f;font-weight:900;font-size:22px;margin:0 6px;">✦</span>
              <span style="font-size:11px;font-weight:300;color:rgba(255,255,255,0.7);letter-spacing:4px;text-transform:uppercase;">PERFUMERY</span>
            </td>
          </tr>
          <!-- Contenido -->
          <tr>
            <td style="padding:40px;">
              ${contenido}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f5f5f0;padding:24px 40px;text-align:center;border-top:1px solid #e5e5e5;">
              <p style="margin:0;font-size:12px;color:#9ca3af;">
                © 2025 Ferans Perfumery. Todos los derechos reservados.<br/>
                Si no solicitaste este correo, puedes ignorarlo.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const btnHtml = (url, texto) =>
  `<div style="text-align:center;margin:32px 0;">
    <a href="${url}" style="background:#c9973f;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:6px;font-size:15px;font-weight:700;display:inline-block;letter-spacing:0.5px;">${texto}</a>
  </div>`;

// ── sendEmail genérico ────────────────────────────────────────────────────────
const sendEmail = async (to, subject, text, html) => {
  const msg = { from: config.email.from, to, subject, text, html };
  await transport.sendMail(msg);
};

// ── Admin: reset password (existente, actualizado URL) ─────────────────────────
const sendResetPasswordEmail = async (to, token) => {
  const url = `${FRONTEND_URL}/cuenta/reset-password?token=${token}`;
  const subject = 'Restablecer contraseña — Ferans Perfumery';
  const text = `Para restablecer tu contraseña, visita: ${url}\nSi no solicitaste esto, ignora este correo.`;
  const html = htmlTemplate('Restablecer contraseña', `
    <h2 style="color:#1c1917;font-size:20px;margin:0 0 16px;">¿Olvidaste tu contraseña?</h2>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 8px;">
      Recibimos una solicitud para restablecer la contraseña de tu cuenta de administrador.<br/>
      Haz clic en el botón para crear una nueva contraseña. El enlace expira en 10 minutos.
    </p>
    ${btnHtml(url, 'Restablecer contraseña')}
    <p style="color:#9ca3af;font-size:13px;text-align:center;">
      O copia este enlace en tu navegador:<br/>
      <span style="color:#c9973f;word-break:break-all;">${url}</span>
    </p>
  `);
  await sendEmail(to, subject, text, html);
};

// ── Admin: verificar email (existente, actualizado URL) ────────────────────────
const sendVerificationEmail = async (to, token) => {
  const url = `${FRONTEND_URL}/cuenta/verificar-email?token=${token}`;
  const subject = 'Verifica tu cuenta — Ferans Perfumery';
  const text = `Para verificar tu email, visita: ${url}`;
  const html = htmlTemplate('Verificar cuenta', `
    <h2 style="color:#1c1917;font-size:20px;margin:0 0 16px;">Verifica tu cuenta</h2>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 8px;">
      Haz clic en el botón a continuación para verificar tu dirección de email.
    </p>
    ${btnHtml(url, 'Verificar email')}
    <p style="color:#9ca3af;font-size:13px;text-align:center;">
      O copia este enlace en tu navegador:<br/>
      <span style="color:#c9973f;word-break:break-all;">${url}</span>
    </p>
  `);
  await sendEmail(to, subject, text, html);
};

// ── Cliente: verificar email ───────────────────────────────────────────────────
const sendClienteVerificationEmail = async (to, nombre, token) => {
  const url = `${FRONTEND_URL}/cuenta/verificar-email?token=${token}`;
  const subject = '¡Bienvenida/o a Ferans! Verifica tu email';
  const text = `Hola ${nombre},\nVerifica tu email en: ${url}\nSi no creaste una cuenta, ignora este correo.`;
  const html = htmlTemplate('Verifica tu email', `
    <h2 style="color:#1c1917;font-size:20px;margin:0 0 16px;">¡Bienvenida/o, ${nombre}!</h2>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 8px;">
      Gracias por crear tu cuenta en <strong>Ferans Perfumery</strong>.<br/>
      Para completar el registro y acceder a todo tu historial de pedidos, verifica tu dirección de email.
    </p>
    ${btnHtml(url, 'Verificar mi email')}
    <p style="color:#9ca3af;font-size:13px;text-align:center;">
      El enlace expira en 24 horas.<br/>
      O copia este enlace en tu navegador:<br/>
      <span style="color:#c9973f;word-break:break-all;">${url}</span>
    </p>
  `);
  await sendEmail(to, subject, text, html);
};

// ── Cliente: reset password ────────────────────────────────────────────────────
const sendClienteResetPasswordEmail = async (to, nombre, token) => {
  const url = `${FRONTEND_URL}/cuenta/reset-password?token=${token}`;
  const subject = 'Restablecer contraseña — Ferans Perfumery';
  const text = `Hola ${nombre},\nPara restablecer tu contraseña, visita: ${url}\nEl enlace expira en 10 minutos.\nSi no solicitaste esto, ignora este correo.`;
  const html = htmlTemplate('Restablecer contraseña', `
    <h2 style="color:#1c1917;font-size:20px;margin:0 0 16px;">Restablecer contraseña</h2>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 8px;">
      Hola <strong>${nombre}</strong>, recibimos una solicitud para cambiar la contraseña de tu cuenta.<br/>
      Haz clic en el botón a continuación. El enlace expira en <strong>10 minutos</strong>.
    </p>
    ${btnHtml(url, 'Cambiar contraseña')}
    <p style="color:#9ca3af;font-size:13px;text-align:center;">
      Si no solicitaste esto, puedes ignorar este correo. Tu contraseña no cambiará.<br/>
      O copia: <span style="color:#c9973f;word-break:break-all;">${url}</span>
    </p>
  `);
  await sendEmail(to, subject, text, html);
};

module.exports = {
  transport,
  sendEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
  sendClienteVerificationEmail,
  sendClienteResetPasswordEmail,
};
