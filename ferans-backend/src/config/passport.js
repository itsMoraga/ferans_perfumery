const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const config = require('./config');
const { tokenTypes } = require('./tokens');
const { User } = require('../models');
const Cliente = require('../models/cliente.model');
const clienteAuthService = require('../services/cliente-auth.service');

// ── Estrategia JWT para ADMIN (MongoDB User) ──────────────────────────────────
const jwtOptions = {
  secretOrKey: config.jwt.secret,
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
};

const jwtVerify = async (payload, done) => {
  try {
    if (payload.type !== tokenTypes.ACCESS) {
      throw new Error('Invalid token type');
    }
    const user = await User.findById(payload.sub);
    if (!user) {
      return done(null, false);
    }
    done(null, user);
  } catch (error) {
    done(error, false);
  }
};

const jwtStrategy = new JwtStrategy(jwtOptions, jwtVerify);

// ── Estrategia JWT para CLIENTES (MySQL Cliente) ──────────────────────────────
const jwtClienteOptions = {
  secretOrKey: config.jwt.secret,
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
};

const jwtClienteVerify = async (payload, done) => {
  try {
    if (payload.type !== 'cliente_access') {
      return done(null, false);
    }
    const cliente = await Cliente.findByPk(payload.sub);
    if (!cliente || !cliente.activo) {
      return done(null, false);
    }
    done(null, cliente);
  } catch (error) {
    done(error, false);
  }
};

const jwtClienteStrategy = new JwtStrategy(
  { ...jwtClienteOptions, passReqToCallback: false },
  jwtClienteVerify
);
// Registrar con nombre distinto para no colisionar con la de admin
jwtClienteStrategy.name = 'jwt-cliente';

// ── Google OAuth Strategy ─────────────────────────────────────────────────────
const googleStrategy = new GoogleStrategy(
  {
    clientID: process.env.GOOGLE_CLIENT_ID || 'PLACEHOLDER',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'PLACEHOLDER',
    callbackURL: `${process.env.APP_URL || 'http://localhost:4000'}/v1/cliente-auth/google/callback`,
    scope: ['profile', 'email'],
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value || null;
      const foto_perfil = profile.photos?.[0]?.value || null;
      const { cliente, token } = await clienteAuthService.loginConGoogle({
        google_id: profile.id,
        nombre: profile.displayName || 'Cliente',
        email,
        foto_perfil,
      });
      done(null, { cliente, token });
    } catch (error) {
      done(error, false);
    }
  }
);
googleStrategy.name = 'google-cliente';

module.exports = {
  jwtStrategy,
  jwtClienteStrategy,
  googleStrategy,
};
