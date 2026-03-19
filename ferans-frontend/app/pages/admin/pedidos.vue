<script setup lang="ts">
definePageMeta({ layout: 'admin', ssr: false })
import { useAdminAuth } from '~/composables/useAdminAuth'

const router = useRouter()
const route = useRoute()
const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await navigateTo('/admin/login', { replace: true })
}

const getQueryValue = (key: string) => {
  const value = route.query[key]
  return Array.isArray(value) ? value[0] : value
}

const initialPage = Number.parseInt(getQueryValue('page') || '1', 10)
const initialLimitRaw = Number.parseInt(getQueryValue('limit') || '10', 10)
const initialLimit = [5, 10, 20].includes(initialLimitRaw) ? initialLimitRaw : 10
const initialEstado = getQueryValue('estado')
const initialMetodoPago = getQueryValue('metodo_pago')

const page = ref(Number.isNaN(initialPage) || initialPage < 1 ? 1 : initialPage)
const limit = ref(initialLimit)
const filters = reactive({
  estado: (['Pendiente', 'Confirmado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado'].includes(initialEstado || '')
    ? initialEstado
    : '') as '' | 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado' | 'Cancelado',
  metodo_pago: (['Transferencia', 'ContraEntrega', 'WhatsApp'].includes(initialMetodoPago || '')
    ? initialMetodoPago
    : '') as '' | 'Transferencia' | 'ContraEntrega' | 'WhatsApp',
})

const syncQuery = async () => {
  const query: Record<string, string> = {
    page: String(page.value),
    limit: String(limit.value),
  }

  if (filters.estado) query.estado = filters.estado
  if (filters.metodo_pago) query.metodo_pago = filters.metodo_pago

  await router.replace({ query })
}

const buildOrdersPath = () => {
  const params = new URLSearchParams({
    page: String(page.value),
    limit: String(limit.value),
  })

  if (filters.estado) params.append('estado', filters.estado)
  if (filters.metodo_pago) params.append('metodo_pago', filters.metodo_pago)

  return `/pedidos?${params.toString()}`
}

const { data, refresh } = await useAsyncData('admin-orders-list', () => auth.authFetch<{ results: Array<{
  numero: string
  total: number | string
  estado: 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado' | 'Cancelado'
  estado_pago: 'Pendiente' | 'Verificado' | 'Rechazado'
  metodo_pago: string
  cliente?: { nombre: string; telefono: string }
  comprobante?: { url: string } | null
}>; page: number; limit: number; totalPages: number; totalResults: number }>(buildOrdersPath()))

const orders = computed(() => data.value?.results || [])
const totalPages = computed(() => data.value?.totalPages || 1)
const totalResults = computed(() => data.value?.totalResults || 0)
const copyMessage = ref('')
const activeFilterCount = computed(() => {
  let count = 0
  if (filters.estado) count += 1
  if (filters.metodo_pago) count += 1
  return count
})

const activeFilterChips = computed(() => {
  const chips: Array<{ key: 'estado' | 'metodo_pago'; label: string }> = []
  if (filters.estado) chips.push({ key: 'estado', label: `Estado: ${filters.estado}` })
  if (filters.metodo_pago) chips.push({ key: 'metodo_pago', label: `Pago: ${filters.metodo_pago}` })
  return chips
})

const updatingOrder = ref('')
const payingOrder = ref('')

// Modal despacho
const despachoModal = reactive({
  open: false,
  numero: '',
  numero_guia: '',
  empresa_envio: '',
  loading: false,
  error: '',
})

const abrirDespacho = (numero: string) => {
  despachoModal.numero = numero
  despachoModal.numero_guia = ''
  despachoModal.empresa_envio = ''
  despachoModal.error = ''
  despachoModal.open = true
}

const confirmarDespacho = async () => {
  if (!despachoModal.numero_guia.trim()) {
    despachoModal.error = 'El número de guía es obligatorio'
    return
  }
  despachoModal.loading = true
  despachoModal.error = ''
  try {
    await auth.authFetch(`/pedidos/${despachoModal.numero}/despachar`, {
      method: 'PATCH',
      body: {
        numero_guia: despachoModal.numero_guia.trim(),
        empresa_envio: despachoModal.empresa_envio.trim() || undefined,
      },
    })
    despachoModal.open = false
    await refresh()
  } catch {
    despachoModal.error = 'No se pudo despachar el pedido. Intenta de nuevo.'
  } finally {
    despachoModal.loading = false
  }
}

