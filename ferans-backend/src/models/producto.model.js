const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Categoria = require('./categoria.model');

const Producto = sequelize.define('Producto', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  nombre: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING(160),
    allowNull: false,
    unique: true,
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  descripcion_corta: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  precio: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  genero: {
    type: DataTypes.ENUM('Hombre', 'Mujer', 'Unisex'),
    defaultValue: 'Unisex',
  },
  imagen_principal: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'URL de imagen principal (Cloudinary o local)',
  },
  destacado: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  categoria_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'categorias', key: 'id' },
  },
}, {
  tableName: 'productos',
});

Producto.belongsTo(Categoria, { foreignKey: 'categoria_id', as: 'categoria' });
Categoria.hasMany(Producto, { foreignKey: 'categoria_id', as: 'productos' });

module.exports = Producto;
