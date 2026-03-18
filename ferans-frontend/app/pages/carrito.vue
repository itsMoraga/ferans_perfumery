<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const api = useFeransApi()

// Cupón
const codigoCupon = ref('')
const cupon = ref<{ codigo: string; tipo: 'porcentaje' | 'monto_fijo'; valor: number } | null>(null)
const cuponError = ref('')
const validandoCupon = ref(false)

const descuento = computed(() => {
  if (!cupon.value) return 0
  if (cupon.value.tipo === 'porcentaje') {
    return Math.round(cart.subtotal * cupon.value.valor / 100 * 100) / 100
  }
  return Math.min(cupon.value.valor, cart.subtotal)
})

const aplicarCupon = async () => {
  if (!codigoCupon.value.trim()) return
  validandoCupon.value = true
  cuponError.value = ''
  cupon.value = null
  try {
    cupon.value = await api.validarCupon(codigoCupon.value.trim())
  } catch (e: unknown) {
    cuponError.value = e instanceof Error ? e.message : 'Cupón inválido'
  } finally {
    validandoCupon.value = false
  }
}

const quitarCupon = () => {
  cupon.value = null
  codigoCupon.value = ''
  cuponError.value = ''
}

const shipping = computed(() => (cart.subtotal >= 1500 ? 0 : 90))
const total = computed(() => cart.subtotal + shipping.value - descuento.value)

const customer = reactive({
  nombre: '',
  telefono: '',
  email: '',
  direccion: '',
  ciudad: ''
})

const metodoPago = ref<'Transferencia' | 'Contra entrega' | 'WhatsApp' | 'PayPal'>('WhatsApp')
const notas = ref('')
const loadingOrder = ref(false)
const orderError = ref('')
const createdOrderNumber = ref('')
const paymentProofFile = ref<File | null>(null)
const uploadingProof = ref(false)
const paymentProofError = ref('')
const paymentProofUploaded = ref(false)

// PayPal
const paypalSuccess = ref(false)
const paypalError = ref('')

const onPaypalSuccess = (numeroPedido: string) => {
  paypalSuccess.value = true
  paypalError.value = ''
  cart.clearCart()
}

const onPaypalError = (message: string) => {
  paypalError.value = message
  paypalSuccess.value = false
}

const whatsappMessage = computed(() => {
  if (!cart.lines.length) {
    return ''
  }

  const lines = cart.lines
    .map((line, index) => `${index + 1}. ${line.name} x${line.quantity} - L ${line.price * line.quantity}`)
    .join('%0A')

  return `https://wa.me/50400000000?text=*Nuevo Pedido Ferans*%0A%0A${lines}%0A%0A*Total:* L ${total.value}`
})

const crearPedido = async () => {
  if (!cart.lines.length) {
    orderError.value = 'Tu carrito esta vacio'
    return
  }

  if (!customer.nombre.trim() || !customer.telefono.trim()) {
    orderError.value = 'Nombre y telefono son obligatorios'
    return
  }

  if (metodoPago.value === 'PayPal' && !customer.email.trim()) {
    orderError.value = 'El email es obligatorio para pagar con PayPal (necesitamos enviarte la confirmación)'
    return
  }

  loadingOrder.value = true
  orderError.value = ''

  try {
    const response = await api.createOrder({
      cliente: {
        nombre: customer.nombre,
        telefono: customer.telefono,
        email: customer.email || undefined,
        direccion: customer.direccion || undefined,
        ciudad: customer.ciudad || undefined
      },
      items: cart.lines.map((line) => ({
        producto_id: line.productId,
        cantidad: line.quantity
      })),
      metodo_pago: metodoPago.value,
      direccion_entrega: customer.direccion || undefined,
      notas: notas.value || undefined,
      codigo_cupon: cupon.value?.codigo || undefined
    })

    createdOrderNumber.value = response.numero
    paymentProofUploaded.value = false
    paymentProofError.value = ''
    // Para PayPal no vaciamos el carrito aún: los botones de pago
    // necesitan los datos del pedido visibles. Se vacía en onPaypalSuccess.
    if (metodoPago.value !== 'PayPal') {
      cart.clearCart()
    }
  } catch (error: unknown) {
    orderError.value = error instanceof Error ? error.message : 'No se pudo crear el pedido'
  } finally {
    loadingOrder.value = false
  }
}

