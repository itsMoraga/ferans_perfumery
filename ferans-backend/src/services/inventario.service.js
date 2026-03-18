/**
 * Servicio de inventario transaccional
 *
 * Flujo para pedidos PayPal:
 *  1. crear pedido  → stock se descuenta con motivo "Reserva PayPal – pendiente de pago"
 *  2a. pago OK      → el pedido pasa a Confirmado; el stock ya estaba descontado ✓
 *  2b. sin pago en 15 min → expirarPedidosPayPalPendientes() cancela el pedido y
 *                            crea movimientos de Entrada que devuelven el stock
 *
 * Para pedidos de otros métodos (Transferencia, Contra entrega, WhatsApp)
 * el stock se descuenta definitivamente al crear el pedido (sin reserva).
 */

const { Op } = require('sequelize');
const sequelize = require('../config/sequelize');
const logger = require('../config/logger');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Variante = require('../models/variante.model');
const MovimientoInventario = require('../models/movimiento-inventario.model');

const MINUTOS_EXPIRACION = 15;

/**
 * Libera el stock de todos los ítems de un pedido.
 * Crea movimientos de Entrada compensatorios.
 * Debe llamarse dentro de una transacción Sequelize.
 *
 * @param {object} pedido  Instancia Sequelize de Pedido (ya cargada)
 * @param {object} t       Transacción Sequelize activa
 */
const liberarReservaPedido = async (pedido, t) => {
  const detalles = await DetallePedido.findAll({
    where: { pedido_id: pedido.id },
    transaction: t,
  });

  for (const detalle of detalles) {
    // lock: true para evitar lecturas sucias en concurrencia
    const variante = await Variante.findByPk(detalle.variante_id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!variante) continue;

    const stockAnterior = variante.stock;
    const stockNuevo = stockAnterior + detalle.cantidad;

    await variante.update({ stock: stockNuevo }, { transaction: t });

    await MovimientoInventario.create(
      {
        tipo: 'Entrada',
        cantidad: detalle.cantidad,
        stock_anterior: stockAnterior,
        stock_nuevo: stockNuevo,
        motivo: 'Reserva liberada – pedido expirado sin pago',
        referencia: pedido.numero,
        producto_id: detalle.producto_id,
        variante_id: detalle.variante_id,
      },
      { transaction: t }
    );
  }
};

/**
 * Job de expiración: busca pedidos PayPal en estado Pendiente sin pago
 * y con más de MINUTOS_EXPIRACION minutos de antigüedad, los cancela
 * y devuelve el stock al inventario.
 *
 * Se llama periódicamente desde src/jobs/expiracion.job.js
 */
const expirarPedidosPayPalPendientes = async () => {
  const limite = new Date(Date.now() - MINUTOS_EXPIRACION * 60 * 1000);

  const pedidosExpirados = await Pedido.findAll({
    where: {
      metodo_pago: 'PayPal',
      estado_pago: 'Pendiente',
      estado: 'Pendiente',
      createdAt: { [Op.lt]: limite },
    },
  });

  if (pedidosExpirados.length === 0) return;

  logger.info(`Job expiración: ${pedidosExpirados.length} pedido(s) PayPal a cancelar`);

  for (const pedido of pedidosExpirados) {
    const t = await sequelize.transaction();
    try {
      await liberarReservaPedido(pedido, t);

      const notasActualizadas =
        (pedido.notas ? `${pedido.notas} | ` : '') +
        `Cancelado automáticamente: sin pago en ${MINUTOS_EXPIRACION} min`;

      await pedido.update(
        { estado: 'Cancelado', notas: notasActualizadas },
        { transaction: t }
      );

      await t.commit();
      logger.info(`Pedido ${pedido.numero} cancelado y reserva liberada`);
    } catch (err) {
      await t.rollback();
      logger.error(`Error al expirar pedido ${pedido.numero}: ${err.message}`);
    }
  }
};

module.exports = { liberarReservaPedido, expirarPedidosPayPalPendientes };
