/**
 * Servicio de notificaciones por email — Ferans Perfumery
 *
 * Usa el transporter de nodemailer ya configurado en email.service.js.
 * Los envíos son fire-and-forget: los errores se loguean pero NO
 * interrumpen el flujo principal del pedido.
 *
 * Notificaciones implementadas:
 *  - pedidoRecibido      → al cliente al crear cualquier pedido
 *  - pagoConfirmado      → al cliente cuando el pago PayPal es capturado
 *  - estadoActualizado   → al cliente cuando el admin cambia el estado
 */

const { transport } = require('./email.service');
const config = require('../config/config');
const logger = require('../config/logger');

// ─── Helpers de plantilla ────────────────────────────────────────────────────

const BRAND_COLOR = '#8B5E3C'; // marrón Ferans

const wrapLayout = (contenido) => `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Ferans Perfumery</title>
</head>
<body style="margin:0;padding:0;background:#f5f0eb;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">

        <!-- Cabecera -->
        <tr>
          <td style="background:${BRAND_COLOR};padding:28px 40px;text-align:center;">
            <h1 style="margin:0;color:#ffffff;font-size:26px;letter-spacing:2px;">FERANS PERFUMERY</h1>
            <p style="margin:4px 0 0;color:#f0dfc8;font-size:13px;letter-spacing:1px;">Fragancias de alta calidad</p>
          </td>
        </tr>

        <!-- Contenido -->
        <tr>
          <td style="padding:36px 40px;">
            ${contenido}
          </td>
        </tr>

        <!-- Pie -->
        <tr>
          <td style="background:#faf6f2;padding:20px 40px;text-align:center;border-top:1px solid #ede5db;">
            <p style="margin:0;font-size:12px;color:#a08060;">
              ¿Tienes preguntas? Escríbenos por WhatsApp o a
              <a href="mailto:${config.email.from}" style="color:${BRAND_COLOR};">${config.email.from}</a>
            </p>
            <p style="margin:6px 0 0;font-size:11px;color:#c0a880;">© ${new Date().getFullYear()} Ferans Perfumery · Honduras</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

const tablaItems = (detalles = []) => {
  if (!detalles.length) return '';
  const filas = detalles.map((d) => {
    const nombre = d.producto?.nombre || `Producto #${d.producto_id}`;
    const variante = d.variante?.etiqueta ? ` — ${d.variante.etiqueta}` : '';
    return `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0e8df;font-size:14px;color:#3a2a1a;">${nombre}${variante}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0e8df;font-size:14px;color:#3a2a1a;text-align:center;">${d.cantidad}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0e8df;font-size:14px;color:#3a2a1a;text-align:right;">L ${parseFloat(d.precio_unitario).toFixed(2)}</td>
      </tr>`;
  }).join('');

  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-collapse:collapse;">
    <thead>
      <tr style="background:#f5ede3;">
        <th style="padding:8px;text-align:left;font-size:12px;color:#8B5E3C;font-weight:600;text-transform:uppercase;">Producto</th>
        <th style="padding:8px;text-align:center;font-size:12px;color:#8B5E3C;font-weight:600;text-transform:uppercase;">Cant.</th>
        <th style="padding:8px;text-align:right;font-size:12px;color:#8B5E3C;font-weight:600;text-transform:uppercase;">Precio</th>
      </tr>
    </thead>
    <tbody>${filas}</tbody>
  </table>`;
};

const badge = (texto, color = BRAND_COLOR) =>
  `<span style="display:inline-block;background:${color};color:#fff;padding:4px 12px;border-radius:12px;font-size:12px;font-weight:600;">${texto}</span>`;

const ESTADOS_COLOR = {
  Pendiente:   '#e8a020',
  Confirmado:  '#2e7d32',
  Preparando:  '#1565c0',
  Enviado:     '#6a1b9a',
  Entregado:   '#2e7d32',
  Cancelado:   '#c62828',
};

// ─── Función genérica de envío ───────────────────────────────────────────────

const enviar = async (to, subject, html) => {
  try {
    await transport.sendMail({ from: config.email.from, to, subject, html });
    logger.info(`Email enviado a ${to}: "${subject}"`);
  } catch (err) {
    logger.warn(`No se pudo enviar email a ${to}: ${err.message}`);
  }
};

// ─── Notificaciones ──────────────────────────────────────────────────────────

/**
 * Email de confirmación de pedido recibido.
 * Se envía al crear cualquier pedido, sin importar el método de pago.
 *
 * @param {object} pedido  Instancia Sequelize con cliente y detalles incluidos
 */
const pedidoRecibido = async (pedido) => {
  const { cliente, detalles } = pedido;
  if (!cliente?.email) return;

  const instrucciones = {
    PayPal:          'Completa el pago con PayPal para confirmar tu pedido.',
    Transferencia:   'Realiza la transferencia y envía el comprobante a nuestro WhatsApp.',
    WhatsApp:        'Nos pondremos en contacto por WhatsApp para coordinar el pago.',
    'Contra entrega': 'El pago se realiza al momento de la entrega.',
  };
  const instruccion = instrucciones[pedido.metodo_pago] || '';

  const html = wrapLayout(`
    <h2 style="margin:0 0 4px;color:#3a2a1a;font-size:20px;">¡Hola, ${cliente.nombre}!</h2>
    <p style="margin:0 0 20px;color:#6b5040;font-size:15px;">Recibimos tu pedido. Aquí tienes el resumen:</p>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:12px 16px;background:#faf6f2;border-radius:6px;">
          <p style="margin:0;font-size:13px;color:#8B5E3C;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">N° de pedido</p>
          <p style="margin:4px 0 0;font-size:22px;font-weight:700;color:#3a2a1a;">${pedido.numero}</p>
        </td>
      </tr>
    </table>

    ${tablaItems(detalles)}

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
      <tr>
        <td style="font-size:14px;color:#6b5040;">Subtotal</td>
        <td style="font-size:14px;color:#3a2a1a;text-align:right;">L ${parseFloat(pedido.subtotal).toFixed(2)}</td>
      </tr>
      <tr>
        <td style="font-size:14px;color:#6b5040;">Envío</td>
        <td style="font-size:14px;color:#3a2a1a;text-align:right;">${parseFloat(pedido.costo_envio) === 0 ? 'Gratis' : `L ${parseFloat(pedido.costo_envio).toFixed(2)}`}</td>
      </tr>
      <tr>
        <td style="font-size:16px;font-weight:700;color:#3a2a1a;padding-top:8px;border-top:2px solid #ede5db;">Total</td>
        <td style="font-size:16px;font-weight:700;color:${BRAND_COLOR};text-align:right;padding-top:8px;border-top:2px solid #ede5db;">L ${parseFloat(pedido.total).toFixed(2)}</td>
      </tr>
    </table>

    ${pedido.metodo_pago ? `
    <div style="margin:20px 0;padding:14px 16px;background:#fdf8f3;border-left:4px solid ${BRAND_COLOR};border-radius:4px;">
      <p style="margin:0;font-size:13px;color:#8B5E3C;font-weight:600;">Método de pago: ${pedido.metodo_pago}</p>
      <p style="margin:6px 0 0;font-size:13px;color:#6b5040;">${instruccion}</p>
    </div>` : ''}

    ${pedido.direccion_entrega ? `
    <p style="font-size:13px;color:#6b5040;margin:16px 0 0;"><strong>Dirección de entrega:</strong> ${pedido.direccion_entrega}</p>` : ''}

    <p style="margin:24px 0 0;font-size:14px;color:#6b5040;">Gracias por tu compra. 🌸</p>
  `);

  await enviar(cliente.email, `Pedido recibido ${pedido.numero} — Ferans Perfumery`, html);
};

/**
 * Email de pago confirmado vía PayPal.
 *
 * @param {object} pedido  Instancia Sequelize con cliente incluido
 */
const pagoConfirmado = async (pedido) => {
  const { cliente } = pedido;
  if (!cliente?.email) return;

  const html = wrapLayout(`
    <h2 style="margin:0 0 4px;color:#3a2a1a;font-size:20px;">¡Pago confirmado! 🎉</h2>
    <p style="margin:0 0 20px;color:#6b5040;font-size:15px;">Tu pago fue procesado exitosamente.</p>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:16px;background:#faf6f2;border-radius:6px;text-align:center;">
          <p style="margin:0;font-size:13px;color:#8B5E3C;font-weight:600;text-transform:uppercase;">Pedido</p>
          <p style="margin:4px 0;font-size:24px;font-weight:700;color:#3a2a1a;">${pedido.numero}</p>
          ${badge('Pago Verificado', '#2e7d32')}
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 8px;font-size:14px;color:#6b5040;">
      Tu pedido ya está en estado <strong>Confirmado</strong> y comenzamos a prepararlo.
      Te avisaremos cuando sea despachado.
    </p>

    <p style="margin:0;font-size:14px;color:#6b5040;">Total cobrado: <strong style="color:${BRAND_COLOR};">L ${parseFloat(pedido.total).toFixed(2)}</strong></p>

    <p style="margin:24px 0 0;font-size:14px;color:#6b5040;">Gracias por confiar en Ferans Perfumery. 🌸</p>
  `);

  await enviar(cliente.email, `Pago confirmado — Pedido ${pedido.numero}`, html);
};

/**
 * Email de actualización de estado del pedido.
 *
 * @param {object} pedido      Instancia Sequelize con cliente incluido
 * @param {string} estadoAnterior
 */
const estadoActualizado = async (pedido, estadoAnterior) => {
  const { cliente } = pedido;
  if (!cliente?.email) return;

  const MENSAJES = {
    Confirmado:  'Tu pedido fue confirmado y pronto comenzaremos a prepararlo.',
    Preparando:  'Estamos preparando tu pedido con mucho cuidado. 📦',
    Enviado:     'Tu pedido ya fue despachado y está en camino. 🚚',
    Entregado:   '¡Tu pedido fue entregado! Esperamos que disfrutes tu compra. 🌸',
    Cancelado:   'Tu pedido fue cancelado. Si tienes dudas contáctanos.',
  };

  const mensaje = MENSAJES[pedido.estado] || `El estado de tu pedido cambió a "${pedido.estado}".`;
  const colorEstado = ESTADOS_COLOR[pedido.estado] || BRAND_COLOR;

  const html = wrapLayout(`
    <h2 style="margin:0 0 4px;color:#3a2a1a;font-size:20px;">Actualización de tu pedido</h2>
    <p style="margin:0 0 20px;color:#6b5040;font-size:15px;">Hola ${cliente.nombre}, hay novedades sobre tu pedido.</p>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:16px;background:#faf6f2;border-radius:6px;text-align:center;">
          <p style="margin:0;font-size:13px;color:#8B5E3C;font-weight:600;text-transform:uppercase;">Pedido</p>
          <p style="margin:4px 0 8px;font-size:24px;font-weight:700;color:#3a2a1a;">${pedido.numero}</p>
          ${badge(estadoAnterior, '#a08060')}
          <span style="margin:0 8px;color:#aaa;font-size:18px;">→</span>
          ${badge(pedido.estado, colorEstado)}
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 0;font-size:14px;color:#6b5040;">${mensaje}</p>
    <p style="margin:16px 0 0;font-size:14px;color:#6b5040;">Gracias por tu compra. 🌸</p>
  `);

  await enviar(cliente.email, `Tu pedido ${pedido.numero} — ${pedido.estado}`, html);
};

/**
 * Email especial cuando el pedido es despachado con número de guía.
 *
 * @param {object} pedido  Instancia Sequelize con cliente incluido (estado ya = 'Enviado')
 */
const pedidoEnviado = async (pedido) => {
  const { cliente } = pedido;
  if (!cliente?.email) return;

  const guiaInfo = pedido.empresa_envio
    ? `<strong>${pedido.empresa_envio}</strong> — Guía: <strong>${pedido.numero_guia}</strong>`
    : `Guía: <strong>${pedido.numero_guia}</strong>`;

  const html = wrapLayout(`
    <h2 style="margin:0 0 4px;color:#3a2a1a;font-size:20px;">¡Tu pedido está en camino! 🚚</h2>
    <p style="margin:0 0 20px;color:#6b5040;font-size:15px;">Hola ${cliente.nombre}, tu pedido fue despachado.</p>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:16px;background:#faf6f2;border-radius:6px;text-align:center;">
          <p style="margin:0;font-size:13px;color:#8B5E3C;font-weight:600;text-transform:uppercase;">Pedido</p>
          <p style="margin:4px 0 8px;font-size:24px;font-weight:700;color:#3a2a1a;">${pedido.numero}</p>
          ${badge('Enviado', '#6a1b9a')}
        </td>
      </tr>
    </table>

    <div style="margin:20px 0;padding:16px;background:#f3ebfa;border-left:4px solid #6a1b9a;border-radius:4px;">
      <p style="margin:0;font-size:13px;color:#6a1b9a;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Datos de envío</p>
      <p style="margin:8px 0 0;font-size:15px;color:#3a2a1a;">${guiaInfo}</p>
      <p style="margin:8px 0 0;font-size:13px;color:#6b5040;">
        Usa este número de guía para rastrear tu paquete directamente con la empresa de transporte.
      </p>
    </div>

    <p style="margin:0;font-size:14px;color:#6b5040;">
      Una vez recibas tu pedido, te llegará otra notificación. 🌸
    </p>
    <p style="margin:16px 0 0;font-size:14px;color:#6b5040;">Gracias por tu compra en Ferans Perfumery.</p>
  `);

  await enviar(cliente.email, `Tu pedido ${pedido.numero} fue despachado — Ferans Perfumery`, html);
};

module.exports = { pedidoRecibido, pagoConfirmado, estadoActualizado, pedidoEnviado };
