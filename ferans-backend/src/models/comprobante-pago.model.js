const mongoose = require('mongoose');
const { toJSON } = require('./plugins');

const comprobantePagoSchema = mongoose.Schema(
  {
    pedidoNumero: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    estado: {
      type: String,
      enum: ['Pendiente', 'Verificado', 'Rechazado'],
      default: 'Pendiente',
    },
    observacion: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

comprobantePagoSchema.plugin(toJSON);

const ComprobantePago = mongoose.model('ComprobantePago', comprobantePagoSchema);

module.exports = ComprobantePago;
