const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Categoria = require('../models/categoria.model');

const listar = catchAsync(async (req, res) => {
  const categorias = await Categoria.findAll({ where: { activo: true }, order: [['nombre', 'ASC']] });
  res.json(categorias);
});

const crear = catchAsync(async (req, res) => {
  const categoria = await Categoria.create(req.body);
  res.status(httpStatus.CREATED).json(categoria);
});

const actualizar = catchAsync(async (req, res) => {
  const categoria = await Categoria.findByPk(req.params.id);
  if (!categoria) throw new ApiError(httpStatus.NOT_FOUND, 'Categoría no encontrada');
  await categoria.update(req.body);
  res.json(categoria);
});

module.exports = { listar, crear, actualizar };
