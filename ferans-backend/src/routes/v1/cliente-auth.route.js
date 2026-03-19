const express = require('express');
const passport = require('passport');
const Joi = require('joi');
const httpStatus = require('http-status');
const clienteAuthController = require('../../controllers/cliente-auth.controller');
const authClienteMiddleware = require('../../middlewares/authCliente');

const router = express.Router();

// Validación inline con Joi
const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(httpStatus.BAD_REQUEST).json({
      message: error.details.map((d) => d.message).join(', '),
    });
  }
  next();
};

const registerSchema = Joi.object({
  nombre: Joi.string().min(2).max(120).required(),
  telefono: Joi.string().min(7).max(20).required(),
  email: Joi.string().email().optional().allow('', null),
  password: Joi.string().min(6).max(100).required(),
  ciudad: Joi.string().max(80).optional().allow('', null),
  direccion: Joi.string().max(500).optional().allow('', null),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetSchema = Joi.object({
  password: Joi.string().min(6).max(100).required(),
});

// ── Rutas públicas ────────────────────────────────────────────────────────────
router.post('/register', validate(registerSchema), clienteAuthController.register);
router.post('/login', validate(loginSchema), clienteAuthController.login);
router.get('/verify-email', clienteAuthController.verifyEmail);
router.post('/forgot-password', validate(forgotSchema), clienteAuthController.forgotPassword);
router.post('/reset-password', validate(resetSchema), clienteAuthController.resetPassword);

// ── Google OAuth ──────────────────────────────────────────────────────────────
router.get(
  '/google',
  passport.authenticate('google-cliente', { scope: ['profile', 'email'], session: false })
);
router.get(
  '/google/callback',
  passport.authenticate('google-cliente', { session: false, failureRedirect: '/v1/cliente-auth/login-error' }),
  clienteAuthController.googleCallback
);
router.get('/login-error', (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  res.redirect(`${frontendUrl}/cuenta/login?error=google`);
});

// ── Rutas protegidas ──────────────────────────────────────────────────────────
router.get('/me', authClienteMiddleware, clienteAuthController.getMe);

module.exports = router;
