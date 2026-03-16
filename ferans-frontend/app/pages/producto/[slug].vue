<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

const route = useRoute()
const cart = useCartStore()
const api = useFeransApi()

const { data: product, pending, error } = await useAsyncData(
  `product-${route.params.slug}`,
  () => api.getProductBySlug(String(route.params.slug))
)

const mapImage = (image: string | null) => image || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80'

const addToCart = () => {
  if (!product.value) {
    return
  }

  cart.addItem({
    id: String(product.value.id),
    productId: product.value.id,
    name: product.value.nombre,
    price: Number(product.value.precio),
    image: mapImage(product.value.imagen_principal)
  })
}
</script>

<template>
  <section v-if="pending" class="card-surface p-8 text-center">
    <h1 class="text-2xl font-black text-stone-900">Cargando producto...</h1>
  </section>

  <section v-else-if="product" class="grid gap-6 lg:grid-cols-2">
    <div class="card-surface overflow-hidden">
      <img :src="mapImage(product.imagen_principal)" :alt="product.nombre" class="h-full min-h-96 w-full object-cover" />
    </div>

    <article class="card-surface p-6">
      <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">{{ product.categoria?.nombre || 'Sin categoria' }} · {{ product.genero }}</p>
      <h1 class="mt-1 text-3xl font-black text-stone-900">{{ product.nombre }}</h1>
      <p class="mt-4 text-stone-700">{{ product.descripcion || 'Sin descripcion disponible.' }}</p>

      <dl class="mt-6 grid grid-cols-2 gap-3 text-sm">
        <div class="rounded-xl bg-stone-100 p-3">
          <dt class="text-stone-500">Presentacion</dt>
          <dd class="font-bold text-stone-900">{{ product.variantes?.[0]?.etiqueta || 'Base' }}</dd>
        </div>
        <div class="rounded-xl bg-stone-100 p-3">
          <dt class="text-stone-500">Stock</dt>
          <dd class="font-bold text-stone-900">{{ product.variantes?.[0]?.stock || 0 }}</dd>
        </div>
      </dl>

      <div class="mt-7 flex flex-wrap items-center gap-3">
        <p class="text-3xl font-black text-stone-900">L {{ Number(product.precio).toLocaleString('es-HN') }}</p>
        <button type="button" class="button-brand" @click="addToCart">Agregar al carrito</button>
        <NuxtLink to="/catalogo" class="button-soft">Volver al catalogo</NuxtLink>
      </div>
    </article>
  </section>

  <section v-else class="card-surface p-8">
    <h1 class="text-2xl font-black text-stone-900">Producto no encontrado</h1>
    <p v-if="error" class="mt-2 text-sm text-rose-700">{{ error.message }}</p>
    <NuxtLink to="/catalogo" class="button-brand mt-4">Regresar al catalogo</NuxtLink>
  </section>
</template>
