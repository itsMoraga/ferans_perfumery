const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Producto = require('../models/producto.model');
const Cliente = require('../models/cliente.model');
const Variante = require('../models/variante.model');
const { ComprobantePago } = require('../models');
const MovimientoInventario = require('../models/movimiento-inventario.model');
const sequelize = require('../config/sequelize');
const notificacion = require('../services/notificacion.service');
const Cupon = require('../models/cupon.model');

// Generar numero correlativo FD-XXXX
const generarNumero = async () => {
  const ultimo = await Pedido.findOne({ order: [['id', 'DESC']] });
  const siguiente = ultimo ? ultimo.id + 1 : 1001;
  return `FD-${siguiente}`;
};

const listar = catchAsync(async (req, res) => {
  const { estado, metodo_pago, page = 1, limit = 20 } = req.query;
  const where = {};

  if (estado) where.estado = estado;
  if (metodo_pago) where.metodo_pago = metodo_pago;

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const { count, rows } = await Pedido.findAndCountAll({
    where,
    include: [{ model: Cliente, as: 'cliente' }, { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto' }] }],
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']],
    distinct: true,
  });

  const numeros = rows.map((pedido) => pedido.numero);
  const comprobantes = numeros.length
    ? await ComprobantePago.find({ pedidoNumero: { $in: numeros } }).sort({ createdAt: -1 })
    : [];

  const comprobantePorPedido = {};
  for (const comprobante of comprobantes) {
    if (!comprobantePorPedido[comprobante.pedidoNumero]) {
      comprobantePorPedido[comprobante.pedidoNumero] = comprobante;
    }
  }

  const hydratedRows = rows.map((pedido) => {
    const plain = pedido.toJSON();
    plain.comprobante = comprobantePorPedido[plain.numero] || null;
    return plain;
  });

  res.json({
    results: hydratedRows,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(count / parseInt(limit)),
    totalResults: count,
  });
});

const obtener = catchAsync(async (req, res) => {
  const pedido = await Pedido.findOne({
    where: { numero: req.params.numero },
    include: [
      { model: Cliente, as: 'cliente' },
      {
        model: DetallePedido, as: 'detalles',
        include: [
          { model: Producto, as: 'producto' },
          { model: Variante, as: 'variante' },
        ],
      },
    ],
  });

  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');
  res.json(pedido);
});

const crear = catchAsync(async (req, res) => {
  const { cliente, items, metodo_pago, direccion_entrega, notas, codigo_cupon } = req.body;

  const t = await sequelize.transaction();
  try {
    // Upsert cliente por telefono
    const [clienteReg] = await Cliente.findOrCreate({
      where: { telefono: cliente.telefono },
      defaults: cliente,
      transaction: t,
    });

    let subtotal = 0;
    const detallesData = [];
    const movimientoIds = [];

    for (const item of items) {
      const producto = await Producto.findByPk(item.producto_id, { transaction: t });
      if (!producto) throw new ApiError(httpStatus.BAD_REQUEST, `Producto ${item.producto_id} no existe`);

      let variante = null;
      if (item.variante_id) {
        variante = await Variante.findByPk(item.variante_id, { transaction: t });
      } else {
        variante = await Variante.findOne({
          where: { producto_id: item.producto_id, activo: true },
          order: [['id', 'ASC']],
          transaction: t,
        });
      }

      if (!variante) {
        throw new ApiError(httpStatus.BAD_REQUEST, `No hay variante activa para producto ${producto.nombre}`);
      }

      if (variante.stock < item.cantidad) {
        throw new ApiError(httpStatus.CONFLICT, `Stock insuficiente para ${producto.nombre} - ${variante.etiqueta}`);
      }

      const precio = parseFloat(producto.precio) + (item.precio_extra || 0);
      const itemSubtotal = precio * item.cantidad;
      subtotal += itemSubtotal;

      detallesData.push({
        producto_id: item.producto_id,
        variante_id: variante.id,
        cantidad: item.cantidad,
        precio_unitario: precio,
        subtotal: itemSubtotal,
      });

      const stockAnterior = variante.stock;
      const stockNuevo = stockAnterior - item.cantidad;
      await variante.update({ stock: stockNuevo }, { transaction: t });

      const movimiento = await MovimientoInventario.create({
        tipo: 'Salida',
        cantidad: item.cantidad,
        stock_anterior: stockAnterior,
        stock_nuevo: stockNuevo,
        motivo: metodo_pago === 'PayPal' ? 'Reserva PayPal – pendiente de pago' : 'Venta por pedido',
        referencia: null,
        producto_id: item.producto_id,
        variante_id: variante.id,
      }, { transaction: t });

      movimientoIds.push(movimiento.id);
    }

    const costoEnvio = subtotal >= 1500 ? 0 : 90;

    // Aplicar cupón si viene en el body
    let descuento = 0;
    let cuponAplicado = null;
    if (codigo_cupon) {
      const codigoNorm = String(codigo_cupon).toUpperCase().trim();
      const cupon = await Cupon.findOne({ where: { codigo: codigoNorm, activo: true }, transaction: t });
      const hoy = new Date().toISOString().slice(0, 10);
      const vigente = !cupon?.fecha_expiracion || hoy <= cupon.fecha_expiracion;
      const dentroLimite = cupon?.limite_usos === null || cupon?.usos_actuales < cupon?.limite_usos;
      if (cupon && vigente && dentroLimite) {
        if (cupon.tipo === 'porcentaje') {
          descuento = Math.round(subtotal * parseFloat(cupon.valor) / 100 * 100) / 100;
        } else {
          descuento = Math.min(parseFloat(cupon.valor), subtotal);
        }
        cuponAplicado = cupon;
      }
    }

    const pedido = await Pedido.create({
      numero: await generarNumero(),
      estado: 'Pendiente',
      metodo_pago: metodo_pago || 'WhatsApp',
      estado_pago: 'Pendiente',
      subtotal,
      costo_envio: costoEnvio,
      descuento,
      codigo_cupon: cuponAplicado ? cuponAplicado.codigo : null,
      total: subtotal + costoEnvio - descuento,
      direccion_entrega,
      notas,
      cliente_id: clienteReg.id,
    }, { transaction: t });

    if (movimientoIds.length) {
      await MovimientoInventario.update(
        { referencia: pedido.numero },
        { where: { id: movimientoIds }, transaction: t }
      );
    }

    for (const detalle of detallesData) {
      await DetallePedido.create({ ...detalle, pedido_id: pedido.id }, { transaction: t });
    }

    await t.commit();

    // Incrementar usos del cupón (fuera de la transacción, fire-and-forget)
    if (cuponAplicado) {
      Cupon.increment('usos_actuales', { where: { id: cuponAplicado.id } }).catch(() => {});
    }

    // Email de confirmación al cliente (fire-and-forget)
    const pedidoConDetalles = await Pedido.findOne({
      where: { id: pedido.id },
      include: [
        { model: Cliente, as: 'cliente' },
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto' }, { model: Variante, as: 'variante' }] },
      ],
    });
    notificacion.pedidoRecibido(pedidoConDetalles);

    res.status(httpStatus.CREATED).json({ numero: pedido.numero, total: pedido.total });
  } catch (err) {
    await t.rollback();
    throw err;
  }
});

const cambiarEstado = catchAsync(async (req, res) => {
  const pedido = await Pedido.findOne({
    where: { numero: req.params.numero },
    include: [{ model: Cliente, as: 'cliente' }],
  });
  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');

  const estadosValidos = ['Pendiente', 'Confirmado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado'];
  if (!estadosValidos.includes(req.body.estado)) throw new ApiError(httpStatus.BAD_REQUEST, 'Estado no válido');

  const estadoAnterior = pedido.estado;
  await pedido.update({ estado: req.body.estado });

  // Email de actualización al cliente (fire-and-forget)
  if (estadoAnterior !== req.body.estado) {
    notificacion.estadoActualizado(pedido, estadoAnterior);
  }

  res.json(pedido);
});

const verificarPago = catchAsync(async (req, res) => {
  const pedido = await Pedido.findOne({ where: { numero: req.params.numero } });
  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');

  const { estado_pago } = req.body;
  if (!['Verificado', 'Rechazado'].includes(estado_pago)) throw new ApiError(httpStatus.BAD_REQUEST, 'Estado de pago no válido');

  await pedido.update({
    estado_pago,
    estado: estado_pago === 'Verificado' ? 'Confirmado' : pedido.estado,
  });

  await ComprobantePago.findOneAndUpdate(
    { pedidoNumero: pedido.numero },
    { estado: estado_pago, observacion: req.body.observacion || '' },
    { sort: { createdAt: -1 } }
  );

  res.json(pedido);
});

const subirComprobante = catchAsync(async (req, res) => {
  const pedido = await Pedido.findOne({ where: { numero: req.params.numero } });
  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');

  if (!req.file) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Debes adjuntar un archivo de comprobante');
  }

  const fileUrl = `/uploads/comprobantes/${req.file.filename}`;

  const comprobante = await ComprobantePago.create({
    pedidoNumero: pedido.numero,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    url: fileUrl,
    estado: 'Pendiente',
  });

  await pedido.update({ estado_pago: 'Pendiente' });

  res.status(httpStatus.CREATED).json(comprobante);
});

const despachar = catchAsync(async (req, res) => {
  const { numero_guia, empresa_envio } = req.body;

  if (!numero_guia || !numero_guia.trim()) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'El número de guía es obligatorio');
  }

  const pedido = await Pedido.findOne({
    where: { numero: req.params.numero },
    include: [{ model: Cliente, as: 'cliente' }],
  });
  if (!pedido) throw new ApiError(httpStatus.NOT_FOUND, 'Pedido no encontrado');

  await pedido.update({
    estado: 'Enviado',
    numero_guia: numero_guia.trim(),
    empresa_envio: empresa_envio ? empresa_envio.trim() : null,
  });

  notificacion.pedidoEnviado(pedido);

  res.json(pedido);
});

module.exports = { listar, obtener, crear, cambiarEstado, verificarPago, subirComprobante, despachar };
