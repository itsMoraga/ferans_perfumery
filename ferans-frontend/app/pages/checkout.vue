<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

definePageMeta({ middleware: [] })

const cart = useCartStore()
const api = useFeransApi()
const router = useRouter()
const config = useRuntimeConfig()
const { cliente, isAuthenticated, inicializar, token } = useClienteAuth()

// Direcciones guardadas (si está autenticado)
const direccionesGuardadas = ref<any[]>([])

// Recuperar cupón desde sessionStorage
const cuponGuardado = ref<{ codigo: string; tipo: 'porcentaje' | 'monto_fijo'; valor: number } | null>(null)
onMounted(async () => {
  const raw = sessionStorage.getItem('ferans_cupon')
  if (raw) {
    try { cuponGuardado.value = JSON.parse(raw) } catch {}
  }
  if (cart.items.length === 0) router.replace('/carrito')

  // Autofill desde sesion de cliente
  await inicializar()
  if (isAuthenticated.value && cliente.value) {
    customer.nombre = cliente.value.nombre || ''
    customer.telefono = cliente.value.telefono || ''
    customer.email = cliente.value.email || ''
    customer.ciudad = (cliente.value as any).ciudad || ''
    customer.direccion = (cliente.value as any).direccion || ''

    // Cargar direcciones guardadas
    try {
      const dirs = await $fetch<any[]>(`${config.public.apiBase}/direcciones/me`, {
        headers: { Authorization: `Bearer ${token.value}` },
      })
      direccionesGuardadas.value = dirs || []
      // Pre-seleccionar predeterminada
      const pred = dirs?.find(d => d.es_predeterminada)
      if (pred) {
        customer.direccion = pred.direccion
        customer.ciudad = pred.ciudad || customer.ciudad
      }
    } catch { /* sin connexion — no bloquear */ }
  }
})

const seleccionarDireccionGuardada = (e: Event) => {
  const id = Number((e.target as HTMLSelectElement).value)
  if (!id) return
  const dir = direccionesGuardadas.value.find(d => d.id === id)
  if (dir) {
    customer.direccion = dir.direccion
    customer.ciudad = dir.ciudad || customer.ciudad
  }
}

const descuento = computed(() => {
  if (!cuponGuardado.value) return 0
  if (cuponGuardado.value.tipo === 'porcentaje') {
    return Math.round(cart.subtotal * cuponGuardado.value.valor / 100 * 100) / 100
  }
  return Math.min(cuponGuardado.value.valor, cart.subtotal)
})
const shipping = computed(() => (cart.subtotal >= 1500 ? 0 : 90))
const total = computed(() => cart.subtotal + shipping.value - descuento.value)

const customer = reactive({ nombre: '', telefono: '', email: '', direccion: '', ciudad: '' })
const metodoPago = ref<'Transferencia' | 'WhatsApp' | 'PayPal'>('WhatsApp')
const notas = ref('')
const loadingOrder = ref(false)
const orderError = ref('')
const paymentProofFile = ref<File | null>(null)
const uploadingProof = ref(false)
const paymentProofError = ref('')

// PayPal: se crea el pedido primero, luego se muestran los botones
const paypalNumeroPedido = ref<string | null>(null)
const creandoPedidoPaypal = ref(false)

// Validación teléfono laxa: acepta 8+ dígitos hondureños con o sin prefijo +504
const telefonoValido = computed(() => {
  const tel = customer.telefono.trim().replace(/[\s\-\(\)]/g, '')
  const digits = tel.startsWith('+504') ? tel.slice(4) : tel.startsWith('504') ? tel.slice(3) : tel
  return /^\d{8,}$/.test(digits)
})

const telefonoError = computed(() =>
  customer.telefono.length > 0 && !telefonoValido.value
    ? 'Ingresa un número hondureño válido, ej: +504 9999-9999'
    : ''
)

const formValido = computed(() =>
  customer.nombre.trim().length >= 2 && telefonoValido.value
)

