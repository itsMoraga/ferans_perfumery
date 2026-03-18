<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

const api = useFeransApi()
const cart = useCartStore()

// --- Filtros ---
const search = ref('')
const selectedCategory = ref('')   // slug de categoría, '' = todas
const selectedGenero = ref('')     // 'Hombre' | 'Mujer' | 'Unisex' | ''
const minPrecio = ref('')
const maxPrecio = ref('')
const page = ref(1)
const limit = 12

// Carga categorías desde la API
const { data: catData } = await useAsyncData('catalog-categories', () => api.getCategories())
const categories = computed(() => catData.value ?? [])

// Reinicia paginación al cambiar filtros
watch([search, selectedCategory, selectedGenero, minPrecio, maxPrecio], () => {
  page.value = 1
})

const queryParams = computed(() => {
  const p: Record<string, string | number> = { page: page.value, limit }
  if (search.value.trim())       p.buscar    = search.value.trim()
  if (selectedCategory.value)    p.categoria = selectedCategory.value
  if (selectedGenero.value)      p.genero    = selectedGenero.value
  if (minPrecio.value)           p.minPrecio = minPrecio.value
  if (maxPrecio.value)           p.maxPrecio = maxPrecio.value
  return p
})

const { data, pending, error } = await useAsyncData(
  'catalog-products',
  () => api.getProducts(queryParams.value),
  { watch: [queryParams] }
)

const products    = computed(() => data.value?.results ?? [])
const totalPages  = computed(() => data.value?.totalPages ?? 1)
const totalResults = computed(() => data.value?.totalResults ?? 0)

const limpiarFiltros = () => {
  search.value = ''
  selectedCategory.value = ''
  selectedGenero.value = ''
  minPrecio.value = ''
  maxPrecio.value = ''
  page.value = 1
}

const mapImage = (image: string | null) =>
  image || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80'

const addToCart = (id: number) => {
  const item = products.value.find((p) => p.id === id)
  if (!item) return
  cart.addItem({
    id: String(item.id),
    productId: item.id,
    name: item.nombre,
    price: Number(item.precio),
    image: mapImage(item.imagen_principal),
  })
}
</script>

<template>
  <section class="space-y-6">
    <!-- Encabezado + filtros -->
    <div class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Catálogo de productos</h1>
      <p class="mt-1 text-sm text-stone-600">Explora perfumes, carteras, camisas, calzado y accesorios.</p>

      <!-- Búsqueda -->
      <div class="mt-4">
        <input
          v-model="search"
          type="text"
          placeholder="Buscar por nombre..."
          class="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm outline-none ring-stone-300 focus:ring"
        />
      </div>

      <!-- Categorías -->
      <div class="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          class="rounded-xl border px-3 py-1.5 text-sm font-semibold transition"
          :class="!selectedCategory ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'"
          @click="selectedCategory = ''"
        >
          Todas
        </button>
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="rounded-xl border px-3 py-1.5 text-sm font-semibold transition"
          :class="selectedCategory === cat.slug ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'"
          @click="selectedCategory = cat.slug"
        >
          {{ cat.nombre }}
        </button>
      </div>

      <!-- Género + precio -->
      <div class="mt-3 flex flex-wrap items-end gap-3">
        <!-- Género -->
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Género</label>
          <div class="mt-1 flex gap-1">
            <button
              v-for="g in ['Todos', 'Hombre', 'Mujer', 'Unisex']"
              :key="g"
              type="button"
              class="rounded-lg border px-3 py-1 text-sm font-medium transition"
              :class="(g === 'Todos' ? !selectedGenero : selectedGenero === g) ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'"
              @click="selectedGenero = g === 'Todos' ? '' : g"
            >
              {{ g }}
            </button>
          </div>
        </div>

        <!-- Rango de precio -->
        <div class="flex items-end gap-2">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Precio mín. (L)</label>
            <input
              v-model="minPrecio"
              type="number"
              min="0"
              placeholder="0"
              class="mt-1 w-24 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Precio máx. (L)</label>
            <input
              v-model="maxPrecio"
              type="number"
              min="0"
              placeholder="∞"
              class="mt-1 w-24 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <!-- Limpiar -->
        <button type="button" class="button-soft" @click="limpiarFiltros">Limpiar filtros</button>
      </div>
    </div>

    <!-- Resultados y estado -->
    <div class="flex items-center justify-between text-sm">
      <p v-if="pending" class="text-stone-500">Cargando...</p>
      <p v-else class="text-stone-600">
        <span class="font-semibold text-stone-900">{{ totalResults }}</span> producto{{ totalResults !== 1 ? 's' : '' }} encontrado{{ totalResults !== 1 ? 's' : '' }}
      </p>
      <p v-if="totalPages > 1" class="text-stone-500">Página {{ page }} de {{ totalPages }}</p>
    </div>

    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      No se pudo cargar el catálogo. Confirma que el backend esté activo en localhost:4000.
    </p>

    <!-- Grilla de productos -->
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <article v-for="item in products" :key="item.id" class="card-surface overflow-hidden">
        <img :src="mapImage(item.imagen_principal)" :alt="item.nombre" class="h-56 w-full object-cover" />
        <div class="p-5">
          <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">
            {{ item.categoria?.nombre || 'Sin categoría' }} · {{ item.genero }}
          </p>
          <h2 class="mt-1 text-lg font-bold text-stone-900">{{ item.nombre }}</h2>
          <p class="mt-2 text-sm text-stone-600">{{ item.descripcion_corta || '' }}</p>
          <p class="mt-3 text-sm font-medium" :class="(item.variantes?.[0]?.stock ?? 0) <= 5 ? 'text-amber-700' : 'text-emerald-700'">
            Stock: {{ item.variantes?.[0]?.stock ?? 0 }}
          </p>
          <div class="mt-4 flex items-center justify-between gap-3">
            <span class="text-lg font-black text-stone-900">L {{ Number(item.precio).toLocaleString('es-HN') }}</span>
            <div class="flex items-center gap-2">
              <NuxtLink :to="`/producto/${item.slug}`" class="button-soft">Detalle</NuxtLink>
              <button type="button" class="button-brand" @click="addToCart(item.id)">Agregar</button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- Paginación -->
    <div v-if="totalPages > 1" class="flex items-center justify-center gap-2">
      <button
        type="button"
        class="button-soft"
        :disabled="page <= 1"
        @click="page--"
      >
        ← Anterior
      </button>

      <button
        v-for="p in totalPages"
        :key="p"
        type="button"
        class="h-9 w-9 rounded-lg border text-sm font-semibold transition"
        :class="p === page ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'"
        @click="page = p"
      >
        {{ p }}
      </button>

      <button
        type="button"
        class="button-soft"
        :disabled="page >= totalPages"
        @click="page++"
      >
        Siguiente →
      </button>
    </div>
  </section>
</template>

