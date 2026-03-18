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
    errorMessage.value = 'Ingresa un numero de pedido, por ejemplo FD-1001'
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

if (numero.value) consultar()

// ── Timeline ─────────────────────────────────────────────────────────────────
type EstadoPedido = 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado' | 'Cancelado'

const pasos: Array<{ estado: EstadoPedido; label: string; icono: string; descripcion: string }> = [
  { estado: 'Pendiente',   label: 'Pedido recibido',   icono: '🛒', descripcion: 'Tu pedido fue registrado y está esperando confirmación.' },
  { estado: 'Confirmado',  label: 'Confirmado',         icono: '✅', descripcion: 'Hemos confirmado tu pedido y el pago.' },
  { estado: 'Preparando',  label: 'En preparación',    icono: '📦', descripcion: 'Estamos empacando y preparando tu pedido.' },
  { estado: 'Enviado',     label: 'Enviado',            icono: '🚚', descripcion: 'Tu pedido está en camino.' },
  { estado: 'Entregado',   label: 'Entregado',          icono: '🎉', descripcion: '¡Tu pedido fue entregado con éxito!' },
]

const orden: Record<EstadoPedido, number> = {
  Pendiente:  0,
  Confirmado: 1,
  Preparando: 2,
  Enviado:    3,
  Entregado:  4,
  Cancelado:  -1,
}

const pasoActual = computed(() =>
  pedido.value ? orden[pedido.value.estado as EstadoPedido] ?? -1 : -1
)

const estadoBadgeClass = computed(() => {
  const map: Record<string, string> = {
    Pendiente:  'bg-amber-100 text-amber-700',
    Confirmado: 'bg-sky-100 text-sky-700',
    Preparando: 'bg-indigo-100 text-indigo-700',
    Enviado:    'bg-violet-100 text-violet-700',
    Entregado:  'bg-emerald-100 text-emerald-700',
    Cancelado:  'bg-rose-100 text-rose-700',
  }
  return pedido.value ? (map[pedido.value.estado] ?? 'bg-stone-100 text-stone-700') : ''
})

const pagoClass = computed(() => {
  const map: Record<string, string> = {
    Verificado: 'bg-emerald-100 text-emerald-700',
    Rechazado:  'bg-rose-100 text-rose-700',
    Pendiente:  'bg-amber-100 text-amber-700',
  }
  return pedido.value ? (map[pedido.value.estado_pago] ?? '') : ''
})
</script>

<template>
  <section class="space-y-6">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Seguimiento de pedido</h1>
      <p class="mt-1 text-sm text-stone-600">Consulta el estado de tu orden en tiempo real.</p>
    </header>

    <!-- Buscador -->
    <div class="card-surface p-5">
      <div class="flex flex-col gap-3 sm:flex-row">
        <input
          v-model="numero"
          type="text"
          placeholder="FD-1001"
          class="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm outline-none ring-stone-300 focus:ring"
          @keyup.enter="consultar"
        />
        <button type="button" class="button-brand" :disabled="loading" @click="consultar">
          {{ loading ? 'Consultando...' : 'Consultar' }}
        </button>
      </div>
      <p v-if="errorMessage" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
        {{ errorMessage }}
      </p>
    </div>

    <!-- Resultado -->
    <template v-if="pedido">

      <!-- Encabezado del pedido -->
      <article class="card-surface p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Pedido</p>
            <h2 class="text-2xl font-black text-stone-900">{{ pedido.numero }}</h2>
            <p class="mt-1 text-sm text-stone-600">
              Método de pago: <span class="font-semibold">{{ pedido.metodo_pago }}</span>
            </p>
            <p class="mt-0.5 text-sm text-stone-600">
              Total: <span class="font-black text-stone-900">L {{ Number(pedido.total).toLocaleString('es-HN') }}</span>
            </p>
          </div>
          <div class="flex flex-col items-end gap-2">
            <span class="rounded-full px-3 py-1 text-sm font-semibold" :class="estadoBadgeClass">
              {{ pedido.estado }}
            </span>
            <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="pagoClass">
              Pago: {{ pedido.estado_pago }}
            </span>
          </div>
        </div>
      </article>

      <!-- Timeline de estados (solo si no está cancelado) -->
      <article v-if="pedido.estado !== 'Cancelado'" class="card-surface p-5">
        <h3 class="text-sm font-bold uppercase tracking-wide text-stone-500">Estado del pedido</h3>
        <ol class="relative mt-6 ml-4 border-l-2 border-stone-200">
          <li
            v-for="(paso, i) in pasos"
            :key="paso.estado"
            class="mb-8 ml-6 last:mb-0"
          >
            <!-- Círculo indicador -->
            <span
              class="absolute -left-4 flex h-8 w-8 items-center justify-center rounded-full text-base ring-4"
              :class="
                i < pasoActual
                  ? 'bg-emerald-500 ring-emerald-100'
                  : i === pasoActual
                    ? 'bg-stone-900 ring-stone-100 animate-pulse'
                    : 'bg-stone-200 ring-white'
              "
            >
              {{ paso.icono }}
            </span>

            <!-- Contenido -->
            <div :class="i <= pasoActual ? 'opacity-100' : 'opacity-40'">
              <p class="text-sm font-bold" :class="i === pasoActual ? 'text-stone-900' : 'text-stone-600'">
                {{ paso.label }}
                <span v-if="i === pasoActual" class="ml-2 rounded-full bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white">Actual</span>
              </p>
              <p class="mt-0.5 text-xs text-stone-500">{{ paso.descripcion }}</p>
            </div>
          </li>
        </ol>
      </article>

      <!-- Cancelado -->
      <article v-else class="card-surface border border-rose-200 bg-rose-50 p-5">
        <p class="text-sm font-bold text-rose-700">❌ Este pedido fue cancelado.</p>
        <p class="mt-1 text-xs text-rose-600">Si tienes dudas, contáctanos por WhatsApp.</p>
      </article>

      <!-- Info de envío -->
      <article v-if="pedido.estado === 'Enviado' && pedido.numero_guia" class="card-surface border border-violet-200 bg-violet-50 p-5">
        <p class="text-xs font-semibold uppercase tracking-wide text-violet-600">Tu pedido está en camino 🚚</p>
        <div class="mt-3 space-y-1.5">
          <p v-if="pedido.empresa_envio" class="text-sm text-stone-700">
            <span class="font-semibold">Empresa:</span> {{ pedido.empresa_envio }}
          </p>
          <p class="text-sm text-stone-700">
            <span class="font-semibold">Número de guía:</span>
            <span class="ml-1 font-mono font-bold text-violet-800">{{ pedido.numero_guia }}</span>
          </p>
        </div>
        <p class="mt-3 text-xs text-stone-500">Usa el número de guía para rastrear tu paquete con la empresa de transporte.</p>
      </article>

    </template>
  </section>
</template>

