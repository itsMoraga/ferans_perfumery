const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Variante = require('../models/variante.model');
const Producto = require('../models/producto.model');
const MovimientoInventario = require('../models/movimiento-inventario.model');

const listarPorProducto = catchAsync(async (req, res) => {
  const variantes = await Variante.findAll({
    where: { producto_id: req.params.productoId },
    order: [['id', 'ASC']],
  });

  res.json(variantes);
});

const crear = catchAsync(async (req, res) => {
  const producto = await Producto.findByPk(req.body.producto_id);
  if (!producto) throw new ApiError(httpStatus.BAD_REQUEST, 'Producto no encontrado');

  const variante = await Variante.create(req.body);

  if (variante.stock > 0) {
    await MovimientoInventario.create({
      tipo: 'Entrada',
      cantidad: variante.stock,
      stock_anterior: 0,
      stock_nuevo: variante.stock,
      motivo: 'Stock inicial de variante',
      referencia: null,
      producto_id: variante.producto_id,
      variante_id: variante.id,
    });
  }

  res.status(httpStatus.CREATED).json(variante);
});

const actualizar = catchAsync(async (req, res) => {
  const variante = await Variante.findByPk(req.params.id);
  if (!variante) throw new ApiError(httpStatus.NOT_FOUND, 'Variante no encontrada');

  const stockAnterior = variante.stock;
  await variante.update(req.body);

  if (typeof req.body.stock === 'number' && req.body.stock !== stockAnterior) {
    await MovimientoInventario.create({
      tipo: 'Ajuste',
      cantidad: req.body.stock - stockAnterior,
      stock_anterior: stockAnterior,
      stock_nuevo: req.body.stock,
      motivo: req.body.motivo || 'Ajuste manual desde admin',
      referencia: null,
      producto_id: variante.producto_id,
      variante_id: variante.id,
    });
  }

  res.json(variante);
});

const desactivar = catchAsync(async (req, res) => {
  const variante = await Variante.findByPk(req.params.id);
  if (!variante) throw new ApiError(httpStatus.NOT_FOUND, 'Variante no encontrada');

  await variante.update({ activo: false });
  res.status(httpStatus.NO_CONTENT).send();
});

module.exports = {
  listarPorProducto,
  crear,
  actualizar,
  desactivar,
};
