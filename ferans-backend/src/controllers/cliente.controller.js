const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Cliente = require('../models/cliente.model');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Producto = require('../models/producto.model');

// GET /clientes/me/pedidos — requiere authCliente
// Devuelve el historial de pedidos del cliente autenticado
const misPedidos = catchAsync(async (req, res) => {
  const cliente = req.cliente; // inyectado por authCliente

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
      email_verificado: cliente.email_verificado,
    },
    pedidos,
  });
});

module.exports = { misPedidos };