const onProofChange = (e: Event) => {
  const f = (e.target as HTMLInputElement).files?.[0]
  paymentProofFile.value = f ?? null
}

// Construir el payload en la estructura que espera el controller
const buildOrderPayload = (metodo?: string) => ({
  cliente: {
    nombre: customer.nombre.trim(),
    telefono: customer.telefono.trim(),
    email: customer.email.trim() || undefined,
    ciudad: customer.ciudad.trim() || undefined,
  },
  items: cart.items.map(i => ({ producto_id: Number(i.productId), cantidad: i.quantity })),
  metodo_pago: metodo || metodoPago.value,
  direccion_entrega: customer.direccion.trim() || undefined,
  notas: notas.value.trim() || undefined,
  codigo_cupon: cuponGuardado.value?.codigo || undefined,
})

const crearPedido = async () => {
  if (!formValido.value) {
    orderError.value = 'Completa los datos requeridos correctamente.'
    return
  }
  loadingOrder.value = true
  orderError.value = ''
  try {
    if (metodoPago.value === 'WhatsApp') {
      const resumen = cart.items.map(i => i.quantity + 'x ' + i.name + ' (L ' + i.price + ')').join('%0A')
      const msg = '🛒 *Pedido Ferans Perfumery*%0A%0A' + resumen +
        '%0A%0A*Total: L ' + total.value.toLocaleString('es-HN') + '*' +
        '%0A*Nombre:* ' + customer.nombre +
        '%0A*Teléfono:* ' + customer.telefono +
        (customer.ciudad ? '%0A*Ciudad:* ' + customer.ciudad : '')
      window.open('https://wa.me/50499661903?text=' + msg, '_blank')
    }

    const order = await api.createOrder(buildOrderPayload() as any)

    if (metodoPago.value === 'Transferencia' && paymentProofFile.value) {
      uploadingProof.value = true
      try {
        await api.uploadPaymentProof(order.numero, paymentProofFile.value)
      } catch {
        paymentProofError.value = 'Pedido creado, pero no se pudo subir el comprobante. Envíalo por WhatsApp.'
      } finally {
        uploadingProof.value = false
      }
    }

    cart.clearCart()
    sessionStorage.removeItem('ferans_cupon')
    router.push('/gracias?pedido=' + order.numero)
  } catch (e: unknown) {
    const err = e as any
    orderError.value = err?.data?.message || err?.message || 'Error al crear el pedido. Intenta de nuevo.'
  } finally {
    loadingOrder.value = false
  }
}

// PayPal: paso 1 — crear pedido Ferans, luego mostrar botones PayPal
const iniciarPagoPaypal = async () => {
  if (!formValido.value) {
    orderError.value = 'Completa los datos requeridos correctamente.'
    return
  }
  creandoPedidoPaypal.value = true
  orderError.value = ''
  try {
    const order = await api.createOrder(buildOrderPayload('PayPal') as any)
    paypalNumeroPedido.value = order.numero
  } catch (e: unknown) {
    const err = e as any
    orderError.value = err?.data?.message || err?.message || 'Error al preparar el pedido.'
  } finally {
    creandoPedidoPaypal.value = false
  }
}

// PayPal: paso 2 — pago completado por el SDK de PayPal
const onPaypalSuccess = (numeroPedido: string) => {
  cart.clearCart()
  sessionStorage.removeItem('ferans_cupon')
  router.push('/gracias?pedido=' + numeroPedido)
}

const onPaypalError = (message: string) => {
  orderError.value = message
}

// (ya no se usa - flujo migrado a iniciarPagoPaypal + PaypalButtons)
const onPaypalApproved = (_orderId: string) => { /* stub */ }
</script>

