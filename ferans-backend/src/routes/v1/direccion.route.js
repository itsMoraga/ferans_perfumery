const express = require('express');
const authCliente = require('../../middlewares/authCliente');
const direccionController = require('../../controllers/direccion.controller');

const router = express.Router();

// Todas las rutas requieren autenticación de cliente
router.use(authCliente);

router.get('/me', direccionController.listar);
router.post('/me', direccionController.crear);
router.patch('/me/:id', direccionController.actualizar);
router.delete('/me/:id', direccionController.eliminar);

module.exports = router;
