/**
 * Script para sincronizar los modelos Sequelize con la base de datos MySQL.
 * Ejecutar con: node src/scripts/sync-db.js
 *
 * En desarrollo usa { alter: true } para ajustar columnas sin borrar datos.
 * En producción usar migraciones en lugar de este script.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const sequelize = require('../config/sequelize');

// Importar modelos en orden de dependencias
require('../models/categoria.model');
require('../models/producto.model');
require('../models/variante.model');
require('../models/cliente.model');
require('../models/pedido.model');
require('../models/detalle-pedido.model');
require('../models/movimiento-inventario.model');
require('../models/cupon.model');
require('../models/resena.model');
require('../models/direccion.model');

const sync = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión MySQL exitosa');

    await sequelize.sync({ alter: true });
    console.log('✅ Tablas sincronizadas correctamente');

    // Seed de categorías base para Ferans
    const Categoria = require('../models/categoria.model');
    const categorias = [
      { nombre: 'Perfumes', slug: 'perfumes', descripcion: 'Fragancias para hombre, mujer y unisex' },
      { nombre: 'Carteras', slug: 'carteras', descripcion: 'Carteras y bolsos de dama' },
      { nombre: 'Camisas', slug: 'camisas', descripcion: 'Camisas y tops de temporada' },
      { nombre: 'Calzado', slug: 'calzado', descripcion: 'Tenis, sandalias y calzado casual' },
      { nombre: 'Accesorios', slug: 'accesorios', descripcion: 'Relojes, bisutería y más' },
    ];

    for (const cat of categorias) {
      await Categoria.findOrCreate({ where: { slug: cat.slug }, defaults: cat });
    }
    console.log('✅ Categorías base insertadas');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error al sincronizar:', err.message);
    process.exit(1);
  }
};

sync();
