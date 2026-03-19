const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Cliente = require('../models/cliente.model');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Producto = require('../models/producto.model');
const bcrypt = require('bcryptjs');

// GET /clientes/me/pedidos — requiere authCliente
const misPedidos = catchAsync(async (req, res) => {
  const cliente = req.cliente;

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
      id: cliente.id,
      nombre: cliente.nombre,
      telefono: cliente.telefono,
      email: cliente.email,
      ciudad: cliente.ciudad,
      direccion: cliente.direccion,
      foto_perfil: cliente.foto_perfil,
      email_verificado: cliente.email_verificado,
    },
    pedidos,
  });
});

// PATCH /clientes/me — actualizar perfil del cliente autenticado
const actualizarPerfil = catchAsync(async (req, res) => {
  const cliente = req.cliente;
  const { nombre, telefono, email, ciudad, direccion, password_actual, password_nueva } = req.body;

  const updates = {};
  if (nombre?.trim()) updates.nombre = nombre.trim();
  if (telefono?.trim()) updates.telefono = telefono.trim();
  if (email !== undefined) updates.email = email?.trim() || null;
  if (ciudad !== undefined) updates.ciudad = ciudad?.trim() || null;
  if (direccion !== undefined) updates.direccion = direccion?.trim() || null;

  // Cambio de contraseña
  if (password_nueva) {
    if (!password_actual) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'Ingresa tu contraseña actual para cambiarla');
    }
    if (!cliente.password_hash) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'Tu cuenta no tiene contraseña (login con Google)');
    }
    const esValida = await bcrypt.compare(password_actual, cliente.password_hash);
    if (!esValida) throw new ApiError(httpStatus.BAD_REQUEST, 'Contraseña actual incorrecta');
    updates.password_hash = await bcrypt.hash(password_nueva, 12);
  }

  await cliente.update(updates);
  await cliente.reload();

  res.json({
    id: cliente.id,
    nombre: cliente.nombre,
    telefono: cliente.telefono,
    email: cliente.email,
    ciudad: cliente.ciudad,
    direccion: cliente.direccion,
    foto_perfil: cliente.foto_perfil,
    email_verificado: cliente.email_verificado,
  });
});

module.exports = { misPedidos, actualizarPerfil };
