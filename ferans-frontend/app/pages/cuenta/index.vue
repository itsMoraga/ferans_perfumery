<script setup lang="ts">
useHead({ title: 'Mi Cuenta | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { cliente, isAuthenticated, logout, inicializar } = useClienteAuth()
const config = useRuntimeConfig()

const cargando = ref(true)
const errorMsg = ref('')
const pedidos = ref<any[]>([])
const pedidoAbierto = ref<number | null>(null)

// Redirigir si no autenticado
onMounted(async () => {
  await inicializar()
  if (!isAuthenticated.value) {
    await navigateTo('/cuenta/login?redirect=/cuenta')
    return
  }
  await cargarPedidos()
})

async function cargarPedidos() {
  cargando.value = true
  errorMsg.value = ''
  try {
    const token = useCookie('ferans_cliente_token').value
    const data = await $fetch<{ pedidos: any[] }>(
      `${config.public.apiBase}/clientes/me/pedidos`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    pedidos.value = data.pedidos || []
  } catch {
    errorMsg.value = 'Error al cargar tus pedidos. Intenta de nuevo.'
  } finally {
    cargando.value = false
  }
}

const badgeEstado = (estado: string) => {
  const map: Record<string, string> = {
    pendiente: 'badge-warning',
    confirmado: 'badge-info',
    procesando: 'badge-info',
    enviado: 'badge-primary',
    entregado: 'badge-success',
    cancelado: 'badge-error',
  }
  return map[estado] || 'badge-ghost'
}

const formatPrecio = (v: number | string) =>
  'Bs. ' + Number(v).toLocaleString('es-VE', { minimumFractionDigits: 2 })

const formatFecha = (d: string) =>
  new Date(d).toLocaleDateString('es-VE', { day: 'numeric', month: 'long', year: 'numeric' })
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 py-10">
    <!-- Header -->
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-2xl font-bold">Mi Cuenta</h1>
        <p v-if="cliente" class="text-base-content/60 text-sm mt-1">
          Hola, <span class="font-medium text-base-content">{{ cliente.nombre }}</span>
          <span v-if="!cliente.email_verificado && cliente.email" class="ml-2 badge badge-warning badge-sm">Email sin verificar</span>
        </p>
      </div>
      <button @click="logout" class="btn btn-ghost btn-sm text-base-content/50">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
        Salir
      </button>
    </div>

    <!-- Alerta email no verificado -->
    <div v-if="cliente && !cliente.email_verificado && cliente.email" class="alert alert-warning mb-6 text-sm">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
      <span>Verifica tu email <strong>{{ cliente.email }}</strong> para activar todas las funciones de tu cuenta.</span>
    </div>

    <!-- Cargando -->
    <div v-if="cargando" class="flex justify-center py-20">
      <span class="loading loading-spinner loading-lg text-secondary"></span>
    </div>

    <!-- Error -->
    <div v-else-if="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

    <!-- Sin pedidos -->
    <div v-else-if="pedidos.length === 0" class="text-center py-20">
      <div class="text-6xl mb-4">📦</div>
      <h2 class="text-xl font-semibold mb-2">Aún no tienes pedidos</h2>
      <p class="text-base-content/60 mb-6">Cuando realices tu primera compra, aparecerá aquí.</p>
      <NuxtLink to="/catalogo" class="btn bg-secondary text-white border-0">Ver catálogo</NuxtLink>
    </div>

    <!-- Lista de pedidos -->
    <div v-else class="flex flex-col gap-4">
      <h2 class="text-lg font-semibold">Mis pedidos ({{ pedidos.length }})</h2>

      <div
        v-for="pedido in pedidos"
        :key="pedido.id"
        class="card bg-base-100 border border-base-300 shadow-sm"
      >
        <!-- Cabecera del pedido -->
        <div
          class="card-body p-4 cursor-pointer"
          @click="pedidoAbierto = pedidoAbierto === pedido.id ? null : pedido.id"
        >
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div>
              <p class="font-mono font-semibold text-secondary">{{ pedido.numero }}</p>
              <p class="text-xs text-base-content/50">{{ formatFecha(pedido.createdAt) }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span :class="['badge badge-sm capitalize', badgeEstado(pedido.estado)]">
                {{ pedido.estado }}
              </span>
              <span class="font-semibold">{{ formatPrecio(pedido.total) }}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4 text-base-content/40 transition-transform"
                :class="{ 'rotate-180': pedidoAbierto === pedido.id }"
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
              </svg>
            </div>
          </div>
        </div>

        <!-- Detalles (expandible) -->
        <div v-if="pedidoAbierto === pedido.id" class="px-4 pb-4 border-t border-base-200">
          <div class="flex flex-col gap-3 pt-3">
            <div
              v-for="detalle in pedido.detalles"
              :key="detalle.id"
              class="flex items-center gap-3"
            >
              <img
                v-if="detalle.producto?.imagen_principal"
                :src="detalle.producto.imagen_principal"
                :alt="detalle.producto.nombre"
                class="w-12 h-12 object-cover rounded"
              />
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium truncate">{{ detalle.producto?.nombre }}</p>
                <p class="text-xs text-base-content/50">x{{ detalle.cantidad }} · {{ formatPrecio(detalle.precio_unitario) }}</p>
              </div>
              <p class="text-sm font-medium">{{ formatPrecio(detalle.subtotal) }}</p>
            </div>
          </div>

          <!-- Totales -->
          <div class="border-t border-base-200 mt-3 pt-3 flex flex-col gap-1 text-sm">
            <div class="flex justify-between text-base-content/60">
              <span>Subtotal</span><span>{{ formatPrecio(pedido.subtotal) }}</span>
            </div>
            <div class="flex justify-between text-base-content/60">
              <span>Envío</span><span>{{ formatPrecio(pedido.costo_envio || 0) }}</span>
            </div>
            <div class="flex justify-between font-bold">
              <span>Total</span><span class="text-secondary">{{ formatPrecio(pedido.total) }}</span>
            </div>
          </div>

          <!-- Tracking link -->
          <div class="mt-3">
            <NuxtLink :to="`/seguimiento?numero=${pedido.numero}`" class="btn btn-xs btn-ghost text-secondary">
              Ver seguimiento →
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
