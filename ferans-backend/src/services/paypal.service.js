/**
 * PayPal REST API v2 service
 * Documentación: https://developer.paypal.com/docs/api/orders/v2/
 *
 * Flujo:
 *  1. crearOrden()  → backend crea la orden en PayPal, retorna orderId
 *  2. Frontend muestra los botones PayPal con ese orderId (JS SDK)
 *  3. El cliente aprueba el pago en el popup de PayPal
 *  4. capturarOrden() → backend captura y confirma el cobro
 */
const axios = require('axios');
const config = require('../config/config');

const { apiBase, clientId, clientSecret } = config.paypal;

/** Obtiene un token OAuth2 de PayPal (expira en 9h, no lo cacheamos por simplicidad) */
const getAccessToken = async () => {
  const { data } = await axios.post(
    `${apiBase}/v1/oauth2/token`,
    'grant_type=client_credentials',
    {
      auth: { username: clientId, password: clientSecret },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }
  );
  return data.access_token;
};

/**
 * Crea una Order en PayPal para el pedido indicado.
 * @param {object} pedido  Instancia Sequelize con sus detalles incluidos
 * @returns {{ orderId: string }}
 */
const crearOrden = async (pedido) => {
  const token = await getAccessToken();

  const items = (pedido.detalles || []).map((d) => ({
    name: d.producto ? d.producto.nombre : `Item ${d.producto_id}`,
    quantity: String(d.cantidad),
    unit_amount: {
      currency_code: 'USD',
      value: parseFloat(d.precio_unitario).toFixed(2),
    },
  }));

  const itemTotal = (pedido.detalles || []).reduce(
    (acc, d) => acc + parseFloat(d.precio_unitario) * d.cantidad,
    0
  );

  const body = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: pedido.numero,
        description: `Pedido Ferans ${pedido.numero}`,
        amount: {
          currency_code: 'USD',
          value: parseFloat(pedido.total).toFixed(2),
          breakdown: {
            item_total: { currency_code: 'USD', value: itemTotal.toFixed(2) },
            shipping: { currency_code: 'USD', value: parseFloat(pedido.costo_envio || 0).toFixed(2) },
          },
        },
        items: items.length ? items : undefined,
      },
    ],
    application_context: {
      brand_name: 'Ferans Perfumery',
      locale: 'es-HN',
      landing_page: 'NO_PREFERENCE',
      user_action: 'PAY_NOW',
      return_url: `${config.paypal.frontendUrl}/gracias?pedido=${pedido.numero}&pago=ok`,
      cancel_url: `${config.paypal.frontendUrl}/gracias?pedido=${pedido.numero}&pago=cancelado`,
    },
  };

  const { data } = await axios.post(`${apiBase}/v2/checkout/orders`, body, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return { orderId: data.id };
};

/**
 * Captura el pago de una Order aprobada por el comprador.
 * @param {string} orderId  ID de la Order PayPal
 * @returns {object}  Respuesta completa de PayPal con status y detalles del capture
 */
const capturarOrden = async (orderId) => {
  const token = await getAccessToken();

  const { data } = await axios.post(
    `${apiBase}/v2/checkout/orders/${orderId}/capture`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return data;
};

module.exports = { crearOrden, capturarOrden };
