const express = require('express');
const auth = require('../../middlewares/auth');
const varianteController = require('../../controllers/variante.controller');

const router = express.Router();

router.get('/producto/:productoId', auth('manageProducts'), varianteController.listarPorProducto);
router.post('/', auth('manageProducts'), varianteController.crear);
router.patch('/:id', auth('manageProducts'), varianteController.actualizar);
router.delete('/:id', auth('manageProducts'), varianteController.desactivar);

module.exports = router;