const changeStatus = async (numero: string, estado: 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado' | 'Cancelado') => {
  updatingOrder.value = numero
  try {
    await auth.authFetch(`/pedidos/${numero}/estado`, {
      method: 'PATCH',
      body: { estado }
    })
    await refresh()
  } finally {
    updatingOrder.value = ''
  }
}

const verifyPayment = async (numero: string, estado_pago: 'Verificado' | 'Rechazado') => {
  payingOrder.value = numero
  try {
    await auth.updateOrderPayment(numero, { estado_pago })
    await refresh()
  } finally {
    payingOrder.value = ''
  }
}

const goPrev = async () => {
  if (page.value <= 1) return
  page.value -= 1
  await syncQuery()
  await refresh()
}

const goNext = async () => {
  if (page.value >= totalPages.value) return
  page.value += 1
  await syncQuery()
  await refresh()
}

const onLimitChange = async () => {
  page.value = 1
  await syncQuery()
  await refresh()
}

const applyFilters = async () => {
  page.value = 1
  await syncQuery()
  await refresh()
}

const clearFilters = async () => {
  filters.estado = ''
  filters.metodo_pago = ''
  page.value = 1
  await syncQuery()
  await refresh()
}

const removeFilter = async (key: 'estado' | 'metodo_pago') => {
  if (key === 'estado') filters.estado = ''
  if (key === 'metodo_pago') filters.metodo_pago = ''
  page.value = 1
  await syncQuery()
  await refresh()
}

const copyViewLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copyMessage.value = 'Enlace copiado'
  } catch {
    copyMessage.value = 'No se pudo copiar'
  }

  setTimeout(() => {
    copyMessage.value = ''
  }, 1800)
}

const statusClass: Record<string, string> = {
  Pendiente: 'bg-amber-100 text-amber-700',
  Confirmado: 'bg-sky-100 text-sky-700',
  Preparando: 'bg-indigo-100 text-indigo-700',
  Enviado: 'bg-violet-100 text-violet-700',
  Entregado: 'bg-emerald-100 text-emerald-700',
  Cancelado: 'bg-rose-100 text-rose-700'
}
</script>

