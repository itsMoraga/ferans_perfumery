const express = require('express');
const auth = require('../../middlewares/auth');
const resenaController = require('../../controllers/resena.controller');

const router = express.Router();

router.get('/', resenaController.listar);             // público — por ?producto_id=
router.post('/', resenaController.crear);             // público — crea pendiente
router.get('/admin', auth('managePedidos'), resenaController.listarAdmin);        // admin
router.patch('/:id/aprobar', auth('managePedidos'), resenaController.aprobar);   // admin
router.delete('/:id', auth('managePedidos'), resenaController.eliminar);         // admin

module.exports = router;
