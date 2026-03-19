const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Cliente = require('./cliente.model');

const Direccion = sequelize.define('Direccion', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  cliente_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'clientes', key: 'id' },
  },
  alias: {
    type: DataTypes.STRING(60),
    defaultValue: 'Casa',
  },
  direccion: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  ciudad: {
    type: DataTypes.STRING(80),
    allowNull: true,
  },
  referencia: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },
  es_predeterminada: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'direcciones',
});

Direccion.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });
Cliente.hasMany(Direccion, { foreignKey: 'cliente_id', as: 'direcciones' });

module.exports = Direccion;
