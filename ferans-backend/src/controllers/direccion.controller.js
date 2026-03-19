const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Direccion = require('../models/direccion.model');

// GET /direcciones/me → listar direcciones del cliente autenticado
const listar = catchAsync(async (req, res) => {
  const direcciones = await Direccion.findAll({
    where: { cliente_id: req.cliente.id },
    order: [['es_predeterminada', 'DESC'], ['createdAt', 'ASC']],
  });
  res.json(direcciones);
});

// POST /direcciones/me → crear dirección
const crear = catchAsync(async (req, res) => {
  const { alias, direccion, ciudad, referencia, es_predeterminada } = req.body;
  if (!direccion || !direccion.trim()) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'La dirección es obligatoria');
  }

  // Si se marca como predeterminada, quitar el flag de las otras
  if (es_predeterminada) {
    await Direccion.update(
      { es_predeterminada: false },
      { where: { cliente_id: req.cliente.id } }
    );
  }

  const nueva = await Direccion.create({
    cliente_id: req.cliente.id,
    alias: alias?.trim() || 'Casa',
    direccion: direccion.trim(),
    ciudad: ciudad?.trim() || null,
    referencia: referencia?.trim() || null,
    es_predeterminada: !!es_predeterminada,
  });

  res.status(httpStatus.CREATED).json(nueva);
});

// PATCH /direcciones/me/:id → actualizar dirección
const actualizar = catchAsync(async (req, res) => {
  const dir = await Direccion.findOne({
    where: { id: req.params.id, cliente_id: req.cliente.id },
  });
  if (!dir) throw new ApiError(httpStatus.NOT_FOUND, 'Dirección no encontrada');

  const { alias, direccion, ciudad, referencia, es_predeterminada } = req.body;

  if (es_predeterminada) {
    await Direccion.update(
      { es_predeterminada: false },
      { where: { cliente_id: req.cliente.id } }
    );
  }

  await dir.update({
    alias: alias?.trim() ?? dir.alias,
    direccion: direccion?.trim() ?? dir.direccion,
    ciudad: ciudad?.trim() ?? dir.ciudad,
    referencia: referencia?.trim() ?? dir.referencia,
    es_predeterminada: es_predeterminada !== undefined ? !!es_predeterminada : dir.es_predeterminada,
  });

  res.json(dir);
});

// DELETE /direcciones/me/:id → eliminar dirección
const eliminar = catchAsync(async (req, res) => {
  const dir = await Direccion.findOne({
    where: { id: req.params.id, cliente_id: req.cliente.id },
  });
  if (!dir) throw new ApiError(httpStatus.NOT_FOUND, 'Dirección no encontrada');
  await dir.destroy();
  res.status(httpStatus.NO_CONTENT).send();
});

module.exports = { listar, crear, actualizar, eliminar };
