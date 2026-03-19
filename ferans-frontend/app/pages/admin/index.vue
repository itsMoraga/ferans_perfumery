<script setup lang="ts">
definePageMeta({ layout: 'admin', ssr: false })
import { useAdminAuth } from '~/composables/useAdminAuth'

const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await navigateTo('/admin/login', { replace: true })
}

interface Analytics {
  ventas: { hoy: number; semana: number; mes: number }
  pedidosPorEstado: Array<{ estado: string; total: string }>
  pedidosPorMetodo: Array<{ metodo_pago: string; total: string }>
  topProductos: Array<{ nombre: string; unidades: number; ingresos: number }>
  totales: { pedidos: number; clientes: number }
  ultimosPedidos: Array<{
    numero: string
    estado: string
    total: string | number
    createdAt: string
    cliente?: { nombre: string }
  }>
}

const { data, refresh } = await useAsyncData('admin-analytics', () =>
  auth.isAuthenticated.value
    ? auth.authFetch<Analytics>('/analytics')
    : Promise.resolve(null)
)

const logout = async () => {
  auth.logout()
  await router.push('/admin/login')
}

const fmt = (n: number) => n.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const estadoClass: Record<string, string> = {
  Pendiente: 'bg-amber-100 text-amber-700',
  Confirmado: 'bg-sky-100 text-sky-700',
  Preparando: 'bg-indigo-100 text-indigo-700',
  Enviado: 'bg-violet-100 text-violet-700',
  Entregado: 'bg-emerald-100 text-emerald-700',
  Cancelado: 'bg-rose-100 text-rose-700',
}

const pendingOrders = computed(() => {
  const found = data.value?.pedidosPorEstado.find((e) => e.estado === 'Pendiente')
  return found ? Number(found.total) : 0
})
</script>

<template>
  <section class="space-y-6">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Panel administrativo</h1>
      <p class="mt-1 text-sm text-stone-600">Resumen de operaciones de Ferans Perfumery.</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <NuxtLink to="/admin/productos" class="button-soft">Gestionar productos</NuxtLink>
        <NuxtLink to="/admin/pedidos" class="button-brand">Gestionar pedidos</NuxtLink>
        <NuxtLink to="/admin/inventario" class="button-soft">Inventario</NuxtLink>
        <NuxtLink to="/admin/cupones" class="button-soft">Cupones</NuxtLink>
        <NuxtLink to="/admin/resenas" class="button-soft">Reseñas</NuxtLink>
        <button type="button" class="button-soft" @click="refresh()">Recargar</button>
        <button type="button" class="button-soft" @click="logout">Cerrar sesion</button>
      </div>
    </header>

    <!-- Tarjetas de ventas -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Ventas hoy</p>
        <p class="mt-2 text-2xl font-black text-stone-900">L {{ fmt(data?.ventas.hoy ?? 0) }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Ventas esta semana</p>
        <p class="mt-2 text-2xl font-black text-stone-900">L {{ fmt(data?.ventas.semana ?? 0) }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Ventas este mes</p>
        <p class="mt-2 text-2xl font-black text-stone-900">L {{ fmt(data?.ventas.mes ?? 0) }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Pedidos pendientes</p>
        <p class="mt-2 text-2xl font-black text-amber-700">{{ pendingOrders }}</p>
      </article>
    </div>

    <!-- Totales generales -->
    <div class="grid gap-4 sm:grid-cols-2">
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Total pedidos</p>
        <p class="mt-2 text-2xl font-black text-stone-900">{{ data?.totales.pedidos ?? 0 }}</p>
      </article>
      <article class="card-surface p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Clientes registrados</p>
        <p class="mt-2 text-2xl font-black text-stone-900">{{ data?.totales.clientes ?? 0 }}</p>
      </article>
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
      <!-- Pedidos por estado -->
      <article class="card-surface p-5">
        <h2 class="text-base font-black text-stone-900">Pedidos por estado</h2>
        <ul class="mt-4 space-y-2">
          <li
            v-for="item in data?.pedidosPorEstado"
            :key="item.estado"
            class="flex items-center justify-between"
          >
            <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="estadoClass[item.estado] || 'bg-stone-100 text-stone-700'">
              {{ item.estado }}
            </span>
            <span class="text-sm font-bold text-stone-900">{{ item.total }}</span>
          </li>
        </ul>
      </article>

      <!-- Métodos de pago -->
      <article class="card-surface p-5">
        <h2 class="text-base font-black text-stone-900">Métodos de pago</h2>
        <ul class="mt-4 space-y-2">
          <li
            v-for="item in data?.pedidosPorMetodo"
            :key="item.metodo_pago"
            class="flex items-center justify-between"
          >
            <span class="text-sm text-stone-700">{{ item.metodo_pago }}</span>
            <span class="text-sm font-bold text-stone-900">{{ item.total }} pedidos</span>
          </li>
        </ul>
      </article>
    </div>

    <!-- Top productos -->
    <article class="card-surface p-5">
      <h2 class="text-base font-black text-stone-900">Top 5 productos más vendidos</h2>
      <div class="mt-4 overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-stone-200 text-left text-xs font-semibold uppercase text-stone-500">
              <th class="pb-2">Producto</th>
              <th class="pb-2 text-right">Unidades</th>
              <th class="pb-2 text-right">Ingresos</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in data?.topProductos"
              :key="p.nombre"
              class="border-b border-stone-100"
            >
              <td class="py-2 text-stone-800">{{ p.nombre }}</td>
              <td class="py-2 text-right font-semibold text-stone-900">{{ p.unidades }}</td>
              <td class="py-2 text-right font-semibold text-stone-900">L {{ fmt(p.ingresos) }}</td>
            </tr>
            <tr v-if="!data?.topProductos?.length">
              <td colspan="3" class="py-4 text-center text-stone-400">Sin ventas registradas</td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>

    <!-- Últimos pedidos -->
    <article class="card-surface p-5">
      <h2 class="text-base font-black text-stone-900">Últimos pedidos</h2>
      <div class="mt-4 overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-stone-200 text-left text-xs font-semibold uppercase text-stone-500">
              <th class="pb-2">N°</th>
              <th class="pb-2">Cliente</th>
              <th class="pb-2">Estado</th>
              <th class="pb-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in data?.ultimosPedidos"
              :key="p.numero"
              class="border-b border-stone-100"
            >
              <td class="py-2 font-mono text-stone-700">{{ p.numero }}</td>
              <td class="py-2 text-stone-800">{{ p.cliente?.nombre || '—' }}</td>
              <td class="py-2">
                <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="estadoClass[p.estado] || 'bg-stone-100 text-stone-700'">
                  {{ p.estado }}
                </span>
              </td>
              <td class="py-2 text-right font-semibold text-stone-900">L {{ fmt(Number(p.total)) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </section>
</template>
