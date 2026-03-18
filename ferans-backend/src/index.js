const mongoose = require('mongoose');
const app = require('./app');
const config = require('./config/config');
const logger = require('./config/logger');
const sequelize = require('./config/sequelize');
const { iniciarJob: iniciarJobExpiracion } = require('./jobs/expiracion.job');

// Importar modelos Sequelize para que Sequelize los registre antes de sync
require('./models/categoria.model');
require('./models/producto.model');
require('./models/variante.model');
require('./models/cliente.model');
require('./models/pedido.model');
require('./models/detalle-pedido.model');
require('./models/movimiento-inventario.model');
require('./models/cupon.model');
require('./models/resena.model');

let server;

const startServer = async () => {
  try {
    // Conectar MySQL
    await sequelize.authenticate();
    logger.info('Connected to MySQL');

    // Conectar MongoDB
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info('Connected to MongoDB');

    server = app.listen(config.port, () => {
      logger.info(`Listening to port ${config.port}`);
    });

    // Iniciar job de expiración de reservas PayPal
    iniciarJobExpiracion();
  } catch (err) {
    logger.error(`Startup error: ${err.message}`);
    process.exit(1);
  }
};

startServer();

const exitHandler = () => {
  if (server) {
    server.close(() => {
      logger.info('Server closed');
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
};

const unexpectedErrorHandler = (error) => {
  logger.error(error);
  exitHandler();
};

process.on('uncaughtException', unexpectedErrorHandler);
process.on('unhandledRejection', unexpectedErrorHandler);

process.on('SIGTERM', () => {
  logger.info('SIGTERM received');
  if (server) {
    server.close();
  }
});
