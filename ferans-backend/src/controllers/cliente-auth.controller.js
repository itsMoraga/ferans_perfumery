const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const clienteAuthService = require('../services/cliente-auth.service');
const config = require('../config/config');

// ── Registro ─────────────────────────────────────────────────────────────────
const register = catchAsync(async (req, res) => {
  const { nombre, telefono, email, password, ciudad, direccion } = req.body;
  const { cliente, token } = await clienteAuthService.registrar({
    nombre, telefono, email, password, ciudad, direccion,
  });

  res.status(httpStatus.CREATED).json({
    message: email
      ? 'Cuenta creada. Te enviamos un email de verificación.'
      : 'Cuenta creada exitosamente.',
    token,
    cliente: {
      id: cliente.id,
      nombre: cliente.nombre,
      email: cliente.email,
      telefono: cliente.telefono,
      foto_perfil: cliente.foto_perfil,
      email_verificado: cliente.email_verificado,
    },
  });
});

// ── Login ─────────────────────────────────────────────────────────────────────
const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const { cliente, token } = await clienteAuthService.loginConPassword(email, password);

  res.json({
    token,
    cliente: {
      id: cliente.id,
      nombre: cliente.nombre,
      email: cliente.email,
      telefono: cliente.telefono,
      foto_perfil: cliente.foto_perfil,
      email_verificado: cliente.email_verificado,
    },
  });
});

// ── Información del cliente autenticado ───────────────────────────────────────
const getMe = catchAsync(async (req, res) => {
  const c = req.cliente;
  res.json({
    id: c.id,
    nombre: c.nombre,
    email: c.email,
    telefono: c.telefono,
    foto_perfil: c.foto_perfil,
    email_verificado: c.email_verificado,
    ciudad: c.ciudad,
    direccion: c.direccion,
  });
});

// ── Verificar email ──────────────────────────────────────────────────────────
const verifyEmail = catchAsync(async (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.status(httpStatus.BAD_REQUEST).json({ message: 'Token requerido' });
  }
  await clienteAuthService.verificarEmail(token);
  res.json({ message: 'Email verificado correctamente. Ya puedes iniciar sesión.' });
});

// ── Olvidé mi contraseña ─────────────────────────────────────────────────────
const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;
  await clienteAuthService.olvideMiPassword(email);
  // Responder siempre igual (no revelar si el email existe)
  res.json({ message: 'Si ese email está registrado, recibirás un enlace para restablecer tu contraseña.' });
});

// ── Restablecer contraseña ────────────────────────────────────────────────────
const resetPassword = catchAsync(async (req, res) => {
  const { token } = req.query;
  const { password } = req.body;
  if (!token) return res.status(httpStatus.BAD_REQUEST).json({ message: 'Token requerido' });
  await clienteAuthService.resetPassword(token, password);
  res.json({ message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' });
});

// ── Callback de Google OAuth ──────────────────────────────────────────────────
// passport-google-oauth20 coloca el perfil en req.user (from googleStrategy)
const googleCallback = catchAsync(async (req, res) => {
  const { token } = req.user; // el googleStrategy devuelve { cliente, token }
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  // Redirigir al frontend con el token en el hash (evitar que sea logueado por servidores)
  res.redirect(`${frontendUrl}/cuenta/google-callback#token=${token}`);
});

module.exports = { register, login, getMe, verifyEmail, forgotPassword, resetPassword, googleCallback };