<template>
  <section class="space-y-5">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Gestion de pedidos</h1>
      <p class="mt-1 text-sm text-stone-600">Control de estados y metodos de pago.</p>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" class="button-soft" @click="refresh">Recargar</button>
        <button
          type="button"
          class="button-soft"
          title="Copia enlace con filtros y pagina actuales"
          @click="copyViewLink"
        >
          Copiar enlace
        </button>
        <p v-if="copyMessage" class="text-xs font-semibold text-stone-600">{{ copyMessage }}</p>
        <label class="ml-auto flex items-center gap-2 text-sm text-stone-600">
          Filas
          <select v-model.number="limit" class="rounded-lg border border-stone-300 px-2 py-1" @change="onLimitChange">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
          </select>
        </label>
      </div>
    </header>

    <article class="card-surface p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-black text-stone-900">Filtros</h2>
        <p class="text-sm font-semibold text-stone-600">Activos: {{ activeFilterCount }}</p>
      </div>
      <div class="mt-4 grid gap-3 md:grid-cols-3">
        <select v-model="filters.estado" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="">Todos los estados</option>
          <option value="Pendiente">Pendiente</option>
          <option value="Confirmado">Confirmado</option>
          <option value="Preparando">Preparando</option>
          <option value="Enviado">Enviado</option>
          <option value="Entregado">Entregado</option>
          <option value="Cancelado">Cancelado</option>
        </select>
        <select v-model="filters.metodo_pago" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="">Todos los metodos de pago</option>
          <option value="Transferencia">Transferencia</option>
          <option value="ContraEntrega">ContraEntrega</option>
          <option value="WhatsApp">WhatsApp</option>
        </select>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="button-brand" @click="applyFilters">Aplicar filtros</button>
        <button type="button" class="button-soft" @click="clearFilters">Limpiar</button>
      </div>

      <div v-if="activeFilterChips.length" class="mt-3 flex flex-wrap gap-2">
        <span
          v-for="chip in activeFilterChips"
          :key="chip.key"
          class="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700"
        >
          {{ chip.label }}
          <button type="button" class="text-stone-500 hover:text-stone-900" @click="removeFilter(chip.key)">x</button>
        </span>
      </div>
    </article>

    <div class="grid gap-4">
      <article v-for="order in orders" :key="order.numero" class="card-surface p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Pedido {{ order.numero }}</p>
            <h2 class="text-lg font-black text-stone-900">{{ order.cliente?.nombre || 'Cliente' }}</h2>
            <p class="text-sm text-stone-600">{{ order.cliente?.telefono || '-' }} · {{ order.metodo_pago }}</p>
          </div>
          <div class="text-right">
            <p class="text-xl font-black text-stone-900">L {{ Number(order.total).toLocaleString('es-HN') }}</p>
            <span class="inline-flex rounded-full px-3 py-1 text-xs font-semibold" :class="statusClass[order.estado]">
              {{ order.estado }}
            </span>
            <p class="mt-1 text-xs text-stone-600">Pago: {{ order.estado_pago }}</p>
          </div>
        </div>

        <div v-if="order.comprobante" class="mt-3">
          <a :href="`http://localhost:4000${order.comprobante.url}`" target="_blank" rel="noopener noreferrer" class="text-sm font-semibold text-stone-700 underline">
            Ver comprobante
          </a>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <button type="button" class="button-soft" :disabled="updatingOrder === order.numero" @click="changeStatus(order.numero, 'Confirmado')">Confirmar</button>
          <button type="button" class="button-soft" :disabled="updatingOrder === order.numero" @click="changeStatus(order.numero, 'Preparando')">Preparando</button>
          <button type="button" class="button-soft" :disabled="updatingOrder === order.numero" @click="abrirDespacho(order.numero)">Enviado</button>
          <button type="button" class="button-soft" :disabled="updatingOrder === order.numero" @click="changeStatus(order.numero, 'Entregado')">Entregado</button>
          <button
            v-if="order.metodo_pago === 'Transferencia'"
            type="button"
            class="button-soft"
            :disabled="payingOrder === order.numero"
            @click="verifyPayment(order.numero, 'Verificado')"
          >
            Aprobar pago
          </button>
          <button
            v-if="order.metodo_pago === 'Transferencia'"
            type="button"
            class="button-soft"
            :disabled="payingOrder === order.numero"
            @click="verifyPayment(order.numero, 'Rechazado')"
          >
            Rechazar pago
          </button>
        </div>
      </article>
    </div>

    <div class="card-surface flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-stone-600">
      <p>Total: {{ totalResults }} pedidos</p>
      <div class="flex items-center gap-2">
        <button type="button" class="button-soft" :disabled="page <= 1" @click="goPrev">Anterior</button>
        <span>Pagina {{ page }} de {{ totalPages }}</span>
        <button type="button" class="button-soft" :disabled="page >= totalPages" @click="goNext">Siguiente</button>
      </div>
    </div>

    <!-- Modal: despachar pedido con número de guía -->
    <Teleport to="body">
      <div
        v-if="despachoModal.open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        @click.self="despachoModal.open = false"
      >
        <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
          <h2 class="text-lg font-black text-stone-900">Despachar pedido</h2>
          <p class="mt-1 text-sm text-stone-600">Ingresa los datos de envío para marcar el pedido como <strong>Enviado</strong> y notificar al cliente.</p>

          <div class="mt-5 space-y-4">
            <div>
              <label class="block text-sm font-semibold text-stone-700">Número de guía <span class="text-rose-500">*</span></label>
              <input
                v-model="despachoModal.numero_guia"
                type="text"
                placeholder="Ej: 1Z999AA10123456784"
                class="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-stone-500 focus:outline-none"
                @keyup.enter="confirmarDespacho"
              />
            </div>
            <div>
              <label class="block text-sm font-semibold text-stone-700">Empresa de envío <span class="text-stone-400 font-normal">(opcional)</span></label>
              <input
                v-model="despachoModal.empresa_envio"
                type="text"
                placeholder="Ej: Urbano, Guatex, DHL"
                class="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-stone-500 focus:outline-none"
                @keyup.enter="confirmarDespacho"
              />
            </div>
          </div>

          <p v-if="despachoModal.error" class="mt-3 text-sm font-semibold text-rose-600">{{ despachoModal.error }}</p>

          <div class="mt-6 flex gap-3">
            <button type="button" class="button-brand flex-1" :disabled="despachoModal.loading" @click="confirmarDespacho">
              {{ despachoModal.loading ? 'Despachando...' : 'Confirmar envío' }}
            </button>
            <button type="button" class="button-soft" :disabled="despachoModal.loading" @click="despachoModal.open = false">Cancelar</button>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>
