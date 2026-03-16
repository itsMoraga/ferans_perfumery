<script setup lang="ts">
import { useAdminAuth } from '~/composables/useAdminAuth'

const router = useRouter()
const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await router.replace('/admin/login')
}

const { data: productsData, refresh: refreshProducts } = await useAsyncData('admin-products', () => auth.authFetch<{ results: Array<{ variantes?: Array<{ stock: number }> }> }>('/productos'))
const { data: ordersData, refresh: refreshOrders } = await useAsyncData('admin-orders', () => auth.authFetch<{ results: Array<{ total: number | string; estado: string; createdAt: string }> }>('/pedidos'))

const products = computed(() => productsData.value?.results || [])
const orders = computed(() => ordersData.value?.results || [])

const logout = async () => {
  auth.logout()
  await router.push('/admin/login')
}

const todaySales = computed(() => {
  const todayIso = new Date().toISOString().slice(0, 10)
  return orders
    .value
    .filter((order) => String(order.createdAt).slice(0, 10) === todayIso)
    .reduce((sum, order) => sum + Number(order.total), 0)
})

const pendingOrders = computed(() => orders.value.filter((order) => order.estado === 'Pendiente').length)
const lowStock = computed(() => products.value.filter((product) => (product.variantes?.[0]?.stock || 0) <= 5).length)
const monthlySales = computed(() => orders.value.reduce((sum, order) => sum + Number(order.total), 0))
</script>

<template>
  <section class="space-y-6">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Panel administrativo</h1>
      <p class="mt-1 text-sm text-stone-600">Resumen de operaciones diarias de Ferans Perfumery.</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <NuxtLink to="/admin/productos" class="button-soft">Gestionar productos</NuxtLink>
        <NuxtLink to="/admin/pedidos" class="button-brand">Gestionar pedidos</NuxtLink>
        <NuxtLink to="/admin/inventario" class="button-soft">Inventario</NuxtLink>
        <button type="button" class="button-soft" @click="refreshProducts(); refreshOrders()">Recargar</button>
        <button type="button" class="button-soft" @click="logout">Cerrar sesion</button>
      </div>
    </header>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Ventas del dia</p>
        <p class="mt-2 text-2xl font-black text-stone-900">L {{ todaySales.toLocaleString('es-HN') }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Pedidos pendientes</p>
        <p class="mt-2 text-2xl font-black text-stone-900">{{ pendingOrders }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Stock bajo</p>
        <p class="mt-2 text-2xl font-black text-amber-700">{{ lowStock }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Ventas registradas</p>
        <p class="mt-2 text-2xl font-black text-stone-900">L {{ monthlySales.toLocaleString('es-HN') }}</p>
      </article>
    </div>
  </section>
</template>
