<script setup lang="ts">
definePageMeta({ layout: 'admin', ssr: false })
import { useAdminAuth } from '~/composables/useAdminAuth'

const router = useRouter()
const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await navigateTo('/admin/login', { replace: true })
}

const filtros = reactive({
  tipo: '' as '' | 'Entrada' | 'Salida' | 'Ajuste',
  producto_id: null as number | null,
  fecha_desde: '',
  fecha_hasta: ''
})

const page = ref(1)
const limit = ref(20)

const { data: productsData } = await useAsyncData('admin-products-inventory-filter', () => auth.authFetch<{ results: Array<{ id: number; nombre: string }> }>('/productos'))

const { data, refresh, status } = await useAsyncData('admin-movimientos', () =>
  auth.getMovimientosInventario({
    ...filtros,
    page: page.value,
    limit: limit.value,
  })
)

const movimientos = computed(() => data.value?.results || [])
const productos = computed(() => productsData.value?.results || [])
const totalPages = computed(() => data.value?.totalPages || 1)
const totalResults = computed(() => data.value?.totalResults || 0)

const tipoClass: Record<string, string> = {
  Entrada: 'bg-emerald-100 text-emerald-700',
  Salida: 'bg-rose-100 text-rose-700',
  Ajuste: 'bg-amber-100 text-amber-700'
}

const clearFilters = async () => {
  filtros.tipo = ''
  filtros.producto_id = null
  filtros.fecha_desde = ''
  filtros.fecha_hasta = ''
  page.value = 1
  await refresh()
}

const applyFilters = async () => {
  page.value = 1
  await refresh()
}

const goPrev = async () => {
  if (page.value <= 1) return
  page.value -= 1
  await refresh()
}

const goNext = async () => {
  if (page.value >= totalPages.value) return
  page.value += 1
  await refresh()
}

const onLimitChange = async () => {
  page.value = 1
  await refresh()
}

