/**
 * Job de expiración de reservas de inventario
 *
 * Corre cada 60 segundos y cancela pedidos PayPal que
 * llevan más de 15 minutos sin completar el pago,
 * devolviendo el stock al inventario.
 */

const logger = require('../config/logger');
const { expirarPedidosPayPalPendientes } = require('../services/inventario.service');

const INTERVALO_MS = 60 * 1000; // cada 60 segundos

const iniciarJob = () => {
  logger.info('Job expiración de reservas iniciado (intervalo: 60 s, umbral: 15 min)');

  setInterval(async () => {
    try {
      await expirarPedidosPayPalPendientes();
    } catch (err) {
      logger.error(`Job expiración – error inesperado: ${err.message}`);
    }
  }, INTERVALO_MS);
};

module.exports = { iniciarJob };
