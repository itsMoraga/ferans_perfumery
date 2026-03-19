<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

const api = useFeransApi()
const cart = useCartStore()
const route = useRoute()

const search = ref(route.query.buscar ? String(route.query.buscar) : '')
const selectedCategory = ref(route.query.categoria ? String(route.query.categoria) : '')
const selectedGenero = ref(route.query.genero ? String(route.query.genero) : '')
const minPrecio = ref('')
const maxPrecio = ref('')
const sortOrder = ref('')
const page = ref(1)
const limit = 12
const filtersOpen = ref(false)

const { data: catData } = await useAsyncData('catalog-categories', () => api.getCategories())
const categories = computed(() => catData.value ?? [])

watch([search, selectedCategory, selectedGenero, minPrecio, maxPrecio, sortOrder], () => { page.value = 1 })

const queryParams = computed(() => {
  const p: Record<string, string | number> = { page: page.value, limit }
  if (search.value.trim())    p.buscar    = search.value.trim()
  if (selectedCategory.value) p.categoria = selectedCategory.value
  if (selectedGenero.value)   p.genero    = selectedGenero.value
  if (minPrecio.value)        p.minPrecio = minPrecio.value
  if (maxPrecio.value)        p.maxPrecio = maxPrecio.value
  if (sortOrder.value)        p.ordenar   = sortOrder.value
  return p
})

const { data, pending, error } = await useAsyncData(
  'catalog-products',
  () => api.getProducts(queryParams.value),
  { watch: [queryParams] }
)

const products     = computed(() => data.value?.results ?? [])
const totalPages   = computed(() => data.value?.totalPages ?? 1)
const totalResults = computed(() => data.value?.totalResults ?? 0)
const hasFilters   = computed(() =>
  !!(search.value || selectedCategory.value || selectedGenero.value || minPrecio.value || maxPrecio.value)
)

const limpiarFiltros = () => {
  search.value = ''
  selectedCategory.value = ''
  selectedGenero.value = ''
  minPrecio.value = ''
  maxPrecio.value = ''
  page.value = 1
}

const mapImage = (image: string | null) =>
  image || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80'

const addedId = ref<number | null>(null)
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
  addedId.value = id
  setTimeout(() => { addedId.value = null }, 1500)
}
</script>

