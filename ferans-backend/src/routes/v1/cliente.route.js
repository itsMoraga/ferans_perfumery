const express = require('express');
const clienteController = require('../../controllers/cliente.controller');

const router = express.Router();

router.post('/historial', clienteController.historial); // público

module.exports = router;
