const express = require('express');
const auth = require('../../middlewares/auth');
const analyticsController = require('../../controllers/analytics.controller');

const router = express.Router();

router.get('/', auth('managePedidos'), analyticsController.obtener);

module.exports = router;
