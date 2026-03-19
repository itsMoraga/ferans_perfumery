<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'

const api = useFeransApi()
const { data, error } = await useAsyncData('featured-products', () => api.getProducts({ destacado: true, limit: 6 }))

const featured = computed(() => (data.value?.results || []).slice(0, 3))

const mapImage = (image: string | null) =>
  image || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80'
</script>

<template>
  <!-- Hero -->
  <section class="-mx-4 -mt-10 sm:-mx-6 lg:-mx-8 relative overflow-hidden">
    <div class="relative min-h-[520px] flex items-center bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900">
      <!-- Fondo decorativo -->
      <div class="absolute inset-0 overflow-hidden">
        <div class="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl"></div>
        <div class="absolute -bottom-20 -left-10 w-80 h-80 rounded-full bg-amber-700/10 blur-3xl"></div>
      </div>

      <div class="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div class="max-w-2xl">
          <span class="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-widest mb-6">
            Nueva colección 2026
          </span>
          <h1 class="text-4xl sm:text-6xl font-black text-white leading-tight">
            Esencia que
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-600">
              te define
            </span>
          </h1>
          <p class="mt-5 text-lg text-stone-300 max-w-xl">
            Perfumes, moda y accesorios para quienes saben lo que quieren.
            Envíos a todo Honduras.
          </p>
          <div class="mt-8 flex flex-wrap gap-4">
            <NuxtLink to="/catalogo" class="btn btn-secondary btn-lg font-bold">
              Explorar catálogo
            </NuxtLink>
            <NuxtLink to="/mis-pedidos" class="btn btn-outline btn-lg text-white border-white/30 hover:bg-white/10 hover:border-white/50">
              Mis pedidos
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Propuesta de valor -->
  <section class="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
    <div class="p-6 rounded-2xl bg-base-200 border border-base-300">
      <div class="text-3xl mb-3">🚀</div>
      <h3 class="font-bold text-base-content">Envío rápido</h3>
      <p class="text-sm text-base-content/60 mt-1">Entrega en todo Honduras</p>
    </div>
    <div class="p-6 rounded-2xl bg-base-200 border border-base-300">
      <div class="text-3xl mb-3">💳</div>
      <h3 class="font-bold text-base-content">Múltiples formas de pago</h3>
      <p class="text-sm text-base-content/60 mt-1">WhatsApp, transferencia, PayPal</p>
    </div>
    <div class="p-6 rounded-2xl bg-base-200 border border-base-300">
      <div class="text-3xl mb-3">✨</div>
      <h3 class="font-bold text-base-content">Productos originales</h3>
      <p class="text-sm text-base-content/60 mt-1">Calidad garantizada</p>
    </div>
  </section>

  <!-- Productos destacados -->
  <section class="mt-16">
    <div class="flex items-end justify-between mb-8">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest text-secondary mb-1">Lo más popular</p>
        <h2 class="text-3xl font-black text-base-content">Destacados de la semana</h2>
      </div>
      <NuxtLink to="/catalogo" class="btn btn-ghost btn-sm font-medium">
        Ver todo →
      </NuxtLink>
    </div>

    <p v-if="error" class="alert alert-warning mb-6 text-sm">
      No se pudieron cargar los destacados. Verifica que el backend esté encendido.
    </p>

    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="item in featured"
        :key="item.id"
        class="card bg-base-100 border border-base-300 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
      >
        <figure class="overflow-hidden h-56">
          <img
            :src="mapImage(item.imagen_principal)"
            :alt="item.nombre"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </figure>
        <div class="card-body p-5">
          <div class="flex items-center gap-2 mb-1">
            <span class="badge badge-ghost badge-sm text-xs">{{ item.categoria?.nombre || 'Sin categoría' }}</span>
            <span class="badge badge-ghost badge-sm text-xs">{{ item.genero }}</span>
          </div>
          <h3 class="card-title text-base font-bold text-base-content leading-snug">
            {{ item.nombre }}
          </h3>
          <p class="text-sm text-base-content/60 line-clamp-2">
            {{ item.descripcion_corta || 'Producto destacado de temporada' }}
          </p>
          <div class="card-actions justify-between items-center mt-4">
            <span class="text-xl font-black text-base-content">
              L {{ Number(item.precio).toLocaleString('es-HN') }}
            </span>
            <NuxtLink :to="`/producto/${item.slug}`" class="btn btn-primary btn-sm">
              Ver detalle
            </NuxtLink>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
