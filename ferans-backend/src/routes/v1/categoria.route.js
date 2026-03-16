const express = require('express');
const auth = require('../../middlewares/auth');
const categoriaController = require('../../controllers/categoria.controller');

const router = express.Router();

router.get('/', categoriaController.listar);
router.post('/', auth('manageProducts'), categoriaController.crear);
router.patch('/:id', auth('manageProducts'), categoriaController.actualizar);

module.exports = router;
