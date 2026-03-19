<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'

const api = useFeransApi()
const { data, error } = await useAsyncData('featured-products', () => api.getProducts({ destacado: true, limit: 6 }))

const featured = computed(() => (data.value?.results || []).slice(0, 6))

const mapImage = (image: string | null) =>
  image || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80'

const categorias = [
  { label: 'Para Él', genero: 'Hombre', emoji: '👔', desc: 'Fragancias masculinas' },
  { label: 'Para Ella', genero: 'Mujer', emoji: '🌸', desc: 'Fragancias femeninas' },
  { label: 'Unisex', genero: 'Unisex', emoji: '✨', desc: 'Para todos' },
]

const beneficios = [
  { icono: '🚚', titulo: 'Envío a todo Honduras', desc: 'Entrega rápida y segura en todo el país.' },
  { icono: '💬', titulo: 'Atención por WhatsApp', desc: 'Respuesta inmediata. Pedidos directos.' },
  { icono: '🔄', titulo: 'Contra entrega', desc: 'Paga cuando recibas tu pedido.' },
  { icono: '✨', titulo: '100% originales', desc: 'Fragancias auténticas garantizadas.' },
]
</script>

<template>
  <!-- Hero -->
  <section class="-mx-4 -mt-8 sm:-mx-6 lg:-mx-8 relative overflow-hidden">
    <div class="relative min-h-[520px] flex items-center bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900">
      <div class="absolute inset-0 overflow-hidden">
        <div class="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl"></div>
        <div class="absolute -bottom-20 -left-10 w-80 h-80 rounded-full bg-amber-700/10 blur-3xl"></div>
      </div>
      <div class="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div class="max-w-2xl">
          <span class="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-widest mb-6">
            Colección 2026
          </span>
          <h1 class="text-4xl sm:text-6xl font-black text-white leading-tight">
            Esencia que
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-600"> te define</span>
          </h1>
          <p class="mt-5 text-lg text-stone-300 max-w-xl">
            Perfumes auténticos para quienes saben lo que quieren. Envíos a todo Honduras.
          </p>
          <div class="mt-8 flex flex-wrap gap-4">
            <NuxtLink to="/catalogo" class="btn btn-secondary btn-lg font-bold">
              Explorar catálogo
            </NuxtLink>
            <a href="https://wa.me/50499661903" target="_blank" rel="noopener noreferrer"
              class="btn btn-outline btn-lg text-white border-white/30 hover:bg-white/10 hover:border-white/50">
              💬 Pedir por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Categorías rápidas -->
  <section class="mt-14">
    <div class="flex items-end justify-between mb-6">
      <h2 class="text-2xl font-black">Compra por categoría</h2>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <NuxtLink
        v-for="cat in categorias"
        :key="cat.genero"
        :to="`/catalogo?genero=${cat.genero}`"
        class="group relative overflow-hidden rounded-2xl border border-base-300 bg-base-200 p-8 text-center hover:border-secondary hover:bg-secondary/5 transition-all"
      >
        <div class="text-5xl mb-3">{{ cat.emoji }}</div>
        <h3 class="font-black text-xl text-base-content">{{ cat.label }}</h3>
        <p class="text-sm text-base-content/60 mt-1">{{ cat.desc }}</p>
        <span class="mt-4 inline-block text-xs font-bold text-secondary group-hover:underline">Ver todos →</span>
      </NuxtLink>
    </div>
  </section>

  <!-- Productos destacados -->
  <section class="mt-16">
    <div class="flex items-end justify-between mb-8">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest text-secondary mb-1">Lo más popular</p>
        <h2 class="text-3xl font-black">Destacados de la semana</h2>
      </div>
      <NuxtLink to="/catalogo" class="btn btn-ghost btn-sm font-medium">Ver todo →</NuxtLink>
    </div>

    <div v-if="error" class="alert alert-warning mb-6 text-sm">
      No se pudieron cargar los destacados. Verifica que el backend esté encendido.
    </div>

    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="item in featured"
        :key="item.id"
        class="card bg-base-100 border border-base-300 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
      >
        <figure class="overflow-hidden h-56 relative">
          <img
            :src="mapImage(item.imagen_principal)"
            :alt="item.nombre"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div v-if="item.destacado" class="absolute top-2 left-2">
            <span class="badge badge-secondary text-xs font-bold">Destacado</span>
          </div>
        </figure>
        <div class="card-body p-5">
          <div class="flex items-center gap-2 mb-1">
            <span class="badge badge-ghost badge-sm text-xs">{{ item.categoria?.nombre || 'Sin categoría' }}</span>
            <span class="badge badge-ghost badge-sm text-xs">{{ item.genero }}</span>
          </div>
          <h3 class="card-title text-base font-bold leading-snug">{{ item.nombre }}</h3>
          <div class="card-actions justify-between items-center mt-4">
            <span class="text-xl font-black">L {{ Number(item.precio).toLocaleString('es-HN') }}</span>
            <NuxtLink :to="`/producto/${item.slug}`" class="btn btn-primary btn-sm">Ver detalle</NuxtLink>
          </div>
        </div>
      </article>
    </div>

    <div class="text-center mt-8">
      <NuxtLink to="/catalogo" class="btn btn-outline btn-wide">Ver catálogo completo</NuxtLink>
    </div>
  </section>

  <!-- Beneficios -->
  <section class="mt-16">
    <div class="rounded-2xl bg-base-200 border border-base-300 p-8">
      <h2 class="text-2xl font-black text-center mb-8">¿Por qué comprar en Ferans?</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div v-for="b in beneficios" :key="b.titulo" class="text-center">
          <div class="text-4xl mb-3">{{ b.icono }}</div>
          <h3 class="font-bold text-base-content">{{ b.titulo }}</h3>
          <p class="text-sm text-base-content/60 mt-1">{{ b.desc }}</p>
        </div>
      </div>
    </div>
  </section>

  <!-- CTA WhatsApp -->
  <section class="mt-12 mb-4 text-center">
    <div class="rounded-2xl bg-gradient-to-r from-green-600 to-green-700 p-8 text-white">
      <h2 class="text-2xl font-black mb-2">¿Tienes alguna duda?</h2>
      <p class="text-green-100 mb-6">Escríbenos directamente por WhatsApp y te respondemos de inmediato.</p>
      <a href="https://wa.me/50499661903?text=Hola!%20Me%20interesa%20un%20perfume" target="_blank" rel="noopener noreferrer"
        class="btn btn-lg bg-white text-green-700 hover:bg-green-50 font-bold gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        Chatear por WhatsApp
      </a>
    </div>
  </section>
</template>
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
