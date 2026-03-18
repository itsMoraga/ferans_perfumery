const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Cliente = require('../models/cliente.model');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Producto = require('../models/producto.model');

// POST /clientes/historial — público
// Body: { telefono }
// Devuelve todos los pedidos del cliente con items incluidos
const historial = catchAsync(async (req, res) => {
  const { telefono } = req.body;

  if (!telefono || !String(telefono).trim()) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'El número de teléfono es requerido');
  }

  const cliente = await Cliente.findOne({
    where: { telefono: String(telefono).trim() },
  });

  if (!cliente) {
    throw new ApiError(httpStatus.NOT_FOUND, 'No se encontró ningún cliente con ese número de teléfono');
  }

  const pedidos = await Pedido.findAll({
    where: { cliente_id: cliente.id },
    include: [
      {
        model: DetallePedido,
        as: 'detalles',
        include: [
          { model: Producto, as: 'producto', attributes: ['id', 'nombre', 'slug', 'imagen_principal'] },
        ],
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  res.json({
    cliente: {
      nombre: cliente.nombre,
      telefono: cliente.telefono,
      email: cliente.email,
      ciudad: cliente.ciudad,
    },
    pedidos,
  });
});

module.exports = { historial };
