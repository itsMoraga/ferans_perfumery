const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const httpStatus = require('http-status');
const moment = require('moment');
const ApiError = require('../utils/ApiError');
const Cliente = require('../models/cliente.model');
const emailService = require('./email.service');
const config = require('../config/config');

const CLIENTE_ACCESS_MINUTES = 60 * 24 * 7; // 7 días

// ── Tokens JWT ──────────────────────────────────────────────────────────────

const generarTokenAcceso = (cliente) => {
  const payload = {
    sub: cliente.id,
    type: 'cliente_access',
    iat: moment().unix(),
    exp: moment().add(CLIENTE_ACCESS_MINUTES, 'minutes').unix(),
  };
  return jwt.sign(payload, config.jwt.secret);
};

// ── Registro ─────────────────────────────────────────────────────────────────

const registrar = async ({ nombre, telefono, email, password, ciudad, direccion }) => {
  // Verificar unicidad de email
  if (email) {
    const existeEmail = await Cliente.findOne({ where: { email } });
    if (existeEmail) throw new ApiError(httpStatus.CONFLICT, 'Ya existe una cuenta con ese email');
  }

  const existeTelefono = await Cliente.findOne({ where: { telefono } });
  if (existeTelefono) throw new ApiError(httpStatus.CONFLICT, 'Ya existe una cuenta con ese teléfono');

  const password_hash = await bcrypt.hash(password, 10);
  const verificacion_token = crypto.randomBytes(32).toString('hex');

  const cliente = await Cliente.create({
    nombre,
    telefono,
    email: email || null,
    ciudad: ciudad || null,
    direccion: direccion || null,
    password_hash,
    email_verificado: false,
    verificacion_token,
  });

  if (email) {
    await emailService.sendClienteVerificationEmail(email, nombre, verificacion_token);
  }

  return { cliente, token: generarTokenAcceso(cliente) };
};

// ── Login email + contraseña ──────────────────────────────────────────────────

const loginConPassword = async (email, password) => {
  const cliente = await Cliente.findOne({ where: { email } });
  if (!cliente || !cliente.password_hash) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Email o contraseña incorrectos');
  }

  const coincide = await bcrypt.compare(password, cliente.password_hash);
  if (!coincide) throw new ApiError(httpStatus.UNAUTHORIZED, 'Email o contraseña incorrectos');

  if (!cliente.activo) throw new ApiError(httpStatus.UNAUTHORIZED, 'Cuenta desactivada');

  return { cliente, token: generarTokenAcceso(cliente) };
};

// ── Login / registro con Google ───────────────────────────────────────────────

const loginConGoogle = async ({ google_id, nombre, email, foto_perfil }) => {
  let cliente = await Cliente.findOne({ where: { google_id } });

  if (!cliente && email) {
    // Si ya existe cliente con ese email, vincular cuenta Google
    cliente = await Cliente.findOne({ where: { email } });
    if (cliente) {
      await cliente.update({ google_id, foto_perfil: foto_perfil || cliente.foto_perfil, email_verificado: true });
    }
  }

  if (!cliente) {
    // Crear cliente nuevo
    const telefonoTemp = `google_${google_id.slice(0, 14)}`;
    cliente = await Cliente.create({
      nombre,
      email: email || null,
      telefono: telefonoTemp,
      google_id,
      foto_perfil: foto_perfil || null,
      email_verificado: !!email,
    });
  }

  if (!cliente.activo) throw new ApiError(httpStatus.UNAUTHORIZED, 'Cuenta desactivada');

  return { cliente, token: generarTokenAcceso(cliente) };
};

// ── Verificar email ──────────────────────────────────────────────────────────

const verificarEmail = async (token) => {
  const cliente = await Cliente.findOne({ where: { verificacion_token: token } });
  if (!cliente) throw new ApiError(httpStatus.BAD_REQUEST, 'Token de verificación inválido o expirado');

  await cliente.update({ email_verificado: true, verificacion_token: null });
  return cliente;
};

// ── Olvidé mi contraseña ─────────────────────────────────────────────────────

const olvideMiPassword = async (email) => {
  const cliente = await Cliente.findOne({ where: { email } });
  // No revelar si el email existe o no (security)
  if (!cliente || !cliente.email) return;

  const token = crypto.randomBytes(32).toString('hex');
  const expires = moment().add(
    parseInt(config.jwt.resetPasswordExpirationMinutes) || 10,
    'minutes'
  ).toDate();

  await cliente.update({ reset_password_token: token, reset_password_expires: expires });
  await emailService.sendClienteResetPasswordEmail(email, cliente.nombre, token);
};

// ── Reset password ───────────────────────────────────────────────────────────

const resetPassword = async (token, nuevaPassword) => {
  const cliente = await Cliente.findOne({ where: { reset_password_token: token } });
  if (!cliente) throw new ApiError(httpStatus.BAD_REQUEST, 'Token inválido o expirado');

  if (new Date() > new Date(cliente.reset_password_expires)) {
    await cliente.update({ reset_password_token: null, reset_password_expires: null });
    throw new ApiError(httpStatus.BAD_REQUEST, 'El token ha expirado, solicita uno nuevo');
  }

  const password_hash = await bcrypt.hash(nuevaPassword, 10);
  await cliente.update({ password_hash, reset_password_token: null, reset_password_expires: null });
};

module.exports = {
  generarTokenAcceso,
  registrar,
  loginConPassword,
  loginConGoogle,
  verificarEmail,
  olvideMiPassword,
  resetPassword,
};
