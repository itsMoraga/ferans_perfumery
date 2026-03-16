require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const sequelize = require('../config/sequelize');
const Categoria = require('../models/categoria.model');
const Producto = require('../models/producto.model');
const Variante = require('../models/variante.model');

const imageFallback = 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80';

const seed = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    const categorias = await Categoria.findAll();
    const bySlug = Object.fromEntries(categorias.map((cat) => [cat.slug, cat.id]));

    const data = [
      {
        categoria: 'perfumes',
        nombre: 'Versace Eros EDT',
        slug: 'versace-eros-edt-100ml',
        descripcion: 'Fragancia aromatica fougere con notas de menta, manzana verde, tonka y vainilla.',
        descripcion_corta: 'Fresco, dulce y potente para uso diario o salida nocturna.',
        precio: 1850,
        genero: 'Hombre',
        destacado: true,
        imagen_principal: imageFallback,
        variantes: [{ etiqueta: '100 ml', stock: 8, sku: 'FER-ERO-100' }],
      },
      {
        categoria: 'perfumes',
        nombre: 'Lattafa Yara',
        slug: 'lattafa-yara-100ml',
        descripcion: 'Perfume dulce con acordes frutales, vainilla suave y fondo ambarado.',
        descripcion_corta: 'Dulce cremoso con toque tropical y elegante.',
        precio: 1200,
        genero: 'Mujer',
        destacado: true,
        imagen_principal: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=80',
        variantes: [{ etiqueta: '100 ml', stock: 12, sku: 'FER-YAR-100' }],
      },
      {
        categoria: 'carteras',
        nombre: 'Cartera Luna Negra',
        slug: 'cartera-luna-negra',
        descripcion: 'Cartera sintetica con compartimentos internos y correa ajustable.',
        descripcion_corta: 'Cartera compacta para uso casual y oficina.',
        precio: 790,
        genero: 'Mujer',
        destacado: false,
        imagen_principal: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=80',
        variantes: [{ etiqueta: 'Unitalla', stock: 5, sku: 'FER-CAR-UNI' }],
      },
      {
        categoria: 'camisas',
        nombre: 'Camisa Polo Azul Clasica',
        slug: 'camisa-polo-azul-clasica',
        descripcion: 'Tela comoda y transpirable, corte regular.',
        descripcion_corta: 'Camisa ligera para uso diario.',
        precio: 550,
        genero: 'Hombre',
        destacado: false,
        imagen_principal: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1200&q=80',
        variantes: [
          { etiqueta: 'S', stock: 3, sku: 'FER-CAM-S' },
          { etiqueta: 'M', stock: 4, sku: 'FER-CAM-M' },
          { etiqueta: 'L', stock: 3, sku: 'FER-CAM-L' },
        ],
      },
      {
        categoria: 'calzado',
        nombre: 'Tenis Urbano Blanco',
        slug: 'tenis-urbano-blanco',
        descripcion: 'Suela ligera, acabado resistente y facil limpieza.',
        descripcion_corta: 'Calzado urbano comodo para diario.',
        precio: 980,
        genero: 'Unisex',
        destacado: true,
        imagen_principal: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
        variantes: [
          { etiqueta: '38', stock: 2, sku: 'FER-TEN-38' },
          { etiqueta: '40', stock: 2, sku: 'FER-TEN-40' },
          { etiqueta: '42', stock: 2, sku: 'FER-TEN-42' },
        ],
      },
    ];

    for (const item of data) {
      const productoPayload = {
        nombre: item.nombre,
        slug: item.slug,
        descripcion: item.descripcion,
        descripcion_corta: item.descripcion_corta,
        precio: item.precio,
        genero: item.genero,
        destacado: item.destacado,
        imagen_principal: item.imagen_principal,
        categoria_id: bySlug[item.categoria],
        activo: true,
      };

      const [producto] = await Producto.findOrCreate({
        where: { slug: item.slug },
        defaults: productoPayload,
      });

      if (!producto) {
        continue;
      }

      await producto.update(productoPayload);

      for (const variante of item.variantes) {
        await Variante.findOrCreate({
          where: { sku: variante.sku },
          defaults: {
            etiqueta: variante.etiqueta,
            precio_extra: 0,
            stock: variante.stock,
            sku: variante.sku,
            producto_id: producto.id,
            activo: true,
          },
        });
      }
    }

    console.log('✅ Productos y variantes sembrados correctamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seed-products:', error.message);
    process.exit(1);
  }
};

seed();
