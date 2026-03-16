const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Producto = require('./producto.model');
const Variante = require('./variante.model');

const MovimientoInventario = sequelize.define('MovimientoInventario', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  tipo: {
    type: DataTypes.ENUM('Entrada', 'Salida', 'Ajuste'),
    allowNull: false,
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  stock_anterior: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  stock_nuevo: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  motivo: {
    type: DataTypes.STRING(120),
    allowNull: true,
  },
  referencia: {
    type: DataTypes.STRING(60),
    allowNull: true,
    comment: 'Ej: numero de pedido FD-1001',
  },
  producto_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'productos', key: 'id' },
  },
  variante_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'variantes', key: 'id' },
  },
}, {
  tableName: 'movimientos_inventario',
});

MovimientoInventario.belongsTo(Producto, { foreignKey: 'producto_id', as: 'producto' });
MovimientoInventario.belongsTo(Variante, { foreignKey: 'variante_id', as: 'variante' });
Variante.hasMany(MovimientoInventario, { foreignKey: 'variante_id', as: 'movimientos' });

module.exports = MovimientoInventario;
