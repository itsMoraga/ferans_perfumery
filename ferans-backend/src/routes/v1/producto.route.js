const express = require('express');
const auth = require('../../middlewares/auth');
const productoController = require('../../controllers/producto.controller');

const router = express.Router();

// Rutas públicas — visibles en la tienda
router.get('/', productoController.listar);
router.get('/:slug', productoController.obtener);

// Rutas protegidas — solo admin
router.post('/', auth('manageProducts'), productoController.crear);
router.patch('/:id', auth('manageProducts'), productoController.actualizar);
router.delete('/:id', auth('manageProducts'), productoController.eliminar);

module.exports = router;
