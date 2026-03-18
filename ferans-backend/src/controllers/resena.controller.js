const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Resena = require('../models/resena.model');
const Producto = require('../models/producto.model');

// GET /resenas?producto_id=:id  — público, solo aprobadas
const listar = catchAsync(async (req, res) => {
  const { producto_id } = req.query;
  if (!producto_id) throw new ApiError(httpStatus.BAD_REQUEST, 'producto_id es requerido');

  const resenas = await Resena.findAll({
    where: { producto_id, aprobada: true },
    order: [['createdAt', 'DESC']],
    attributes: ['id', 'autor', 'calificacion', 'comentario', 'createdAt'],
  });

  res.json(resenas);
});

// POST /resenas — público, crea reseña pendiente de aprobación
const crear = catchAsync(async (req, res) => {
  const { producto_id, autor, calificacion, comentario } = req.body;

  if (!producto_id || !autor || !calificacion) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'producto_id, autor y calificacion son requeridos');
  }

  const cal = parseInt(calificacion);
  if (isNaN(cal) || cal < 1 || cal > 5) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'calificacion debe ser un número entre 1 y 5');
  }

  const producto = await Producto.findByPk(producto_id);
  if (!producto) throw new ApiError(httpStatus.NOT_FOUND, 'Producto no encontrado');

  const resena = await Resena.create({
    producto_id,
    autor: String(autor).trim().slice(0, 100),
    calificacion: cal,
    comentario: comentario ? String(comentario).trim() : null,
    aprobada: false,
  });

  res.status(httpStatus.CREATED).json({ message: 'Reseña recibida, pendiente de aprobación', id: resena.id });
});

// GET /resenas/admin — admin, todas las reseñas
const listarAdmin = catchAsync(async (req, res) => {
  const resenas = await Resena.findAll({
    include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'slug'] }],
    order: [['createdAt', 'DESC']],
  });
  res.json(resenas);
});

// PATCH /resenas/:id/aprobar — admin
const aprobar = catchAsync(async (req, res) => {
  const resena = await Resena.findByPk(req.params.id);
  if (!resena) throw new ApiError(httpStatus.NOT_FOUND, 'Reseña no encontrada');
  await resena.update({ aprobada: true });
  res.json(resena);
});

// DELETE /resenas/:id — admin
const eliminar = catchAsync(async (req, res) => {
  const resena = await Resena.findByPk(req.params.id);
  if (!resena) throw new ApiError(httpStatus.NOT_FOUND, 'Reseña no encontrada');
  await resena.destroy();
  res.status(httpStatus.NO_CONTENT).send();
});

module.exports = { listar, crear, listarAdmin, aprobar, eliminar };
