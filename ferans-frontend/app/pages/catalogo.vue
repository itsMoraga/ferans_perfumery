<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

const api = useFeransApi()
const selectedCategory = ref('Todas')
const search = ref('')

const queryParams = computed(() => {
  const params: Record<string, string> = {}

  if (search.value.trim()) {
    params.buscar = search.value.trim()
  }

  if (selectedCategory.value !== 'Todas') {
    params.categoria = selectedCategory.value.toLowerCase()
  }

  return params
})

const { data, pending, error, refresh } = await useAsyncData('catalog-products', () => api.getProducts(queryParams.value), {
  watch: [queryParams]
})

const categories = computed(() => ['Todas', 'Perfumes', 'Carteras', 'Camisas', 'Calzado', 'Accesorios'])
const products = computed(() => data.value?.results || [])

const cart = useCartStore()

const mapImage = (image: string | null) => image || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80'

const addToCart = (id: number) => {
  const item = products.value.find((product) => product.id === id)
  if (!item) {
    return
  }

  cart.addItem({
    id: String(item.id),
    productId: item.id,
    name: item.nombre,
    price: Number(item.precio),
    image: mapImage(item.imagen_principal)
  })
}
</script>

<template>
  <section class="space-y-6">
    <div class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Catalogo de productos</h1>
      <p class="mt-1 text-sm text-stone-600">Explora perfumes, carteras, camisas, calzado y accesorios.</p>

      <div class="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <input
          v-model="search"
          type="text"
          placeholder="Buscar por nombre..."
          class="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm outline-none ring-stone-300 focus:ring"
        />

        <div class="flex flex-wrap gap-2">
          <button
            v-for="category in categories"
            :key="category"
            type="button"
            class="rounded-xl border px-3 py-2 text-sm font-semibold transition"
            :class="selectedCategory === category ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'"
            @click="selectedCategory = category"
          >
            {{ category }}
          </button>
        </div>
      </div>
    </div>

    <div class="mb-3 flex items-center justify-between text-sm">
      <p v-if="pending" class="text-stone-600">Cargando productos...</p>
      <p v-else class="text-stone-600">{{ products.length }} productos encontrados</p>
      <button type="button" class="button-soft" @click="() => refresh()">Recargar</button>
    </div>

    <p v-if="error" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      No se pudo cargar el catalogo desde la API. Confirma que el backend este activo en localhost:4000.
    </p>

    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <article v-for="item in products" :key="item.id" class="card-surface overflow-hidden">
        <img :src="mapImage(item.imagen_principal)" :alt="item.nombre" class="h-56 w-full object-cover" />
        <div class="p-5">
          <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">{{ item.categoria?.nombre || 'Sin categoria' }} · {{ item.genero }}</p>
          <h2 class="mt-1 text-lg font-bold text-stone-900">{{ item.nombre }}</h2>
          <p class="mt-2 text-sm text-stone-600">{{ item.descripcion_corta || 'Sin descripcion corta' }}</p>
          <p class="mt-3 text-sm font-medium" :class="(item.variantes?.[0]?.stock || 0) <= 5 ? 'text-amber-700' : 'text-emerald-700'">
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
  </section>
</template>
