<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'

const api = useFeransApi()
const { data, error } = await useAsyncData('featured-products', () => api.getProducts({ destacado: true, limit: 6 }))

const featured = computed(() => (data.value?.results || []).slice(0, 3))

const mapImage = (image: string | null) => {
  if (image) {
    return image
  }

  return 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1200&q=80'
}
</script>

<template>
  <section class="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
    <div class="card-surface overflow-hidden p-7 sm:p-10">
      <p class="mb-3 inline-flex rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
        Tienda Hondurena
      </p>
      <h1 class="text-3xl font-black leading-tight text-stone-900 sm:text-5xl">
        Perfumes, moda y accesorios con estilo FERANS
      </h1>
      <p class="mt-4 max-w-xl text-stone-700">
        Catalogo digital para vender mejor y atender rapido por WhatsApp, transferencia o contra entrega.
      </p>
      <div class="mt-6 flex flex-wrap gap-3">
        <NuxtLink to="/catalogo" class="button-brand">Explorar catalogo</NuxtLink>
        <NuxtLink to="/admin" class="button-soft">Ver panel admin</NuxtLink>
      </div>
    </div>

    <div class="card-surface p-6">
      <h2 class="text-lg font-bold text-stone-900">Categorias principales</h2>
      <ul class="mt-4 space-y-2 text-sm text-stone-700">
        <li>Perfumes para hombre, mujer y unisex</li>
        <li>Carteras y accesorios para uso diario</li>
        <li>Camisas y calzado de temporada</li>
      </ul>
      <NuxtLink to="/catalogo" class="button-soft mt-5 w-full">Ir al catalogo</NuxtLink>
    </div>
  </section>

  <section class="mt-10">
    <div class="mb-5 flex items-center justify-between">
      <h2 class="text-2xl font-black text-stone-900">Destacados de la semana</h2>
      <NuxtLink to="/catalogo" class="text-sm font-semibold text-stone-700 hover:text-stone-900">Ver todo</NuxtLink>
    </div>

    <p v-if="error" class="mb-4 text-sm font-semibold text-amber-700">
      No se pudieron cargar destacados desde la API. Verifica que el backend este encendido.
    </p>

    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <article v-for="item in featured" :key="item.id" class="card-surface overflow-hidden">
        <img :src="mapImage(item.imagen_principal)" :alt="item.nombre" class="h-56 w-full object-cover" />
        <div class="p-5">
          <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">{{ item.categoria?.nombre || 'Sin categoria' }} · {{ item.genero }}</p>
          <h3 class="mt-1 text-lg font-bold text-stone-900">{{ item.nombre }}</h3>
          <p class="mt-2 text-sm text-stone-600">{{ item.descripcion_corta || 'Producto destacado de temporada' }}</p>
          <div class="mt-4 flex items-center justify-between">
            <span class="text-lg font-black text-stone-900">L {{ Number(item.precio).toLocaleString('es-HN') }}</span>
            <NuxtLink :to="`/producto/${item.slug}`" class="button-brand">Ver detalle</NuxtLink>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
