const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const auth = require('../../middlewares/auth');
const productoController = require('../../controllers/producto.controller');

const router = express.Router();

const productosDir = path.join(process.cwd(), 'uploads', 'productos');
fs.mkdirSync(productosDir, { recursive: true });

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => cb(null, productosDir),
	filename: (req, file, cb) => {
		const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
		cb(null, `producto-${req.params.id}-${Date.now()}${ext}`);
	},
});

const uploadImagen = multer({
	storage,
	limits: { fileSize: 5 * 1024 * 1024 },
	fileFilter: (_req, file, cb) => {
		const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
		if (!allowed.includes(file.mimetype)) {
			cb(new Error('Solo se permiten imágenes JPG, PNG, WebP o GIF'));
			return;
		}
		cb(null, true);
	},
});

// Rutas públicas — visibles en la tienda
router.get('/', productoController.listar);
router.get('/:slug', productoController.obtener);

// Rutas protegidas — solo admin
router.post('/', auth('manageProducts'), productoController.crear);
router.post('/:id/imagen', auth('manageProducts'), uploadImagen.single('imagen'), productoController.subirImagen);
router.patch('/:id', auth('manageProducts'), productoController.actualizar);
router.delete('/:id', auth('manageProducts'), productoController.eliminar);

module.exports = router;