<template>
  <div>
    <!-- Breadcrumbs -->
    <div class="text-sm breadcrumbs mb-4 text-base-content/50">
      <ul>
        <li><NuxtLink to="/">Inicio</NuxtLink></li>
        <li>Catálogo</li>
      </ul>
    </div>

    <!-- Header -->
    <div class="mb-6 flex items-end justify-between">
      <div>
        <h1 class="text-3xl font-black text-base-content">Catálogo</h1>
        <p class="text-base-content/60 mt-1">Perfumes, moda y accesorios.</p>
      </div>
      <!-- Filtros mobile toggle -->
      <button class="btn btn-outline btn-sm lg:hidden gap-2" @click="filtersOpen = !filtersOpen">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
        </svg>
        Filtros
        <span v-if="hasFilters" class="badge badge-primary badge-xs"></span>
      </button>
    </div>

    <div class="flex gap-8">
      <!-- ── Sidebar filtros ── -->
      <aside
        class="shrink-0 space-y-5"
        :class="filtersOpen ? 'block w-full mb-6 lg:mb-0' : 'hidden lg:block lg:w-52'"
      >
        <!-- Búsqueda -->
        <div class="form-control">
          <label class="label pb-1"><span class="label-text text-xs font-bold uppercase tracking-widest text-base-content/50">Buscar</span></label>
          <input v-model="search" type="text" placeholder="Nombre..." class="input input-bordered input-sm w-full" />
        </div>

        <!-- Categorías -->
        <div>
          <label class="label pb-1"><span class="label-text text-xs font-bold uppercase tracking-widest text-base-content/50">Categoría</span></label>
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              class="btn btn-xs"
              :class="!selectedCategory ? 'btn-primary' : 'btn-ghost border border-base-300'"
              @click="selectedCategory = ''"
            >Todas</button>
            <button
              v-for="cat in categories" :key="cat.id"
              type="button"
              class="btn btn-xs"
              :class="selectedCategory === cat.slug ? 'btn-primary' : 'btn-ghost border border-base-300'"
              @click="selectedCategory = cat.slug"
            >{{ cat.nombre }}</button>
          </div>
        </div>

        <!-- Género -->
        <div>
          <label class="label pb-1"><span class="label-text text-xs font-bold uppercase tracking-widest text-base-content/50">Género</span></label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="g in ['Todos', 'Hombre', 'Mujer', 'Unisex']" :key="g"
              type="button"
              class="btn btn-xs"
              :class="(g === 'Todos' ? !selectedGenero : selectedGenero === g) ? 'btn-primary' : 'btn-ghost border border-base-300'"
              @click="selectedGenero = g === 'Todos' ? '' : g"
            >{{ g }}</button>
          </div>
        </div>

        <!-- Rango de precio -->
        <div>
          <label class="label pb-1"><span class="label-text text-xs font-bold uppercase tracking-widest text-base-content/50">Precio (L)</span></label>
          <div class="flex gap-2">
            <input v-model="minPrecio" type="number" min="0" placeholder="Mín" class="input input-bordered input-sm w-full" />
            <input v-model="maxPrecio" type="number" min="0" placeholder="Máx" class="input input-bordered input-sm w-full" />
          </div>
        </div>

        <button v-if="hasFilters" type="button" class="btn btn-ghost btn-sm text-error w-full" @click="limpiarFiltros">
          Limpiar filtros
        </button>
      </aside>

      <!-- ── Grid de productos ── -->
      <div class="flex-1 min-w-0">
        <!-- Barra de resultados -->
        <div class="flex items-center justify-between mb-4 text-sm">
          <p class="text-base-content/60">
            <span v-if="pending">Cargando...</span>
            <span v-else>
              <strong class="text-base-content">{{ totalResults }}</strong>
              producto{{ totalResults !== 1 ? 's' : '' }}
            </span>
          </p>
          <p v-if="totalPages > 1" class="text-base-content/50">Página {{ page }} / {{ totalPages }}</p>
        </div>

        <div v-if="error" class="alert alert-error mb-4 text-sm">
          No se pudo cargar el catálogo. Verifica que el backend esté activo.
        </div>

        <!-- Grid -->
        <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="item in products" :key="item.id"
            class="card bg-base-100 border border-base-300 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
          >
            <figure class="overflow-hidden h-52">
              <NuxtLink :to="`/producto/${item.slug}`" class="block w-full h-full">
                <img
                  :src="mapImage(item.imagen_principal)"
                  :alt="item.nombre"
                  class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </NuxtLink>
            </figure>
            <div class="card-body p-4">
              <div class="flex gap-1.5 flex-wrap mb-1">
                <span class="badge badge-ghost badge-sm">{{ item.categoria?.nombre || 'Sin categoría' }}</span>
                <span class="badge badge-ghost badge-sm">{{ item.genero }}</span>
                <span
                  v-if="(item.variantes?.[0]?.stock ?? 0) === 0"
                  class="badge badge-error badge-sm"
                >Agotado</span>
                <span
                  v-else-if="(item.variantes?.[0]?.stock ?? 0) <= 5"
                  class="badge badge-warning badge-sm"
                >Últimas unidades</span>
              </div>
              <h2 class="card-title text-sm font-bold leading-snug line-clamp-2">{{ item.nombre }}</h2>
              <p v-if="item.descripcion_corta" class="text-xs text-base-content/60 line-clamp-2 mt-0.5">
                {{ item.descripcion_corta }}
              </p>
              <div class="card-actions justify-between items-center mt-3">
                <span class="text-lg font-black text-base-content">
                  L {{ Number(item.precio).toLocaleString('es-HN') }}
                </span>
                <div class="flex gap-2">
                  <NuxtLink :to="`/producto/${item.slug}`" class="btn btn-ghost btn-sm">Ver</NuxtLink>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    :class="{ 'btn-success': addedId === item.id }"
                    @click="addToCart(item.id)"
                  >
                    {{ addedId === item.id ? '✓ Agregado' : 'Agregar' }}
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>

        <!-- Vacío -->
        <div v-if="!pending && products.length === 0" class="text-center py-20">
          <p class="text-4xl mb-4">🔍</p>
          <p class="font-semibold text-base-content">No se encontraron productos</p>
          <p class="text-sm text-base-content/50 mt-1">Prueba con otros filtros</p>
          <button class="btn btn-ghost btn-sm mt-4" @click="limpiarFiltros">Limpiar filtros</button>
        </div>

        <!-- Paginación -->
        <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 mt-8">
          <button class="btn btn-sm btn-ghost" :disabled="page <= 1" @click="page--">← Anterior</button>
          <button
            v-for="p in totalPages" :key="p"
            class="btn btn-sm"
            :class="p === page ? 'btn-primary' : 'btn-ghost'"
            @click="page = p"
          >{{ p }}</button>
          <button class="btn btn-sm btn-ghost" :disabled="page >= totalPages" @click="page++">Siguiente →</button>
        </div>
      </div>
    </div>
  </div>
</template>
