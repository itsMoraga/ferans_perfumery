const express = require('express');
const authCliente = require('../../middlewares/authCliente');
const clienteController = require('../../controllers/cliente.controller');

const router = express.Router();

// GET /clientes/me/pedidos — requiere JWT de cliente
router.get('/me/pedidos', authCliente, clienteController.misPedidos);
// PATCH /clientes/me — actualizar perfil
router.patch('/me', authCliente, clienteController.actualizarPerfil);

module.exports = router;