<template>
  <div class="max-w-5xl mx-auto">
    <!-- Breadcrumb -->
    <div class="text-sm breadcrumbs mb-6 text-base-content/50">
      <ul>
        <li><NuxtLink to="/">Inicio</NuxtLink></li>
        <li><NuxtLink to="/carrito">Carrito</NuxtLink></li>
        <li>Checkout</li>
      </ul>
    </div>

    <h1 class="text-3xl font-black mb-8">Finalizar pedido</h1>

    <div class="grid gap-8 lg:grid-cols-[1fr_380px]">
      <!-- Formulario -->
      <div class="space-y-6">
        <!-- Datos del cliente -->
        <div class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-6">
            <h2 class="font-black text-lg mb-4">Tus datos</h2>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="form-control sm:col-span-2">
                <label class="label"><span class="label-text font-medium">Nombre completo *</span></label>
                <input v-model="customer.nombre" type="text" placeholder="Ana García"
                  class="input input-bordered" required />
              </div>
              <div class="form-control">
                <label class="label"><span class="label-text font-medium">Teléfono / WhatsApp *</span></label>
                <input v-model="customer.telefono" type="tel" placeholder="+504 9999-9999"
                  :class="['input input-bordered', telefonoError ? 'input-error' : '']" />
                <p v-if="telefonoError" class="text-xs text-error mt-1 ml-1">{{ telefonoError }}</p>
              </div>
              <div class="form-control">
                <label class="label"><span class="label-text font-medium">Email <span class="text-base-content/40">(opcional)</span></span></label>
                <input v-model="customer.email" type="email" placeholder="ana@correo.com"
                  class="input input-bordered" />
              </div>
              <div class="form-control">
                <label class="label"><span class="label-text font-medium">Ciudad</span></label>
                <input v-model="customer.ciudad" type="text" placeholder="Tegucigalpa"
                  class="input input-bordered" />
              </div>
              <div class="form-control">
                <label class="label"><span class="label-text font-medium">Dirección de entrega</span></label>
                <!-- Selector de dirección guardada (solo si hay) -->
                <select v-if="direccionesGuardadas.length"
                  class="select select-bordered select-sm mb-2"
                  @change="seleccionarDireccionGuardada($event)">
                  <option value="">— Elegir dirección guardada —</option>
                  <option v-for="d in direccionesGuardadas" :key="d.id" :value="d.id">
                    {{ d.alias }}: {{ d.direccion }}{{ d.ciudad ? `, ${d.ciudad}` : '' }}
                  </option>
                </select>
                <input v-model="customer.direccion" type="text" placeholder="Colonia, calle..."
                  class="input input-bordered" />
              </div>
              <div class="form-control sm:col-span-2">
                <label class="label"><span class="label-text font-medium">Notas del pedido <span class="text-base-content/40">(opcional)</span></span></label>
                <textarea v-model="notas" rows="2" placeholder="Instrucciones especiales..."
                  class="textarea textarea-bordered" />
              </div>
            </div>
          </div>
        </div>

        <!-- Método de pago -->
        <div class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-6">
            <h2 class="font-black text-lg mb-4">Método de pago</h2>
            <div class="grid gap-3 sm:grid-cols-2">
              <label v-for="m in ['WhatsApp', 'Transferencia', 'PayPal']" :key="m"
                class="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition"
                :class="metodoPago === m ? 'border-primary bg-primary/5' : 'border-base-300 hover:border-primary/40'">
                <input v-model="metodoPago" type="radio" :value="m" class="radio radio-primary radio-sm" />
                <span class="font-medium text-sm">{{ m }}</span>
              </label>
            </div>

            <!-- Comprobante Transferencia -->
            <div v-if="metodoPago === 'Transferencia'" class="mt-4 p-4 bg-info/10 rounded-xl">
              <p class="text-sm font-bold text-info mb-2">Datos bancarios</p>
              <p class="text-sm text-base-content/70 mb-3">
                Banco Atlántida — Cuenta: 1234-5678-90 — A nombre de Ferans Perfumery
              </p>
              <div class="form-control">
                <label class="label"><span class="label-text text-sm">Comprobante de pago</span></label>
                <input type="file" accept="image/*,.pdf" class="file-input file-input-bordered file-input-sm"
                  @change="onProofChange" />
              </div>
              <p v-if="paymentProofError" class="text-xs text-error mt-2">{{ paymentProofError }}</p>
            </div>

            <!-- Info WhatsApp -->
            <div v-if="metodoPago === 'WhatsApp'" class="mt-4 p-4 bg-success/10 rounded-xl text-sm text-base-content/70">
              Te redirigiremos a WhatsApp para confirmar tu pedido directamente con nosotros.
            </div>
          </div>
        </div>

        <!-- PayPal -->
        <div v-if="metodoPago === 'PayPal'" class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-6">
            <h2 class="font-black text-lg mb-4">Pagar con PayPal</h2>

            <!-- Paso 1: aún no se ha creado el pedido -->
            <div v-if="!paypalNumeroPedido">
              <p class="text-sm text-base-content/60 mb-3">
                Completa tus datos arriba y presiona el botón para preparar el pedido y pagar en PayPal.
              </p>
              <button type="button" class="btn btn-primary w-full"
                :disabled="creandoPedidoPaypal || !formValido"
                @click="iniciarPagoPaypal">
                <span v-if="creandoPedidoPaypal" class="loading loading-spinner loading-sm"></span>
                <span v-else>Continuar a PayPal →</span>
              </button>
            </div>

            <!-- Paso 2: pedido creado, mostrar botones PayPal -->
            <div v-else>
              <p class="text-xs text-base-content/50 mb-2">Pedido {{ paypalNumeroPedido }} listo. Completa el pago:</p>
              <PaypalButtons :numeroPedido="paypalNumeroPedido" @success="onPaypalSuccess" @error="onPaypalError" />
            </div>
          </div>
        </div>

        <div v-if="orderError" class="alert alert-error">{{ orderError }}</div>

        <button v-if="metodoPago !== 'PayPal'"
          class="btn btn-primary btn-lg w-full"
          :disabled="loadingOrder || !formValido"
          @click="crearPedido">
          <span v-if="loadingOrder" class="loading loading-spinner loading-sm"></span>
          <span v-else>Confirmar pedido →</span>
        </button>
      </div>

      <!-- Resumen del pedido -->
      <div>
        <div class="card bg-base-100 border border-base-300 shadow-sm sticky top-24">
          <div class="card-body p-5">
            <h2 class="font-black mb-4">Resumen</h2>
            <div class="space-y-3 max-h-64 overflow-y-auto pr-1">
              <div v-for="item in cart.items" :key="item.id" class="flex items-center gap-3">
                <img :src="item.image" :alt="item.name"
                  class="w-12 h-12 object-cover rounded-lg border border-base-300 shrink-0" />
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium truncate">{{ item.name }}</p>
                  <p class="text-xs text-base-content/60">× {{ item.quantity }}</p>
                </div>
                <span class="text-sm font-bold shrink-0">
                  L {{ (item.price * item.quantity).toLocaleString('es-HN') }}
                </span>
              </div>
            </div>
            <div class="divider my-2"></div>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-base-content/70">Subtotal</span>
                <span>L {{ cart.subtotal.toLocaleString('es-HN') }}</span>
              </div>
              <div v-if="descuento > 0" class="flex justify-between text-success">
                <span>Descuento {{ cuponGuardado?.codigo ? '(' + cuponGuardado.codigo + ')' : '' }}</span>
                <span>− L {{ descuento.toLocaleString('es-HN') }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70">Envío</span>
                <span v-if="shipping === 0" class="text-success">Gratis</span>
                <span v-else>L {{ shipping.toLocaleString('es-HN') }}</span>
              </div>
              <div class="divider my-1"></div>
              <div class="flex justify-between text-base font-black">
                <span>Total</span>
                <span>L {{ total.toLocaleString('es-HN') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
