const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Producto = require('./producto.model');

// Variante: perfume 50ml, 100ml | camisa S, M, L | calzado talla 38, etc.
const Variante = sequelize.define('Variante', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  etiqueta: {
    type: DataTypes.STRING(80),
    allowNull: false,
    comment: 'Ej: 100ml, Talla M, Negro, 40',
  },
  precio_extra: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: 'Precio adicional sobre el precio base del producto',
  },
  stock: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
  },
  sku: {
    type: DataTypes.STRING(60),
    allowNull: true,
    unique: true,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  producto_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'productos', key: 'id' },
  },
}, {
  tableName: 'variantes',
});

Variante.belongsTo(Producto, { foreignKey: 'producto_id', as: 'producto' });
Producto.hasMany(Variante, { foreignKey: 'producto_id', as: 'variantes' });

module.exports = Variante;
