const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

const Cupon = sequelize.define('Cupon', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  codigo: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true,
    set(val) {
      this.setDataValue('codigo', String(val).toUpperCase().trim());
    },
  },
  tipo: {
    type: DataTypes.ENUM('porcentaje', 'monto_fijo'),
    allowNull: false,
  },
  valor: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Porcentaje (0-100) o monto fijo en lempiras',
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  fecha_expiracion: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Null = sin expiración',
  },
  limite_usos: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    comment: 'Null = usos ilimitados',
  },
  usos_actuales: {
    type: DataTypes.INTEGER.UNSIGNED,
    defaultValue: 0,
  },
}, {
  tableName: 'cupones',
});

module.exports = Cupon;
