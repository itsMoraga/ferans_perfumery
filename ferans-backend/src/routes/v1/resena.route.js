const express = require('express');
const auth = require('../../middlewares/auth');
const authCliente = require('../../middlewares/authCliente');
const resenaController = require('../../controllers/resena.controller');

const router = express.Router();

router.get('/', resenaController.listar);                                         // público
router.post('/', authCliente, resenaController.crear);                            // requiere login de cliente
router.get('/admin', auth('managePedidos'), resenaController.listarAdmin);        // admin
router.patch('/:id/aprobar', auth('managePedidos'), resenaController.aprobar);   // admin
router.delete('/:id', auth('managePedidos'), resenaController.eliminar);         // admin

module.exports = router;
