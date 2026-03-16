const express = require('express');
const auth = require('../../middlewares/auth');
const inventarioController = require('../../controllers/inventario.controller');

const router = express.Router();

router.get('/movimientos', auth('manageProducts'), inventarioController.listarMovimientos);

module.exports = router;
