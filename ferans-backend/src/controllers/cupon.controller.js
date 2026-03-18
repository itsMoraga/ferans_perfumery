const httpStatus = require('http-status');
const { Op } = require('sequelize');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Cupon = require('../models/cupon.model');

// Valida un cupón y devuelve sus datos (endpoint público, lo usa el carrito)
const validar = catchAsync(async (req, res) => {
  const codigo = String(req.body.codigo || '').toUpperCase().trim();
  if (!codigo) throw new ApiError(httpStatus.BAD_REQUEST, 'Ingresa un código de cupón');

  const cupon = await Cupon.findOne({ where: { codigo } });
  if (!cupon || !cupon.activo) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Cupón inválido o desactivado');
  }

  if (cupon.fecha_expiracion) {
    const hoy = new Date().toISOString().slice(0, 10);
    if (hoy > cupon.fecha_expiracion) {
      throw new ApiError(httpStatus.GONE, 'Este cupón ha expirado');
    }
  }

  if (cupon.limite_usos !== null && cupon.usos_actuales >= cupon.limite_usos) {
    throw new ApiError(httpStatus.GONE, 'Este cupón ya alcanzó el límite de usos');
  }

  res.json({
    codigo: cupon.codigo,
    tipo: cupon.tipo,
    valor: parseFloat(cupon.valor),
  });
});

// Listar cupones (admin)
const listar = catchAsync(async (_req, res) => {
  const cupones = await Cupon.findAll({ order: [['createdAt', 'DESC']] });
  res.json(cupones);
});

// Crear cupón (admin)
const crear = catchAsync(async (req, res) => {
  const { codigo, tipo, valor, fecha_expiracion, limite_usos } = req.body;

  if (!codigo || !tipo || valor === undefined) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'codigo, tipo y valor son obligatorios');
  }
  if (!['porcentaje', 'monto_fijo'].includes(tipo)) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'tipo debe ser "porcentaje" o "monto_fijo"');
  }
  if (tipo === 'porcentaje' && (valor <= 0 || valor > 100)) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Para porcentaje el valor debe estar entre 1 y 100');
  }
  if (tipo === 'monto_fijo' && valor <= 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'El monto fijo debe ser mayor a 0');
  }

  const existe = await Cupon.findOne({ where: { codigo: codigo.toUpperCase().trim() } });
  if (existe) throw new ApiError(httpStatus.CONFLICT, 'Ya existe un cupón con ese código');

  const cupon = await Cupon.create({
    codigo,
    tipo,
    valor,
    fecha_expiracion: fecha_expiracion || null,
    limite_usos: limite_usos || null,
  });

  res.status(httpStatus.CREATED).json(cupon);
});

// Desactivar cupón (admin)
const desactivar = catchAsync(async (req, res) => {
  const cupon = await Cupon.findOne({
    where: { codigo: req.params.codigo.toUpperCase() },
  });
  if (!cupon) throw new ApiError(httpStatus.NOT_FOUND, 'Cupón no encontrado');
  await cupon.update({ activo: false });
  res.json(cupon);
});

module.exports = { validar, listar, crear, desactivar };
