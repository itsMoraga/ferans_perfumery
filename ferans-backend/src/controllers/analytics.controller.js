const { Op, fn, col, literal } = require('sequelize');
const sequelize = require('../config/sequelize');
const catchAsync = require('../utils/catchAsync');
const Pedido = require('../models/pedido.model');
const DetallePedido = require('../models/detalle-pedido.model');
const Producto = require('../models/producto.model');
const Cliente = require('../models/cliente.model');

// Intervalos de fecha reutilizables
const startOf = (unit) => {
  const now = new Date();
  if (unit === 'day') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  if (unit === 'week') {
    const day = now.getDay(); // 0=dom
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // lunes
    return new Date(now.getFullYear(), now.getMonth(), diff);
  }
  if (unit === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
};

const ventasPeriodo = async (desde) => {
  const result = await Pedido.findOne({
    attributes: [[fn('SUM', col('total')), 'total']],
    where: {
      estado: { [Op.notIn]: ['Cancelado'] },
      createdAt: { [Op.gte]: desde },
    },
    raw: true,
  });
  return parseFloat(result?.total || 0);
};

const obtener = catchAsync(async (_req, res) => {
  const hoy = startOf('day');
  const semana = startOf('week');
  const mes = startOf('month');

  // Ventas por período
  const [ventasHoy, ventasSemana, ventasMes] = await Promise.all([
    ventasPeriodo(hoy),
    ventasPeriodo(semana),
    ventasPeriodo(mes),
  ]);

  // Pedidos por estado
  const pedidosPorEstado = await Pedido.findAll({
    attributes: ['estado', [fn('COUNT', col('id')), 'total']],
    group: ['estado'],
    raw: true,
  });

  // Pedidos por método de pago
  const pedidosPorMetodo = await Pedido.findAll({
    attributes: ['metodo_pago', [fn('COUNT', col('id')), 'total']],
    group: ['metodo_pago'],
    raw: true,
  });

  // Top 5 productos más vendidos (por cantidad de unidades)
  const topProductos = await DetallePedido.findAll({
    attributes: [
      'producto_id',
      [fn('SUM', col('DetallePedido.cantidad')), 'unidades'],
      [fn('SUM', col('DetallePedido.subtotal')), 'ingresos'],
    ],
    include: [
      {
        model: Producto,
        as: 'producto',
        attributes: ['nombre'],
      },
    ],
    group: ['producto_id', 'producto.id'],
    order: [[literal('unidades'), 'DESC']],
    limit: 5,
    raw: true,
    nest: true,
  });

  // Totales generales
  const [totalPedidos, totalClientes] = await Promise.all([
    Pedido.count(),
    Cliente.count(),
  ]);

  // Últimos 5 pedidos
  const ultimosPedidos = await Pedido.findAll({
    attributes: ['numero', 'estado', 'total', 'createdAt'],
    include: [{ model: Cliente, as: 'cliente', attributes: ['nombre'] }],
    order: [['createdAt', 'DESC']],
    limit: 5,
  });

  res.json({
    ventas: { hoy: ventasHoy, semana: ventasSemana, mes: ventasMes },
    pedidosPorEstado,
    pedidosPorMetodo,
    topProductos: topProductos.map((p) => ({
      nombre: p.producto?.nombre || `Producto #${p.producto_id}`,
      unidades: Number(p.unidades),
      ingresos: parseFloat(p.ingresos),
    })),
    totales: { pedidos: totalPedidos, clientes: totalClientes },
    ultimosPedidos,
  });
});

module.exports = { obtener };