const onProofSelected = (event: Event) => {
  const target = event.target as HTMLInputElement
  paymentProofFile.value = target.files?.[0] || null
}

const subirComprobante = async () => {
  if (!createdOrderNumber.value) {
    paymentProofError.value = 'Primero crea el pedido'
    return
  }

  if (!paymentProofFile.value) {
    paymentProofError.value = 'Selecciona un archivo JPG, PNG o PDF'
    return
  }

  uploadingProof.value = true
  paymentProofError.value = ''

  try {
    await api.uploadPaymentProof(createdOrderNumber.value, paymentProofFile.value)
    paymentProofUploaded.value = true
  } catch (error: unknown) {
    paymentProofError.value = error instanceof Error ? error.message : 'No se pudo subir el comprobante'
  } finally {
    uploadingProof.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <div class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Carrito de compras</h1>
      <p class="mt-1 text-sm text-stone-600">Revisa productos y genera pedido por WhatsApp en un clic.</p>
    </div>

    <div v-if="cart.lines.length" class="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div class="card-surface p-5">
        <ul class="space-y-4">
          <li v-for="line in cart.lines" :key="line.id" class="flex items-center gap-4 rounded-xl border border-stone-200 p-3">
            <img :src="line.image" :alt="line.name" class="h-16 w-16 rounded-lg object-cover" />
            <div class="flex-1">
              <h2 class="font-bold text-stone-900">{{ line.name }}</h2>
              <p class="text-sm text-stone-600">L {{ line.price.toLocaleString('es-HN') }}</p>
            </div>

            <input
              :value="line.quantity"
              min="1"
              type="number"
              class="w-16 rounded-lg border border-stone-300 px-2 py-1 text-sm"
              @input="cart.setQuantity(line.id, Number(($event.target as HTMLInputElement).value))"
            />

            <button type="button" class="text-sm font-semibold text-rose-700" @click="cart.removeItem(line.id)">
              Eliminar
            </button>
          </li>
        </ul>
      </div>

      <aside class="card-surface p-5 space-y-4">
        <h2 class="text-lg font-black text-stone-900">Resumen</h2>
        <div class="mt-3">
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">¿Tienes un cupón?</label>
          <div v-if="!cupon" class="mt-1 flex gap-2">
            <input
              v-model="codigoCupon"
              type="text"
              placeholder="CÓDIGO"
              class="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm uppercase tracking-wide"
              @keyup.enter="aplicarCupon"
            />
            <button type="button" class="button-soft" :disabled="validandoCupon" @click="aplicarCupon">
              {{ validandoCupon ? '...' : 'Aplicar' }}
            </button>
          </div>
          <div v-else class="mt-1 flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
            <span class="text-sm font-semibold text-emerald-700">
              {{ cupon.codigo }} —
              {{ cupon.tipo === 'porcentaje' ? `${cupon.valor}% de descuento` : `L ${cupon.valor} de descuento` }}
            </span>
            <button type="button" class="text-xs font-semibold text-rose-600" @click="quitarCupon">Quitar</button>
          </div>
          <p v-if="cuponError" class="mt-1 text-xs text-rose-600">{{ cuponError }}</p>
        </div>
        <dl class="mt-4 space-y-2 text-sm">
          <div class="flex justify-between">
            <dt>Subtotal</dt>
            <dd>L {{ cart.subtotal.toLocaleString('es-HN') }}</dd>
          </div>
          <div class="flex justify-between">
            <dt>Envio</dt>
            <dd>{{ shipping === 0 ? 'Gratis' : `L ${shipping}` }}</dd>
          </div>
          <div v-if="descuento > 0" class="flex justify-between text-emerald-700">
            <dt>Descuento ({{ cupon?.codigo }})</dt>
            <dd>- L {{ descuento.toLocaleString('es-HN') }}</dd>
          </div>
          <div class="flex justify-between border-t border-stone-200 pt-2 text-base font-black text-stone-900">
            <dt>Total</dt>
            <dd>L {{ total.toLocaleString('es-HN') }}</dd>
          </div>
        </dl>

        <a :href="whatsappMessage" target="_blank" rel="noopener noreferrer" class="button-brand mt-5 w-full text-center">
          Enviar pedido por WhatsApp
        </a>

        <div class="rounded-xl border border-stone-200 p-3">
          <h3 class="text-sm font-bold text-stone-900">Datos de cliente</h3>
          <div class="mt-3 space-y-2">
            <input v-model="customer.nombre" type="text" placeholder="Nombre completo" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <input v-model="customer.telefono" type="text" placeholder="Telefono" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <input v-model="customer.email" type="email" :placeholder="metodoPago === 'PayPal' ? 'Email (requerido para PayPal)' : 'Email (opcional)'" :class="['w-full rounded-lg border px-3 py-2 text-sm', metodoPago === 'PayPal' && !customer.email ? 'border-amber-400 bg-amber-50' : 'border-stone-300']" />
            <input v-model="customer.ciudad" type="text" placeholder="Ciudad (opcional)" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <textarea v-model="customer.direccion" rows="2" placeholder="Direccion de entrega" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <select v-model="metodoPago" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm">
              <option value="WhatsApp">WhatsApp</option>
              <option value="Transferencia">Transferencia</option>
              <option value="Contra entrega">Contra entrega</option>
              <option value="PayPal">PayPal</option>
            </select>
            <textarea v-model="notas" rows="2" placeholder="Notas para el pedido" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <button type="button" class="button-brand w-full" :disabled="loadingOrder" @click="crearPedido">
          {{ loadingOrder ? 'Creando pedido...' : 'Crear pedido en sistema' }}
        </button>

        <p v-if="orderError" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {{ orderError }}
        </p>

        <p v-if="createdOrderNumber" class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          Pedido creado: <strong>{{ createdOrderNumber }}</strong>
          <NuxtLink :to="`/seguimiento?numero=${createdOrderNumber}`" class="ml-1 font-semibold underline">Ver seguimiento</NuxtLink>
        </p>

        <div v-if="createdOrderNumber && metodoPago === 'Transferencia'" class="rounded-xl border border-stone-200 p-3">
          <h3 class="text-sm font-bold text-stone-900">Subir comprobante de transferencia</h3>
          <input type="file" accept=".jpg,.jpeg,.png,.pdf" class="mt-2 w-full text-sm" @change="onProofSelected" />
          <button type="button" class="button-brand mt-3 w-full" :disabled="uploadingProof" @click="subirComprobante">
            {{ uploadingProof ? 'Subiendo...' : 'Subir comprobante' }}
          </button>
          <p v-if="paymentProofUploaded" class="mt-2 text-sm font-semibold text-emerald-700">Comprobante subido correctamente.</p>
          <p v-if="paymentProofError" class="mt-2 text-sm text-rose-700">{{ paymentProofError }}</p>
        </div>

        <!-- Botones PayPal -->
        <div v-if="createdOrderNumber && metodoPago === 'PayPal' && !paypalSuccess" class="rounded-xl border border-stone-200 p-4">
          <h3 class="text-sm font-bold text-stone-900 mb-1">Paga con PayPal</h3>
          <p class="text-xs text-stone-500 mb-3">Puedes pagar con tarjeta de débito/crédito Visa, Mastercard o con tu cuenta PayPal. Sin necesidad de crear cuenta.</p>
          <PaypalButtons
            :numero-pedido="createdOrderNumber"
            @success="onPaypalSuccess"
            @error="onPaypalError"
          />
          <p v-if="paypalError" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ paypalError }}</p>
        </div>

        <div v-if="createdOrderNumber && metodoPago === 'PayPal' && paypalSuccess" class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          ✓ Pago procesado correctamente.
          <NuxtLink :to="`/seguimiento?numero=${createdOrderNumber}`" class="ml-1 font-semibold underline">Ver seguimiento</NuxtLink>
        </div>

        <button type="button" class="button-soft mt-2 w-full" @click="cart.clearCart">
          Vaciar carrito
        </button>
      </aside>
    </div>

    <div v-else class="card-surface p-8 text-center">
      <h2 class="text-xl font-black text-stone-900">Tu carrito esta vacio</h2>
      <NuxtLink to="/catalogo" class="button-brand mt-4">Ir al catalogo</NuxtLink>
    </div>
  </section>
</template>
