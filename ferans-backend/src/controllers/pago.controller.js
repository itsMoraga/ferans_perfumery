const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Producto = require('../models/producto.model');
const Cliente = require('../models/cliente.model');
const paypalService = require('../services/paypal.service');
const notificacion = require('../services/notificacion.service');

/**
 * POST /v1/pagos/paypal/create-order/:numero
 *
 * Paso 1 del flujo PayPal.
 * El frontend llama este endpoint ANTES de mostrar los botones de PayPal.
 * Devuelve el orderId que el JS SDK de PayPal necesita para abrir el popup de pago.
 */
const createOrder = catchAsync(async (req, res) => {
  const pedido = await Pedido.findOne({
    where: { numero: req.params.numero },
    include: [
      {
        model: DetallePedido,
        as: 'detalles',
        include: [{ model: Producto, as: 'producto' }],
      },
    ],
  });

  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');

  if (pedido.estado_pago === 'Verificado') {
    throw new ApiError(httpStatus.CONFLICT, 'El pedido ya tiene un pago verificado');
  }

  if (['Cancelado', 'Entregado'].includes(pedido.estado)) {
    throw new ApiError(httpStatus.CONFLICT, `No se puede pagar un pedido en estado "${pedido.estado}"`);
  }

  const { orderId } = await paypalService.crearOrden(pedido);

  // Marcar método de pago como PayPal desde que inicia el flujo
  await pedido.update({ metodo_pago: 'PayPal' });

  logger.info(`PayPal order creada: ${orderId} para pedido ${pedido.numero}`);

  res.status(httpStatus.CREATED).json({ orderId });
});

/**
 * POST /v1/pagos/paypal/capture-order/:orderId
 *
 * Paso 2 del flujo PayPal.
 * El frontend llama este endpoint DESPUÉS de que el cliente aprobó el pago en el popup.
 * Body: { numeroPedido: "FD-1234" }
 */
const captureOrder = catchAsync(async (req, res) => {
  const { numeroPedido } = req.body;

  if (!numeroPedido) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'numeroPedido es requerido en el body');
  }

  const pedido = await Pedido.findOne({ where: { numero: numeroPedido } });
  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');

  if (pedido.estado === 'Cancelado') {
    throw new ApiError(httpStatus.CONFLICT, 'El pedido fue cancelado (reserva expirada). Crea un nuevo pedido.');
  }

  if (pedido.estado_pago === 'Verificado') {
    throw new ApiError(httpStatus.CONFLICT, 'El pedido ya tiene un pago verificado.');
  }

  let captureData;
  try {
    captureData = await paypalService.capturarOrden(req.params.orderId);
  } catch (err) {
    const paypalMsg = err.response?.data?.message || err.message;
    logger.error(`PayPal capture error: ${paypalMsg}`);
    await pedido.update({ estado_pago: 'Rechazado' });
    throw new ApiError(httpStatus.PAYMENT_REQUIRED, `Error al capturar el pago: ${paypalMsg}`);
  }

  const captureStatus = captureData.status; // COMPLETED | APPROVED | VOIDED ...

  if (captureStatus === 'COMPLETED') {
    const updates = { estado_pago: 'Verificado' };
    if (pedido.estado === 'Pendiente') updates.estado = 'Confirmado';
    await pedido.update(updates);
    logger.info(`PayPal pago capturado OK: orden ${req.params.orderId} – pedido ${numeroPedido}`);

    // Email de pago confirmado al cliente (fire-and-forget)
    const pedidoConCliente = await Pedido.findOne({
      where: { numero: numeroPedido },
      include: [{ model: Cliente, as: 'cliente' }],
    });
    notificacion.pagoConfirmado(pedidoConCliente);
  } else {
    await pedido.update({ estado_pago: 'Pendiente' });
    logger.warn(`PayPal capture status inesperado: ${captureStatus} – pedido ${numeroPedido}`);
  }

  res.json({
    status: captureStatus,
    estado_pago: captureStatus === 'COMPLETED' ? 'Verificado' : 'Pendiente',
    pedido: numeroPedido,
  });
});

module.exports = { createOrder, captureOrder };
