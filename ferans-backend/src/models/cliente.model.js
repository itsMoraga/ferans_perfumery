const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

const Cliente = sequelize.define('Cliente', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  nombre: {
    type: DataTypes.STRING(120),
    allowNull: false,
  },
  telefono: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING(120),
    allowNull: true,
    unique: true,
  },
  direccion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  ciudad: {
    type: DataTypes.STRING(80),
    allowNull: true,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  // Autenticación
  password_hash: {
    type: DataTypes.TEXT,
    allowNull: true,    // null para clientes que sólo usan Google
  },
  email_verificado: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  google_id: {
    type: DataTypes.STRING(60),
    allowNull: true,
    unique: true,
  },
  foto_perfil: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  verificacion_token: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },
  reset_password_token: {
    type: DataTypes.STRING(200),
    allowNull: true,
  },
  reset_password_expires: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'clientes',
});

module.exports = Cliente;
