<script setup lang="ts">
import type { ApiPedidoHistorial } from '~/composables/useFeransApi'

useHead({ title: 'Mis Pedidos | Ferans Perfumería' })

const { getHistorialCliente } = useFeransApi()

const telefonoInput = ref('')
const cargando = ref(false)
const errorMsg = ref('')
const clienteData = ref<{ nombre: string; telefono: string; email: string; ciudad: string } | null>(null)
const pedidos = ref<ApiPedidoHistorial[]>([])
const pedidoAbierto = ref<number | null>(null)

onMounted(() => {
  const saved = sessionStorage.getItem('ferans_telefono')
  if (saved) {
    telefonoInput.value = saved
    buscarHistorial()
  }
})

async function buscarHistorial() {
  const tel = telefonoInput.value.trim()
  if (!tel) return
  cargando.value = true
  errorMsg.value = ''
  try {
    const res = await getHistorialCliente(tel)
    clienteData.value = res.cliente
    pedidos.value = (res.pedidos ?? []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    sessionStorage.setItem('ferans_telefono', tel)
  } catch (err: any) {
    const status = err?.response?.status ?? err?.statusCode
    if (status === 404) {
      errorMsg.value = 'No encontramos ninguna cuenta con ese número de teléfono.'
    } else {
      errorMsg.value = 'Ocurrió un error al buscar tus pedidos. Intenta de nuevo.'
    }
  } finally {
    cargando.value = false
  }
}

function limpiar() {
  clienteData.value = null
  pedidos.value = []
  telefonoInput.value = ''
  sessionStorage.removeItem('ferans_telefono')
}

function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-HN', { year: 'numeric', month: 'long', day: 'numeric' })
}

function formatMonto(val: string | number) {
  return Number(val).toLocaleString('es-HN', { minimumFractionDigits: 2 })
}

const estadoBadge: Record<string, string> = {
  pendiente:  'badge-warning',
  confirmado: 'badge-info',
  preparando: 'badge-secondary',
  enviado:    'badge-accent',
  entregado:  'badge-success',
  cancelado:  'badge-error',
}

function badgeEstado(estado: string) {
  return 'badge ' + (estadoBadge[estado?.toLowerCase()] ?? 'badge-ghost')
}

const pagoBadge: Record<string, string> = {
  pendiente:    'badge-warning',
  pagado:       'badge-success',
  fallido:      'badge-error',
  reembolsado:  'badge-ghost',
}

function badgePago(estado: string) {
  return 'badge badge-sm ' + (pagoBadge[estado?.toLowerCase()] ?? 'badge-ghost')
}
</script>

<template>
  <div class="max-w-3xl mx-auto">
    <h1 class="text-3xl font-black mb-2">Mis pedidos</h1>
    <p class="text-base-content/60 mb-8">Ingresa tu número de teléfono para ver el historial de tus pedidos.</p>

    <!-- Formulario búsqueda -->
    <div v-if="!clienteData" class="card bg-base-100 border border-base-300 shadow-sm">
      <div class="card-body p-6">
        <form class="flex flex-col sm:flex-row gap-3" @submit.prevent="buscarHistorial">
          <div class="form-control flex-1">
            <input v-model="telefonoInput" type="tel" placeholder="Ej: 9999-1234"
              class="input input-bordered" required :disabled="cargando" />
          </div>
          <button type="submit" class="btn btn-primary" :disabled="cargando || !telefonoInput.trim()">
            <span v-if="cargando" class="loading loading-spinner loading-sm"></span>
            <span v-else>Ver pedidos</span>
          </button>
        </form>
        <div v-if="errorMsg" class="alert alert-error text-sm mt-4 py-2">{{ errorMsg }}</div>
      </div>
    </div>

    <!-- Resultado -->
    <template v-else>
      <!-- Info cliente -->
      <div class="card bg-base-100 border border-base-300 shadow-sm mb-6">
        <div class="card-body p-4 flex flex-row items-center justify-between">
          <div>
            <p class="font-bold text-lg">{{ clienteData.nombre }}</p>
            <p class="text-sm text-base-content/60">📞 {{ clienteData.telefono }}</p>
            <p v-if="clienteData.email" class="text-sm text-base-content/60">✉️ {{ clienteData.email }}</p>
          </div>
          <button class="btn btn-ghost btn-sm" @click="limpiar">Cambiar número</button>
        </div>
      </div>

      <!-- Sin pedidos -->
      <div v-if="pedidos.length === 0" class="text-center py-12">
        <p class="text-4xl mb-3">📦</p>
        <p class="font-bold mb-1">Aún no tienes pedidos</p>
        <p class="text-sm text-base-content/60 mb-6">Cuando realices un pedido, aparecerá aquí.</p>
        <NuxtLink to="/catalogo" class="btn btn-primary">Ir al catálogo</NuxtLink>
      </div>

      <!-- Lista pedidos -->
      <div v-else class="space-y-4">
        <div v-for="pedido in pedidos" :key="pedido.id"
          class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
          <!-- Header pedido -->
          <button class="w-full text-left p-4 flex items-center gap-3"
            @click="pedidoAbierto = pedidoAbierto === pedido.id ? null : pedido.id">
            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold">{{ pedido.numero_pedido }}</span>
                <span :class="badgeEstado(pedido.estado)" class="text-xs">{{ pedido.estado }}</span>
                <span :class="badgePago(pedido.estado_pago)" class="text-xs">{{ pedido.estado_pago }}</span>
              </div>
              <p class="text-sm text-base-content/60 mt-0.5">{{ formatFecha(pedido.createdAt) }} · {{ pedido.metodo_pago }}</p>
            </div>
            <div class="text-right shrink-0">
              <p class="font-black">L {{ formatMonto(pedido.total) }}</p>
              <p class="text-xs text-base-content/50">{{ pedidoAbierto === pedido.id ? '▲' : '▼' }}</p>
            </div>
          </button>

          <!-- Detalle desplegable -->
          <div v-if="pedidoAbierto === pedido.id" class="border-t border-base-300">
            <div v-if="pedido.detalles?.length" class="divide-y divide-base-200">
              <div v-for="d in pedido.detalles" :key="d.id" class="flex items-center gap-4 p-4">
                <img v-if="d.producto?.imagen_principal"
                  :src="d.producto.imagen_principal" :alt="d.producto.nombre"
                  class="w-12 h-12 object-cover rounded-lg border border-base-300 shrink-0" />
                <div v-else class="w-12 h-12 rounded-lg bg-base-200 flex items-center justify-center shrink-0">🧴</div>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium truncate">{{ d.producto?.nombre ?? 'Producto' }}</p>
                  <p class="text-xs text-base-content/60">× {{ d.cantidad }}</p>
                </div>
                <span class="text-sm font-bold shrink-0">L {{ formatMonto(d.subtotal) }}</span>
              </div>
            </div>
            <div class="bg-base-200 px-4 py-2 text-xs text-base-content/60 flex flex-wrap gap-4">
              <span>Subtotal: L {{ formatMonto(pedido.subtotal) }}</span>
              <span v-if="Number(pedido.costo_envio) > 0">Envío: L {{ formatMonto(pedido.costo_envio) }}</span>
              <span v-if="Number(pedido.descuento) > 0" class="text-success">Descuento: −L {{ formatMonto(pedido.descuento) }}</span>
              <span class="font-bold text-base-content ml-auto">Total: L {{ formatMonto(pedido.total) }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
