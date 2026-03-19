const passport = require('passport');
const httpStatus = require('http-status');
const ApiError = require('../utils/ApiError');

/**
 * Middleware que protege rutas que requieren sesión de cliente.
 * Coloca el cliente autenticado en req.cliente.
 */
const authCliente = (req, res, next) => {
  return new Promise((resolve, reject) => {
    passport.authenticate('jwt-cliente', { session: false }, (err, cliente, info) => {
      if (err || info || !cliente) {
        return reject(new ApiError(httpStatus.UNAUTHORIZED, 'Debes iniciar sesión para acceder'));
      }
      req.cliente = cliente;
      resolve();
    })(req, res, next);
  })
    .then(() => next())
    .catch((err) => next(err));
};

module.exports = authCliente;
