const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const auth = require('../../middlewares/auth');
const pedidoController = require('../../controllers/pedido.controller');

const router = express.Router();

const comprobantesDir = path.join(process.cwd(), 'uploads', 'comprobantes');
fs.mkdirSync(comprobantesDir, { recursive: true });

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => cb(null, comprobantesDir),
	filename: (req, file, cb) => {
		const safeName = file.originalname.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
		cb(null, `${req.params.numero}-${Date.now()}-${safeName}`);
	},
});

const uploadComprobante = multer({
	storage,
	limits: { fileSize: 5 * 1024 * 1024 },
	fileFilter: (_req, file, cb) => {
		const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
		if (!allowed.includes(file.mimetype)) {
			cb(new Error('Solo se permiten archivos JPG, PNG o PDF'));
			return;
		}
		cb(null, true);
	},
});

// Público: crear pedido desde la tienda y seguimiento
router.post('/', pedidoController.crear);
router.get('/:numero/seguimiento', pedidoController.obtener);
router.post('/:numero/comprobante', uploadComprobante.single('comprobante'), pedidoController.subirComprobante);

// Admin: listar, cambiar estado, verificar pago
router.get('/', auth('managePedidos'), pedidoController.listar);
router.get('/:numero', auth('managePedidos'), pedidoController.obtener);
router.patch('/:numero/estado', auth('managePedidos'), pedidoController.cambiarEstado);
router.patch('/:numero/pago', auth('managePedidos'), pedidoController.verificarPago);
router.patch('/:numero/despachar', auth('managePedidos'), pedidoController.despachar);

module.exports = router;
