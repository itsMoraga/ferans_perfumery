const catchAsync = require('../utils/catchAsync');
const MovimientoInventario = require('../models/movimiento-inventario.model');
const Producto = require('../models/producto.model');
const Variante = require('../models/variante.model');
const { Op } = require('sequelize');

const listarMovimientos = catchAsync(async (req, res) => {
  const { tipo, producto_id, fecha_desde, fecha_hasta, page = 1, limit = 30 } = req.query;

  const where = {};
  if (tipo) where.tipo = tipo;
  if (producto_id) where.producto_id = producto_id;

  if (fecha_desde || fecha_hasta) {
    where.created_at = {};
    if (fecha_desde) {
      where.created_at[Op.gte] = new Date(`${fecha_desde}T00:00:00.000Z`);
    }
    if (fecha_hasta) {
      where.created_at[Op.lte] = new Date(`${fecha_hasta}T23:59:59.999Z`);
    }
  }

  const offset = (parseInt(page) - 1) * parseInt(limit);

  const { count, rows } = await MovimientoInventario.findAndCountAll({
    where,
    include: [
      { model: Producto, as: 'producto', attributes: ['id', 'nombre'] },
      { model: Variante, as: 'variante', attributes: ['id', 'etiqueta', 'sku'] },
    ],
    order: [['created_at', 'DESC']],
    limit: parseInt(limit),
    offset,
  });

  res.json({
    results: rows,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(count / parseInt(limit)),
    totalResults: count,
  });
});

module.exports = {
  listarMovimientos,
};
