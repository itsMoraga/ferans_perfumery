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

if (numero.value) {
  consultar()
}

const estadoClass = computed(() => {
  if (!pedido.value) {
    return ''
  }

  const map: Record<string, string> = {
    Pendiente: 'bg-amber-100 text-amber-700',
    Confirmado: 'bg-sky-100 text-sky-700',
    Preparando: 'bg-indigo-100 text-indigo-700',
    Enviado: 'bg-violet-100 text-violet-700',
    Entregado: 'bg-emerald-100 text-emerald-700',
    Cancelado: 'bg-rose-100 text-rose-700'
  }

  return map[pedido.value.estado] || 'bg-stone-100 text-stone-700'
})
</script>

<template>
  <section class="space-y-6">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Seguimiento de pedido</h1>
      <p class="mt-1 text-sm text-stone-600">Consulta tu estado en tiempo real con el numero de orden.</p>
    </header>

    <div class="card-surface p-5">
      <div class="flex flex-col gap-3 sm:flex-row">
        <input
          v-model="numero"
          type="text"
          placeholder="FD-1001"
          class="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm outline-none ring-stone-300 focus:ring"
        />
        <button type="button" class="button-brand" :disabled="loading" @click="consultar">
          {{ loading ? 'Consultando...' : 'Consultar' }}
        </button>
      </div>

      <p v-if="errorMessage" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
        {{ errorMessage }}
      </p>
    </div>

    <article v-if="pedido" class="card-surface p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Pedido {{ pedido.numero }}</p>
          <h2 class="text-2xl font-black text-stone-900">Total L {{ Number(pedido.total).toLocaleString('es-HN') }}</h2>
          <p class="text-sm text-stone-600">Metodo de pago: {{ pedido.metodo_pago }}</p>
        </div>
        <span class="rounded-full px-3 py-1 text-sm font-semibold" :class="estadoClass">
          {{ pedido.estado }}
        </span>
      </div>

      <!-- Sección de envío: visible solo cuando el pedido está en estado Enviado -->
      <div v-if="pedido.estado === 'Enviado' && pedido.numero_guia" class="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-violet-600">Tu pedido está en camino 🚚</p>
        <div class="mt-2 space-y-1">
          <p v-if="pedido.empresa_envio" class="text-sm text-stone-700">
            <span class="font-semibold">Empresa:</span> {{ pedido.empresa_envio }}
          </p>
          <p class="text-sm text-stone-700">
            <span class="font-semibold">Número de guía:</span>
            <span class="ml-1 font-mono text-violet-800">{{ pedido.numero_guia }}</span>
          </p>
        </div>
        <p class="mt-3 text-xs text-stone-500">Usa el número de guía para rastrear tu paquete directamente con la empresa de transporte.</p>
      </div>
    </article>
  </section>
</template>
