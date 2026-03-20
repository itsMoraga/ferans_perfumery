const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const { Op } = require('sequelize');
const Categoria = require('../models/categoria.model');
const Producto = require('../models/producto.model');
const Variante = require('../models/variante.model');

const listar = catchAsync(async (req, res) => {
  const { categoria, genero, buscar, minPrecio, maxPrecio, destacado, incluirInactivos, page = 1, limit = 20 } = req.query;

  const where = {};
  if (!incluirInactivos || incluirInactivos === 'false') {
    where.activo = true;
  }

  if (genero) where.genero = genero;
  if (destacado) where.destacado = true;
  if (buscar) where.nombre = { [Op.like]: `%${buscar}%` };
  if (minPrecio || maxPrecio) {
    where.precio = {};
    if (minPrecio) where.precio[Op.gte] = parseFloat(minPrecio);
    if (maxPrecio) where.precio[Op.lte] = parseFloat(maxPrecio);
  }

  const include = [
    { model: Categoria, as: 'categoria', attributes: ['id', 'nombre', 'slug'] },
    { model: Variante, as: 'variantes', where: { activo: true }, required: false },
  ];

  if (categoria) {
    include[0].where = { slug: categoria };
    include[0].required = true;
  }

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const { count, rows } = await Producto.findAndCountAll({
    where,
    include,
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']],
    distinct: true,
  });

  res.json({
    results: rows,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(count / parseInt(limit)),
    totalResults: count,
  });
});

const obtener = catchAsync(async (req, res) => {
  const producto = await Producto.findOne({
    where: { slug: req.params.slug, activo: true },
    include: [
      { model: Categoria, as: 'categoria' },
      { model: Variante, as: 'variantes', where: { activo: true }, required: false },
    ],
  });

  if (!producto) throw new ApiError(httpStatus.NOT_FOUND, 'Producto no encontrado');
  res.json(producto);
});

const crear = catchAsync(async (req, res) => {
  const producto = await Producto.create(req.body);
  res.status(httpStatus.CREATED).json(producto);
});

const actualizar = catchAsync(async (req, res) => {
  const producto = await Producto.findByPk(req.params.id);
  if (!producto) throw new ApiError(httpStatus.NOT_FOUND, 'Producto no encontrado');

  await producto.update(req.body);
  res.json(producto);
});

const eliminar = catchAsync(async (req, res) => {
  const producto = await Producto.findByPk(req.params.id);
  if (!producto) throw new ApiError(httpStatus.NOT_FOUND, 'Producto no encontrado');

  await producto.update({ activo: false });
  res.status(httpStatus.NO_CONTENT).send();
});

const subirImagen = catchAsync(async (req, res) => {
  const producto = await Producto.findByPk(req.params.id);
  if (!producto) throw new ApiError(httpStatus.NOT_FOUND, 'Producto no encontrado');
  if (!req.file) throw new ApiError(httpStatus.BAD_REQUEST, 'No se recibió ninguna imagen');

  const appUrl = process.env.APP_URL || 'http://localhost:4000';
  const url = `${appUrl}/uploads/productos/${req.file.filename}`;
  await producto.update({ imagen_principal: url });
  res.json({ url });
});

module.exports = { listar, obtener, crear, actualizar, eliminar, subirImagen };
