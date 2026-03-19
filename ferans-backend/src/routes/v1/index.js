const express = require('express');
const authRoute = require('./auth.route');
const userRoute = require('./user.route');
const docsRoute = require('./docs.route');
const productoRoute = require('./producto.route');
const pedidoRoute = require('./pedido.route');
const categoriaRoute = require('./categoria.route');
const varianteRoute = require('./variante.route');
const inventarioRoute = require('./inventario.route');
const pagoRoute = require('./pago.route');
const analyticsRoute = require('./analytics.route');
const cuponRoute = require('./cupon.route');
const resenaRoute = require('./resena.route');
const clienteRoute = require('./cliente.route');
const clienteAuthRoute = require('./cliente-auth.route');
const direccionRoute = require('./direccion.route');
const config = require('../../config/config');

const router = express.Router();

const defaultRoutes = [
  {
    path: '/auth',
    route: authRoute,
  },
  {
    path: '/users',
    route: userRoute,
  },
  {
    path: '/productos',
    route: productoRoute,
  },
  {
    path: '/pedidos',
    route: pedidoRoute,
  },
  {
    path: '/categorias',
    route: categoriaRoute,
  },
  {
    path: '/variantes',
    route: varianteRoute,
  },
  {
    path: '/inventario',
    route: inventarioRoute,
  },
  {
    path: '/pagos',
    route: pagoRoute,
  },
  {
    path: '/analytics',
    route: analyticsRoute,
  },
  {
    path: '/cupones',
    route: cuponRoute,
  },
  {
    path: '/resenas',
    route: resenaRoute,
  },
  {
    path: '/clientes',
    route: clienteRoute,
  },
  {
    path: '/cliente-auth',
    route: clienteAuthRoute,
  },
  {
    path: '/direcciones',
    route: direccionRoute,
  },
];

const devRoutes = [
  // routes available only in development mode
  {
    path: '/docs',
    route: docsRoute,
  },
];

defaultRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

/* istanbul ignore next */
if (config.env === 'development') {
  devRoutes.forEach((route) => {
    router.use(route.path, route.route);
  });
}

module.exports = router;
