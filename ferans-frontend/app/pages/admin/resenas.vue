<script setup lang="ts">
definePageMeta({ layout: 'admin', ssr: false })
import { useAdminAuth } from '~/composables/useAdminAuth'

const router = useRouter()
const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await navigateTo('/admin/login', { replace: true })
}

interface ResenaAdmin {
  id: number
  autor: string
  calificacion: number
  comentario: string | null
  aprobada: boolean
  createdAt: string
  producto: { id: number; nombre: string; slug: string }
}

const { data, refresh } = await useAsyncData('admin-resenas', () =>
  auth.authFetch<ResenaAdmin[]>('/resenas/admin')
)

const resenas = computed(() => data.value ?? [])
const pendientes = computed(() => resenas.value.filter((r) => !r.aprobada))
const aprobadas = computed(() => resenas.value.filter((r) => r.aprobada))

const procesando = ref<number | null>(null)

const aprobar = async (id: number) => {
  procesando.value = id
  try {
    await auth.authFetch(`/resenas/${id}/aprobar`, { method: 'PATCH' })
    await refresh()
  } finally {
    procesando.value = null
  }
}

const eliminar = async (id: number, autor: string) => {
  if (!confirm(`¿Eliminar la reseña de ${autor}?`)) return
  procesando.value = id
  try {
    await auth.authFetch(`/resenas/${id}`, { method: 'DELETE' })
    await refresh()
  } finally {
    procesando.value = null
  }
}
</script>

<template>
  <section class="space-y-6">
    <header class="card-surface p-5">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-black text-stone-900">Moderación de reseñas</h1>
          <p class="mt-1 text-sm text-stone-600">Aprueba o elimina las reseñas enviadas por clientes.</p>
        </div>
        <NuxtLink to="/admin" class="button-soft">← Volver</NuxtLink>
      </div>
    </header>

    <!-- Pendientes -->
    <article class="card-surface p-5">
      <h2 class="text-base font-bold text-stone-900">
        Pendientes de aprobación
        <span class="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">{{ pendientes.length }}</span>
      </h2>

      <div v-if="pendientes.length" class="mt-4 space-y-3">
        <div v-for="r in pendientes" :key="r.id" class="rounded-xl border border-stone-200 p-4">
          <div class="flex items-start justify-between gap-4">
            <div class="flex-1">
              <p class="font-semibold text-stone-900">{{ r.autor }} — <span class="text-amber-500">{{ '★'.repeat(r.calificacion) }}{{ '☆'.repeat(5 - r.calificacion) }}</span></p>
              <p class="mt-0.5 text-xs text-stone-500">
                Producto: <NuxtLink :to="`/producto/${r.producto.slug}`" class="underline">{{ r.producto.nombre }}</NuxtLink>
                · {{ new Date(r.createdAt).toLocaleDateString('es-HN') }}
              </p>
              <p v-if="r.comentario" class="mt-2 text-sm text-stone-600">{{ r.comentario }}</p>
            </div>
            <div class="flex gap-2">
              <button type="button" class="button-brand text-xs" :disabled="procesando === r.id" @click="aprobar(r.id)">
                {{ procesando === r.id ? '...' : 'Aprobar' }}
              </button>
              <button type="button" class="button-soft text-xs text-rose-600" :disabled="procesando === r.id" @click="eliminar(r.id, r.autor)">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="mt-3 text-sm text-stone-500">No hay reseñas pendientes.</p>
    </article>

    <!-- Aprobadas -->
    <article class="card-surface p-5">
      <h2 class="text-base font-bold text-stone-900">
        Aprobadas
        <span class="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">{{ aprobadas.length }}</span>
      </h2>

      <div v-if="aprobadas.length" class="mt-4 overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-stone-200 text-left text-xs font-semibold uppercase tracking-wide text-stone-500">
              <th class="pb-2 pr-4">Autor</th>
              <th class="pb-2 pr-4">Producto</th>
              <th class="pb-2 pr-4">Calificación</th>
              <th class="pb-2 pr-4">Comentario</th>
              <th class="pb-2"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in aprobadas" :key="r.id" class="border-b border-stone-100">
              <td class="py-2 pr-4 font-medium text-stone-900">{{ r.autor }}</td>
              <td class="py-2 pr-4 text-stone-600">{{ r.producto.nombre }}</td>
              <td class="py-2 pr-4 text-amber-500">{{ '★'.repeat(r.calificacion) }}{{ '☆'.repeat(5 - r.calificacion) }}</td>
              <td class="py-2 pr-4 text-stone-600">{{ r.comentario || '—' }}</td>
              <td class="py-2">
                <button type="button" class="text-xs font-semibold text-rose-600 disabled:opacity-40"
                  :disabled="procesando === r.id" @click="eliminar(r.id, r.autor)">
                  {{ procesando === r.id ? '...' : 'Eliminar' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="mt-3 text-sm text-stone-500">No hay reseñas aprobadas aún.</p>
    </article>
  </section>
</template>
