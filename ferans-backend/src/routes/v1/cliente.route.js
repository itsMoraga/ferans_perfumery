const express = require('express');
const authCliente = require('../../middlewares/authCliente');
const clienteController = require('../../controllers/cliente.controller');

const router = express.Router();

// GET /clientes/me/pedidos — requiere JWT de cliente
router.get('/me/pedidos', authCliente, clienteController.misPedidos);

module.exports = router;
