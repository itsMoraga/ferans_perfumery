const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Producto = require('./producto.model');

const Resena = sequelize.define('Resena', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  producto_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'productos', key: 'id' },
  },
  cliente_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,  // nullable para reseñas antiguas sin cuenta
    references: { model: 'clientes', key: 'id' },
  },
  autor: { type: DataTypes.STRING(100), allowNull: false },
  calificacion: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false }, // 1–5
  comentario: { type: DataTypes.TEXT, allowNull: true },
  aprobada: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
  tableName: 'resenas',
});

Resena.belongsTo(Producto, { foreignKey: 'producto_id', as: 'producto' });
Producto.hasMany(Resena, { foreignKey: 'producto_id', as: 'resenas' });

module.exports = Resena;
