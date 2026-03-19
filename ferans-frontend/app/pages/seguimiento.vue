<script setup lang="ts">
import type { ApiOrderTracking } from '~/composables/useFeransApi'
import { useFeransApi } from '~/composables/useFeransApi'

const api = useFeransApi()
const route = useRoute()
const numero = ref(typeof route.query.numero === 'string' ? route.query.numero : '')
const loading = ref(false)
const errorMessage = ref('')
const pedido = ref<ApiOrderTracking | null>(null)

const consultar = async () => {
  if (!numero.value.trim()) {
    errorMessage.value = 'Ingresa un número de pedido, por ejemplo FD-1001'
    return
  }
  loading.value = true
  errorMessage.value = ''
  pedido.value = null
  try {
    pedido.value = await api.trackOrder(numero.value.trim())
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo obtener el pedido'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (numero.value) consultar()
})

type EstadoPedido = 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado' | 'Cancelado'

const pasos: Array<{ estado: EstadoPedido; label: string; icono: string }> = [
  { estado: 'Pendiente',  label: 'Pedido recibido',  icono: '🛒' },
  { estado: 'Confirmado', label: 'Confirmado',        icono: '✅' },
  { estado: 'Preparando', label: 'En preparación',   icono: '📦' },
  { estado: 'Enviado',    label: 'Enviado',           icono: '🚚' },
  { estado: 'Entregado',  label: 'Entregado',         icono: '🎉' },
]

const orden: Record<EstadoPedido, number> = {
  Pendiente:  0,
  Confirmado: 1,
  Preparando: 2,
  Enviado:    3,
  Entregado:  4,
  Cancelado:  -1,
}

const estadoActualIdx = computed(() =>
  pedido.value ? (orden[pedido.value.estado as EstadoPedido] ?? 0) : -1
)

const estadoBadge: Record<string, string> = {
  pendiente:  'badge-warning',
  confirmado: 'badge-info',
  preparando: 'badge-secondary',
  enviado:    'badge-accent',
  entregado:  'badge-success',
  cancelado:  'badge-error',
}

function badgeClase(estado: string) {
  return 'badge ' + (estadoBadge[estado?.toLowerCase()] ?? 'badge-ghost')
}
</script>

<template>
  <div class="max-w-2xl mx-auto">
    <h1 class="text-3xl font-black mb-2">Seguimiento de pedido</h1>
    <p class="text-base-content/60 mb-8">Ingresa tu número de pedido para ver el estado en tiempo real.</p>

    <!-- Formulario búsqueda -->
    <div class="card bg-base-100 border border-base-300 shadow-sm mb-8">
      <div class="card-body p-5">
        <form class="flex flex-col sm:flex-row gap-3" @submit.prevent="consultar">
          <input v-model="numero" type="text" placeholder="Ej: FD-1001"
            class="input input-bordered flex-1" />
          <button type="submit" class="btn btn-primary" :disabled="loading">
            <span v-if="loading" class="loading loading-spinner loading-sm"></span>
            <span v-else>Consultar</span>
          </button>
        </form>
        <div v-if="errorMessage" class="alert alert-error text-sm mt-4 py-2">{{ errorMessage }}</div>
      </div>
    </div>

    <!-- Resultado -->
    <template v-if="pedido">
      <!-- Info general -->
      <div class="card bg-base-100 border border-base-300 shadow-sm mb-6">
        <div class="card-body p-5">
          <div class="flex flex-wrap items-center gap-3 justify-between">
            <div>
              <p class="text-xs text-base-content/50 font-medium">NÚMERO DE PEDIDO</p>
              <p class="text-2xl font-black">{{ pedido.numero_pedido }}</p>
            </div>
            <span :class="badgeClase(pedido.estado)" class="text-sm px-3 py-1">{{ pedido.estado }}</span>
          </div>
          <div class="divider my-2"></div>
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p class="text-base-content/50">Cliente</p>
              <p class="font-medium">{{ pedido.cliente?.nombre ?? 'N/A' }}</p>
            </div>
            <div>
              <p class="text-base-content/50">Método de pago</p>
              <p class="font-medium">{{ pedido.metodo_pago }}</p>
            </div>
            <div>
              <p class="text-base-content/50">Total</p>
              <p class="font-black text-primary">L {{ Number(pedido.total).toLocaleString('es-HN') }}</p>
            </div>
            <div>
              <p class="text-base-content/50">Fecha</p>
              <p class="font-medium">{{ new Date(pedido.createdAt).toLocaleDateString('es-HN') }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Timeline (solo si no es Cancelado) -->
      <div v-if="pedido.estado !== 'Cancelado'" class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5">
          <h2 class="font-black mb-5">Progreso del pedido</h2>
          <ul class="steps steps-vertical w-full">
            <li v-for="(paso, i) in pasos" :key="paso.estado"
              class="step text-left"
              :class="i <= estadoActualIdx ? 'step-primary' : ''">
              <div class="flex items-center gap-2">
                <span>{{ paso.icono }}</span>
                <span class="font-medium text-sm">{{ paso.label }}</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div v-else class="card bg-error/10 border border-error/30 shadow-sm">
        <div class="card-body p-5 text-center">
          <p class="text-2xl mb-2">❌</p>
          <p class="font-bold text-error">Pedido cancelado</p>
          <p class="text-sm text-base-content/60 mt-1">Si tienes dudas, contáctanos por WhatsApp.</p>
        </div>
      </div>
    </template>
  </div>
</template>
