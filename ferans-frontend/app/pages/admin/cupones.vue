<script setup lang="ts">
definePageMeta({ layout: 'admin', ssr: false })
import { useAdminAuth } from '~/composables/useAdminAuth'

const router = useRouter()
const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await navigateTo('/admin/login', { replace: true })
}

interface Cupon {
  id: number
  codigo: string
  tipo: 'porcentaje' | 'monto_fijo'
  valor: string | number
  activo: boolean
  fecha_expiracion: string | null
  limite_usos: number | null
  usos_actuales: number
  createdAt: string
}

const { data: cuponesData, refresh } = await useAsyncData('admin-cupones', () =>
  auth.authFetch<Cupon[]>('/cupones')
)

const cupones = computed(() => cuponesData.value ?? [])

// Formulario de creación
const form = reactive({
  codigo: '',
  tipo: 'porcentaje' as 'porcentaje' | 'monto_fijo',
  valor: '' as string | number,
  fecha_expiracion: '',
  limite_usos: '' as string | number,
})
const formError = ref('')
const formSuccess = ref('')
const submitting = ref(false)

const crearCupon = async () => {
  formError.value = ''
  formSuccess.value = ''
  if (!form.codigo.trim() || !form.valor) {
    formError.value = 'Código y valor son obligatorios.'
    return
  }
  submitting.value = true
  try {
    await auth.authFetch('/cupones', {
      method: 'POST',
      body: {
        codigo: form.codigo.trim().toUpperCase(),
        tipo: form.tipo,
        valor: Number(form.valor),
        fecha_expiracion: form.fecha_expiracion || null,
        limite_usos: form.limite_usos ? Number(form.limite_usos) : null,
      },
    })
    formSuccess.value = `Cupón ${form.codigo.toUpperCase()} creado correctamente.`
    form.codigo = ''
    form.valor = ''
    form.fecha_expiracion = ''
    form.limite_usos = ''
    await refresh()
  } catch (e: any) {
    formError.value = e?.data?.message ?? 'Error al crear el cupón.'
  } finally {
    submitting.value = false
  }
}

const desactivando = ref<number | null>(null)
const desactivarCupon = async (codigo: string, id: number) => {
  if (!confirm(`¿Desactivar el cupón ${codigo}?`)) return
  desactivando.value = id
  try {
    await auth.authFetch(`/cupones/${codigo}/desactivar`, { method: 'PATCH' })
    await refresh()
  } finally {
    desactivando.value = null
  }
}
</script>

<template>
  <section class="space-y-6">
    <header class="card-surface p-5">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-black text-stone-900">Cupones de descuento</h1>
          <p class="mt-1 text-sm text-stone-600">Crea y administra los cupones del sitio.</p>
        </div>
        <NuxtLink to="/admin" class="button-soft">← Volver</NuxtLink>
      </div>
    </header>

    <!-- Formulario de creación -->
    <article class="card-surface p-5">
      <h2 class="text-base font-bold text-stone-900">Nuevo cupón</h2>
      <form class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" @submit.prevent="crearCupon">
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Código</label>
          <input
            v-model="form.codigo"
            type="text"
            maxlength="30"
            placeholder="ej. VERANO20"
            class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm uppercase"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Tipo</label>
          <select v-model="form.tipo" class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm">
            <option value="porcentaje">Porcentaje (%)</option>
            <option value="monto_fijo">Monto fijo (L)</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Valor {{ form.tipo === 'porcentaje' ? '(%)' : '(L)' }}
          </label>
          <input
            v-model="form.valor"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="ej. 15"
            class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Fecha expiración <span class="text-stone-400">(opcional)</span>
          </label>
          <input
            v-model="form.fecha_expiracion"
            type="date"
            class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Límite de usos <span class="text-stone-400">(opcional)</span>
          </label>
          <input
            v-model="form.limite_usos"
            type="number"
            min="1"
            placeholder="Sin límite"
            class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div class="flex items-end">
          <button type="submit" class="button-brand w-full" :disabled="submitting">
            {{ submitting ? 'Creando...' : 'Crear cupón' }}
          </button>
        </div>
      </form>
      <p v-if="formError" class="mt-3 text-sm text-rose-600">{{ formError }}</p>
      <p v-if="formSuccess" class="mt-3 text-sm text-emerald-700">{{ formSuccess }}</p>
    </article>

    <!-- Lista de cupones -->
    <article class="card-surface p-5">
      <h2 class="text-base font-bold text-stone-900">Cupones registrados</h2>
      <div class="mt-4 overflow-x-auto">
        <table v-if="cupones.length" class="w-full text-sm">
          <thead>
            <tr class="border-b border-stone-200 text-left text-xs font-semibold uppercase tracking-wide text-stone-500">
              <th class="pb-2 pr-4">Código</th>
              <th class="pb-2 pr-4">Tipo</th>
              <th class="pb-2 pr-4">Valor</th>
              <th class="pb-2 pr-4">Estado</th>
              <th class="pb-2 pr-4">Usos</th>
              <th class="pb-2 pr-4">Expiración</th>
              <th class="pb-2"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in cupones" :key="c.id" class="border-b border-stone-100">
              <td class="py-2 pr-4 font-mono font-bold text-stone-900">{{ c.codigo }}</td>
              <td class="py-2 pr-4 capitalize text-stone-600">
                {{ c.tipo === 'porcentaje' ? 'Porcentaje' : 'Monto fijo' }}
              </td>
              <td class="py-2 pr-4 text-stone-900">
                {{ c.tipo === 'porcentaje' ? `${c.valor}%` : `L ${Number(c.valor).toLocaleString('es-HN')}` }}
              </td>
              <td class="py-2 pr-4">
                <span
                  class="rounded-full px-2 py-0.5 text-xs font-semibold"
                  :class="c.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-500'"
                >
                  {{ c.activo ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td class="py-2 pr-4 text-stone-600">
                {{ c.usos_actuales }}{{ c.limite_usos ? ` / ${c.limite_usos}` : '' }}
              </td>
              <td class="py-2 pr-4 text-stone-600">
                {{ c.fecha_expiracion ?? '—' }}
              </td>
              <td class="py-2">
                <button
                  v-if="c.activo"
                  type="button"
                  class="text-xs font-semibold text-rose-600 disabled:opacity-40"
                  :disabled="desactivando === c.id"
                  @click="desactivarCupon(c.codigo, c.id)"
                >
                  {{ desactivando === c.id ? '...' : 'Desactivar' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="text-sm text-stone-500">No hay cupones aún.</p>
      </div>
    </article>
  </section>
</template>
