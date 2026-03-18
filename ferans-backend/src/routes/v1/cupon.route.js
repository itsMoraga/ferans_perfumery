const express = require('express');
const auth = require('../../middlewares/auth');
const cuponController = require('../../controllers/cupon.controller');

const router = express.Router();

// Público: validar código antes de crear pedido
router.post('/validar', cuponController.validar);

// Admin
router.get('/', auth('managePedidos'), cuponController.listar);
router.post('/', auth('managePedidos'), cuponController.crear);
router.patch('/:codigo/desactivar', auth('managePedidos'), cuponController.desactivar);

module.exports = router;