const escapeCsv = (value: unknown) => {
  const text = String(value ?? '')
  if (text.includes('"') || text.includes(',') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

const exportCsv = () => {
  if (!movimientos.value.length) {
    return
  }

  const headers = ['fecha', 'tipo', 'producto', 'variante', 'cantidad', 'stock_anterior', 'stock_nuevo', 'motivo', 'referencia']
  const rows = movimientos.value.map((mov) => [
    new Date(mov.createdAt).toISOString(),
    mov.tipo,
    mov.producto?.nombre || '',
    mov.variante?.etiqueta || '',
    mov.cantidad,
    mov.stock_anterior,
    mov.stock_nuevo,
    mov.motivo || '',
    mov.referencia || ''
  ])

  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `inventario-ferans-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const exportCsvAll = async () => {
  const initial = await auth.getMovimientosInventario({
    ...filtros,
    page: 1,
    limit: 100,
  })

  let all = [...initial.results]

  for (let current = 2; current <= initial.totalPages; current += 1) {
    const chunk = await auth.getMovimientosInventario({
      ...filtros,
      page: current,
      limit: 100,
    })
    all = all.concat(chunk.results)
  }

  if (!all.length) {
    return
  }

  const headers = ['fecha', 'tipo', 'producto', 'variante', 'cantidad', 'stock_anterior', 'stock_nuevo', 'motivo', 'referencia']
  const rows = all.map((mov) => [
    new Date(mov.createdAt).toISOString(),
    mov.tipo,
    mov.producto?.nombre || '',
    mov.variante?.etiqueta || '',
    mov.cantidad,
    mov.stock_anterior,
    mov.stock_nuevo,
    mov.motivo || '',
    mov.referencia || ''
  ])

  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `inventario-ferans-completo-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
</script>

<template>
  <section class="space-y-5">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Historial de inventario</h1>
      <p class="mt-1 text-sm text-stone-600">Entradas, salidas y ajustes de stock con trazabilidad.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="button-soft" @click="applyFilters">Recargar</button>
        <button type="button" class="button-soft" @click="exportCsv">Exportar pagina</button>
        <button type="button" class="button-soft" @click="exportCsvAll">Exportar todo (filtros)</button>
      </div>
    </header>

    <article class="card-surface p-5">
      <h2 class="text-lg font-black text-stone-900">Filtros</h2>
      <div class="mt-4 grid gap-3 md:grid-cols-4">
        <select v-model="filtros.tipo" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="">Todos los tipos</option>
          <option value="Entrada">Entrada</option>
          <option value="Salida">Salida</option>
          <option value="Ajuste">Ajuste</option>
        </select>
        <select v-model.number="filtros.producto_id" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option :value="null">Todos los productos</option>
          <option v-for="producto in productos" :key="producto.id" :value="producto.id">{{ producto.nombre }}</option>
        </select>
        <input v-model="filtros.fecha_desde" type="date" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        <input v-model="filtros.fecha_hasta" type="date" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="button-brand" @click="applyFilters">Aplicar filtros</button>
        <button type="button" class="button-soft" @click="clearFilters">Limpiar</button>
        <label class="ml-auto flex items-center gap-2 text-sm text-stone-600">
          Filas
          <select v-model.number="limit" class="rounded-lg border border-stone-300 px-2 py-1" @change="onLimitChange">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>
      </div>
    </article>

    <div class="card-surface overflow-x-auto">
      <p v-if="status === 'pending'" class="px-4 py-3 text-sm text-stone-500">Cargando movimientos...</p>
      <table class="min-w-full text-sm">
        <thead class="bg-stone-100 text-left text-xs uppercase tracking-wide text-stone-600">
          <tr>
            <th class="px-4 py-3">Fecha</th>
            <th class="px-4 py-3">Tipo</th>
            <th class="px-4 py-3">Producto</th>
            <th class="px-4 py-3">Variante</th>
            <th class="px-4 py-3">Cantidad</th>
            <th class="px-4 py-3">Stock</th>
            <th class="px-4 py-3">Motivo</th>
            <th class="px-4 py-3">Referencia</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="mov in movimientos" :key="mov.id" class="border-t border-stone-200">
            <td class="px-4 py-3 text-stone-700">{{ new Date(mov.createdAt).toLocaleString('es-HN') }}</td>
            <td class="px-4 py-3">
              <span class="rounded-full px-2 py-1 text-xs font-semibold" :class="tipoClass[mov.tipo] || 'bg-stone-100 text-stone-700'">
                {{ mov.tipo }}
              </span>
            </td>
            <td class="px-4 py-3 font-semibold text-stone-900">{{ mov.producto?.nombre || '-' }}</td>
            <td class="px-4 py-3 text-stone-700">{{ mov.variante?.etiqueta || '-' }}</td>
            <td class="px-4 py-3 text-stone-700">{{ mov.cantidad }}</td>
            <td class="px-4 py-3 text-stone-700">{{ mov.stock_anterior }} -> {{ mov.stock_nuevo }}</td>
            <td class="px-4 py-3 text-stone-700">{{ mov.motivo || '-' }}</td>
            <td class="px-4 py-3 text-stone-700">{{ mov.referencia || '-' }}</td>
          </tr>
          <tr v-if="!movimientos.length && status !== 'pending'" class="border-t border-stone-200">
            <td colspan="8" class="px-4 py-4 text-center text-stone-500">No hay movimientos para los filtros seleccionados.</td>
          </tr>
        </tbody>
      </table>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-4 py-3 text-sm text-stone-600">
        <p>Total: {{ totalResults }} movimientos</p>
        <div class="flex items-center gap-2">
          <button type="button" class="button-soft" :disabled="page <= 1" @click="goPrev">Anterior</button>
          <span>Pagina {{ page }} de {{ totalPages }}</span>
          <button type="button" class="button-soft" :disabled="page >= totalPages" @click="goNext">Siguiente</button>
        </div>
      </div>
    </div>
  </section>
</template>
