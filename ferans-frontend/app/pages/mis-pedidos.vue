<template>
  <div class="min-h-screen bg-brand-dark py-12 px-4">
    <div class="max-w-3xl mx-auto">
      <!-- Encabezado -->
      <div class="text-center mb-10">
        <h1 class="text-3xl font-bold text-brand-gold mb-2">Mis Pedidos</h1>
        <p class="text-brand-muted text-sm">Ingresa tu número de teléfono para ver el historial de tus pedidos</p>
      </div>

      <!-- Formulario de búsqueda -->
      <div v-if="!clienteData" class="card-brand p-8 mb-8">
        <form @submit.prevent="buscarHistorial">
          <label class="block text-brand-light text-sm font-medium mb-2">
            Número de teléfono
          </label>
          <div class="flex gap-3">
            <input
              v-model="telefonoInput"
              type="tel"
              class="input-brand flex-1"
              placeholder="Ej: 9999-1234"
              required
              :disabled="cargando"
            />
            <button
              type="submit"
              class="button-primary px-6"
              :disabled="cargando || !telefonoInput.trim()"
            >
              <span v-if="cargando">Buscando...</span>
              <span v-else>Ver pedidos</span>
            </button>
          </div>
          <p v-if="errorMsg" class="mt-3 text-red-400 text-sm">{{ errorMsg }}</p>
        </form>
      </div>

      <!-- Resultado: historial del cliente -->
      <div v-else>
        <!-- Info del cliente + botón limpiar -->
        <div class="card-brand p-5 mb-6 flex items-center justify-between">
          <div>
            <p class="text-brand-light font-semibold text-lg">{{ clienteData.nombre }}</p>
            <p class="text-brand-muted text-sm">📞 {{ clienteData.telefono }}</p>
            <p v-if="clienteData.email" class="text-brand-muted text-sm">✉️ {{ clienteData.email }}</p>
          </div>
          <button @click="limpiar" class="button-soft text-sm">
            Cambiar número
          </button>
        </div>

        <!-- Sin pedidos -->
        <div v-if="pedidos.length === 0" class="card-brand p-10 text-center text-brand-muted">
          <p class="text-5xl mb-4">📦</p>
          <p class="text-lg font-medium">Aún no tienes pedidos</p>
          <p class="text-sm mt-1">Cuando realices un pedido, aparecerá aquí.</p>
          <NuxtLink to="/catalogo" class="button-primary mt-6 inline-block">
            Ir al catálogo
          </NuxtLink>
        </div>

        <!-- Lista de pedidos -->
        <div v-else class="space-y-5">
          <p class="text-brand-muted text-sm">
            {{ pedidos.length }} pedido{{ pedidos.length !== 1 ? 's' : '' }} encontrado{{ pedidos.length !== 1 ? 's' : '' }}
          </p>

          <div
            v-for="pedido in pedidos"
            :key="pedido.id"
            class="card-brand overflow-hidden"
          >
            <!-- Cabecera del pedido -->
            <div class="flex items-center justify-between p-5 border-b border-white/10">
              <div class="space-y-1">
                <div class="flex items-center gap-3">
                  <span class="text-brand-gold font-bold text-lg">{{ pedido.numero }}</span>
                  <span :class="badgeEstado(pedido.estado)" class="text-xs px-2 py-0.5 rounded-full font-medium">
                    {{ pedido.estado }}
                  </span>
                  <span :class="badgePago(pedido.estado_pago)" class="text-xs px-2 py-0.5 rounded-full font-medium">
                    {{ pedido.estado_pago }}
                  </span>
                </div>
                <p class="text-brand-muted text-xs">{{ formatFecha(pedido.createdAt) }}</p>
              </div>
              <div class="text-right">
                <p class="text-brand-light font-bold text-lg">L {{ formatMonto(pedido.total) }}</p>
                <NuxtLink
                  :to="`/seguimiento?numero=${pedido.numero}`"
                  class="text-brand-gold text-xs hover:underline"
                >
                  Ver seguimiento →
                </NuxtLink>
              </div>
            </div>

            <!-- Ítems del pedido -->
            <div class="divide-y divide-white/5">
              <div
                v-for="detalle in pedido.detalles"
                :key="detalle.id"
                class="flex items-center gap-4 p-4"
              >
                <!-- Imagen -->
                <div class="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-white/5">
                  <img
                    v-if="detalle.producto?.imagen_principal"
                    :src="detalle.producto.imagen_principal"
                    :alt="detalle.producto.nombre"
                    class="w-full h-full object-cover"
                  />
                  <div v-else class="w-full h-full flex items-center justify-center text-brand-muted text-xl">🧴</div>
                </div>

                <!-- Nombre y precio -->
                <div class="flex-1 min-w-0">
                  <p class="text-brand-light text-sm font-medium truncate">
                    {{ detalle.producto?.nombre ?? 'Producto' }}
                  </p>
                  <p class="text-brand-muted text-xs">Cant: {{ detalle.cantidad }}</p>
                </div>

                <!-- Subtotal ítem -->
                <p class="text-brand-light text-sm font-semibold flex-shrink-0">
                  L {{ formatMonto(detalle.subtotal) }}
                </p>
              </div>
            </div>

            <!-- Resumen de costos -->
            <div class="px-5 py-3 bg-white/5 text-xs text-brand-muted flex flex-wrap gap-x-6 gap-y-1">
              <span>Subtotal: L {{ formatMonto(pedido.subtotal) }}</span>
              <span v-if="Number(pedido.costo_envio) > 0">Envío: L {{ formatMonto(pedido.costo_envio) }}</span>
              <span v-if="Number(pedido.descuento) > 0" class="text-green-400">Descuento: -L {{ formatMonto(pedido.descuento) }}</span>
              <span class="text-brand-light font-semibold ml-auto">Total: L {{ formatMonto(pedido.total) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ApiPedidoHistorial } from '~/composables/useFeransApi'

useHead({ title: 'Mis Pedidos | Ferans Perfumería' })

const { getHistorialCliente } = useFeransApi()

const telefonoInput = ref('')
const cargando = ref(false)
const errorMsg = ref('')
const clienteData = ref<{ nombre: string; telefono: string; email: string; ciudad: string } | null>(null)
const pedidos = ref<ApiPedidoHistorial[]>([])

// Persistence: guardar teléfono en sessionStorage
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
    // Ordenar por fecha descendente (más reciente primero)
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
  return new Date(iso).toLocaleDateString('es-HN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatMonto(val: string | number) {
  return Number(val).toFixed(2)
}

function badgeEstado(estado: string) {
  const m: Record<string, string> = {
    pendiente: 'bg-yellow-500/20 text-yellow-300',
    confirmado: 'bg-blue-500/20 text-blue-300',
    preparando: 'bg-purple-500/20 text-purple-300',
    enviado: 'bg-brand-gold/20 text-brand-gold',
    entregado: 'bg-green-500/20 text-green-300',
    cancelado: 'bg-red-500/20 text-red-400',
  }
  return m[estado?.toLowerCase()] ?? 'bg-white/10 text-brand-muted'
}

function badgePago(estado: string) {
  const m: Record<string, string> = {
    pendiente: 'bg-yellow-500/20 text-yellow-300',
    pagado: 'bg-green-500/20 text-green-300',
    fallido: 'bg-red-500/20 text-red-400',
    reembolsado: 'bg-gray-500/20 text-gray-300',
  }
  return m[estado?.toLowerCase()] ?? 'bg-white/10 text-brand-muted'
}
</script>
