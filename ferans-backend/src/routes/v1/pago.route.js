const express = require('express');
const pagoController = require('../../controllers/pago.controller');

const router = express.Router();

/**
 * POST /v1/pagos/paypal/create-order/:numero
 * Paso 1: crea la Order en PayPal y devuelve { orderId }.
 * El frontend usa ese orderId para abrir el popup de pago de PayPal (JS SDK).
 * Público: el cliente lo llama desde la tienda.
 */
router.post('/paypal/create-order/:numero', pagoController.createOrder);

/**
 * POST /v1/pagos/paypal/capture-order/:orderId
 * Paso 2: captura el pago aprobado y actualiza el estado del pedido.
 * Body: { numeroPedido: "FD-1234" }
 * Público: el frontend lo llama justo después de que el cliente aprueba.
 */
router.post('/paypal/capture-order/:orderId', pagoController.captureOrder);

module.exports = router;
