const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Cliente = require('./cliente.model');

const Pedido = sequelize.define('Pedido', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  numero: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    comment: 'Ej: FD-1021',
  },
  estado: {
    type: DataTypes.ENUM('Pendiente', 'Confirmado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado'),
    defaultValue: 'Pendiente',
  },
  metodo_pago: {
    type: DataTypes.ENUM('Transferencia', 'Contra entrega', 'WhatsApp', 'PayPal'),
    defaultValue: 'WhatsApp',
  },
  estado_pago: {
    type: DataTypes.ENUM('Pendiente', 'Verificado', 'Rechazado'),
    defaultValue: 'Pendiente',
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  costo_envio: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  direccion_entrega: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  notas: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  numero_guia: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  empresa_envio: {
    type: DataTypes.STRING(80),
    allowNull: true,
  },
  codigo_cupon: {
    type: DataTypes.STRING(30),
    allowNull: true,
  },
  descuento: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  cliente_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'clientes', key: 'id' },
  },
}, {
  tableName: 'pedidos',
});

Pedido.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });
Cliente.hasMany(Pedido, { foreignKey: 'cliente_id', as: 'pedidos' });

module.exports = Pedido;
