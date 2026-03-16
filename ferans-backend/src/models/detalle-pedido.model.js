const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Pedido = require('./pedido.model');
const Producto = require('./producto.model');
const Variante = require('./variante.model');

const DetallePedido = sequelize.define('DetallePedido', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  cantidad: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    defaultValue: 1,
  },
  precio_unitario: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Precio al momento de la compra',
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  pedido_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'pedidos', key: 'id' },
  },
  producto_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'productos', key: 'id' },
  },
  variante_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    references: { model: 'variantes', key: 'id' },
  },
}, {
  tableName: 'detalles_pedidos',
  timestamps: false,
});

DetallePedido.belongsTo(Pedido, { foreignKey: 'pedido_id', as: 'pedido' });
DetallePedido.belongsTo(Producto, { foreignKey: 'producto_id', as: 'producto' });
DetallePedido.belongsTo(Variante, { foreignKey: 'variante_id', as: 'variante' });
Pedido.hasMany(DetallePedido, { foreignKey: 'pedido_id', as: 'detalles' });

module.exports = DetallePedido;
