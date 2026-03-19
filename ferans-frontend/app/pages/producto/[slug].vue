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

const mapImage = (image: string | null) =>
  image || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80'

const qty = ref(1)
const added = ref(false)
const stockError = ref('')

const stockDisponible = computed(() => product.value?.variantes?.[0]?.stock ?? 0)

const addToCart_new = () => {
  stockError.value = ''
  if (!product.value) return
  const stock = stockDisponible.value
  if (stock === 0) { stockError.value = 'Producto agotado'; return }
  if (qty.value > stock) { stockError.value = `Solo hay ${stock} unidad${stock !== 1 ? 'es' : ''} disponible${stock !== 1 ? 's' : ''}`; return }

  const itemId = String(product.value.id)
  const existingQty = cart.lines.find((l) => l.id === itemId)?.quantity ?? 0
  if (existingQty + qty.value > stock) {
    stockError.value = `Solo puedes agregar ${stock - existingQty} más (total en carrito: ${existingQty})`
    return
  }

  const result = cart.addItem({
    id: itemId,
    productId: product.value.id,
    name: product.value.nombre,
    price: Number(product.value.precio),
    image: mapImage(product.value.imagen_principal),
    stock,
  })

  if (!result.success) {
    stockError.value = result.reason === 'stock'
      ? `Solo hay ${stock} unidad${stock !== 1 ? 'es' : ''} disponible${stock !== 1 ? 's' : ''}`
      : 'Producto agotado'
    return
  }

  cart.setQuantity(itemId, existingQty + qty.value)
  added.value = true
  qty.value = 1
  setTimeout(() => { added.value = false }, 2000)
}

const addToCart = () => addToCart_new()

const whatsappLink = computed(() => {
  if (!product.value) return '#'
  const text = `¡Hola! Me interesa el producto: ${product.value.nombre}. ¿Está disponible?`
  return `https://wa.me/50499661903?text=${encodeURIComponent(text)}`
})

// Productos relacionados
const { data: relatedData } = await useAsyncData(
  `related-${route.params.slug}`,
  () => {
    const slug = product.value?.categoria?.slug
    if (!slug) return Promise.resolve(null)
    return api.getProducts({ categoria: slug, limit: 5 })
  }
)
const relatedProducts = computed(() =>
  (relatedData.value?.results ?? []).filter((p: any) => p.id !== product.value?.id).slice(0, 4)
)

// ── Reseñas ──────────────────────────────────────────────────────────────────
const { data: resenasData } = await useAsyncData(
  `resenas-${route.params.slug}`,
  () => product.value ? api.getResenas(product.value.id) : Promise.resolve([])
)
const resenas = computed(() => resenasData.value ?? [])

const promedioCalificacion = computed(() => {
  if (!resenas.value.length) return 0
  const suma = resenas.value.reduce((acc, r) => acc + r.calificacion, 0)
  return (suma / resenas.value.length).toFixed(1)
})

// Filtros de reseñas
const resenasOrden = ref<'reciente' | 'antigua' | 'mejor'>('reciente')
const filtroAutorTexto = ref('')

const resenasFiltradas = computed(() => {
  let list = [...(resenas.value ?? [])]
  if (filtroAutorTexto.value.trim()) {
    const q = filtroAutorTexto.value.trim().toLowerCase()
    list = list.filter(r => (r.autor ?? '').toLowerCase().includes(q))
  }
  if (resenasOrden.value === 'reciente') {
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  } else if (resenasOrden.value === 'antigua') {
    list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  } else {
    list.sort((a, b) => b.calificacion - a.calificacion)
  }
  return list
})

const { isAuthenticated, token: clienteToken } = useClienteAuth()

const form = reactive({ calificacion: 0, comentario: '' })
const formError = ref('')
const formSuccess = ref('')
const enviando = ref(false)
const hoverStar = ref(0)

const enviarResena = async () => {
  formError.value = ''
  formSuccess.value = ''
  if (!isAuthenticated.value) { formError.value = 'Debes iniciar sesión para dejar una reseña.'; return }
  if (!form.calificacion) { formError.value = 'Selecciona una calificación.'; return }
  enviando.value = true
  try {
    const config = useRuntimeConfig()
    await $fetch(`${config.public.apiBase}/resenas`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${clienteToken.value}` },
      body: {
        producto_id: product.value!.id,
        calificacion: form.calificacion,
        comentario: form.comentario.trim() || undefined,
      },
    })
    formSuccess.value = '¡Gracias! Tu reseña está pendiente de aprobación.'
    form.calificacion = 0
    form.comentario = ''
  } catch (e: any) {
    const msg = e?.data?.message || ''
    if (msg.includes('solo puedes dejar una')) formError.value = 'Ya dejaste una reseña para este producto.'
    else if (msg.includes('verificar una compra')) formError.value = 'Solo puedes reseñar productos que hayas comprado y recibido.'
    else formError.value = 'No se pudo enviar la reseña. Intenta de nuevo.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <!-- Loading -->
  <div v-if="pending" class="flex justify-center py-20">
    <span class="loading loading-spinner loading-lg text-primary"></span>
  </div>

  <!-- Producto encontrado -->
  <template v-else-if="product">
    <!-- Breadcrumb -->
    <div class="text-sm breadcrumbs mb-6 text-base-content/50">
      <ul>
        <li><NuxtLink to="/">Inicio</NuxtLink></li>
        <li><NuxtLink to="/catalogo">Catálogo</NuxtLink></li>
        <li>{{ product.nombre }}</li>
      </ul>
    </div>

    <!-- Grid imagen + info -->
    <div class="grid gap-8 lg:grid-cols-2">
      <div class="rounded-2xl overflow-hidden border border-base-300 bg-base-200">
        <img :src="mapImage(product.imagen_principal)" :alt="product.nombre"
          class="w-full h-full object-cover min-h-80" />
      </div>

      <div class="flex flex-col">
        <div class="flex items-center gap-2 flex-wrap mb-3">
          <span class="badge badge-ghost">{{ product.categoria?.nombre || 'Sin categoría' }}</span>
          <span class="badge badge-ghost">{{ product.genero }}</span>
        </div>

        <h1 class="text-3xl font-black text-base-content leading-tight">{{ product.nombre }}</h1>

        <div v-if="resenas.length" class="flex items-center gap-2 mt-3">
          <div class="flex">
            <span v-for="n in 5" :key="n" class="text-lg"
              :class="n <= Number(promedioCalificacion) ? 'text-amber-400' : 'text-base-300'">★</span>
          </div>
          <span class="text-sm font-bold">{{ promedioCalificacion }}</span>
          <span class="text-sm text-base-content/50">
            ({{ resenas.length }} reseña{{ resenas.length !== 1 ? 's' : '' }})
          </span>
        </div>

        <p class="mt-4 text-base-content/70 leading-relaxed">
          {{ product.descripcion || 'Sin descripción disponible.' }}
        </p>

        <div class="grid grid-cols-2 gap-3 mt-6">
          <div class="bg-base-200 rounded-xl p-3.5">
            <p class="text-xs text-base-content/50 font-medium">Presentación</p>
            <p class="font-bold mt-0.5">{{ product.variantes?.[0]?.etiqueta || 'Estándar' }}</p>
          </div>
          <div class="bg-base-200 rounded-xl p-3.5">
            <p class="text-xs text-base-content/50 font-medium">Disponibilidad</p>
            <p class="font-bold mt-0.5"
              :class="(product.variantes?.[0]?.stock ?? 0) > 0 ? 'text-success' : 'text-error'">
              {{ (product.variantes?.[0]?.stock ?? 0) > 0
                ? product.variantes?.[0]?.stock + ' en stock'
                : 'Agotado' }}
            </p>
          </div>
        </div>

        <div class="mt-8 flex items-end justify-between gap-4 flex-wrap">
          <span class="text-4xl font-black">L {{ Number(product.precio).toLocaleString('es-HN') }}</span>
          <!-- Selector de cantidad -->
          <div class="flex items-center gap-2">
            <span class="text-sm text-base-content/60">Cantidad</span>
            <div class="join">
              <button type="button" class="join-item btn btn-ghost btn-sm border border-base-300"
                :disabled="qty <= 1" @click="qty = Math.max(1, qty - 1)">&#8722;</button>
              <span class="join-item flex items-center justify-center w-10 text-sm font-bold border-y border-base-300 bg-base-100">{{ qty }}</span>
              <button type="button" class="join-item btn btn-ghost btn-sm border border-base-300"
                :disabled="qty >= stockDisponible"
                @click="qty++">+</button>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap gap-3 mt-4">
          <button type="button"
            class="btn btn-primary btn-lg flex-1 sm:flex-none"
            :class="{ 'btn-success': added }"
            :disabled="stockDisponible === 0"
            @click="addToCart_new">
            {{ added ? '✓ Agregado al carrito' : 'Agregar al carrito' }}
          </button>
          <a :href="whatsappLink" target="_blank" rel="noopener noreferrer"
            class="btn btn-success btn-lg gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Pedir por WhatsApp
          </a>
          <NuxtLink to="/catalogo" class="btn btn-outline btn-lg">← Catálogo</NuxtLink>
        </div>
        <p v-if="stockError" class="mt-3 text-sm text-error font-medium flex items-center gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          {{ stockError }}
        </p>
      </div>
    </div>

    <!-- Productos relacionados -->
    <div v-if="relatedProducts.length" class="mt-14">
      <div class="divider">
        <span class="text-sm font-bold text-base-content/50 uppercase tracking-widest">También te puede gustar</span>
      </div>
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mt-6">
        <article
          v-for="rel in relatedProducts" :key="rel.id"
          class="card bg-base-100 border border-base-300 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
        >
          <figure class="overflow-hidden h-44">
            <img :src="mapImage(rel.imagen_principal)" :alt="rel.nombre"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          </figure>
          <div class="card-body p-4">
            <h3 class="card-title text-sm font-bold leading-snug line-clamp-2">{{ rel.nombre }}</h3>
            <div class="card-actions justify-between items-center mt-2">
              <span class="font-black text-sm">L {{ Number(rel.precio).toLocaleString('es-HN') }}</span>
              <NuxtLink :to="`/producto/${rel.slug}`" class="btn btn-primary btn-xs">Ver</NuxtLink>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- Reseñas -->
    <div class="mt-14">
      <div class="divider">
        <span class="text-sm font-bold text-base-content/50 uppercase tracking-widest">Reseñas</span>
      </div>

      <!-- Filtros -->
      <div v-if="resenas.length > 1" class="flex flex-wrap gap-2 items-center mt-6 mb-2">
        <input
          v-model="filtroAutorTexto"
          type="text"
          placeholder="Buscar por autor..."
          class="input input-bordered input-sm w-44"
        />
        <select v-model="resenasOrden" class="select select-bordered select-sm">
          <option value="reciente">Más recientes</option>
          <option value="antigua">Más antiguas</option>
          <option value="mejor">Mejor calificación</option>
        </select>
      </div>

      <div v-if="resenas.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4">
        <div v-for="r in resenasFiltradas" :key="r.id" class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-4">
            <div class="flex items-start justify-between gap-2">
              <p class="font-bold text-sm">{{ r.autor }}</p>
              <span class="text-amber-400 text-sm">{{ '★'.repeat(r.calificacion) }}</span>
            </div>
            <p v-if="r.comentario" class="text-sm text-base-content/70 mt-2">{{ r.comentario }}</p>
            <p class="text-xs text-base-content/40 mt-2">
              {{ new Date(r.createdAt).toLocaleDateString('es-HN') }}
            </p>
          </div>
        </div>
      </div>
      <p v-else class="text-sm text-base-content/50 mt-4">
        Aún no hay reseñas aprobadas. ¡Sé el primero!
      </p>

      <!-- Formulario reseña -->
      <div class="mt-8 max-w-lg">
        <!-- No autenticado -->
        <div v-if="!isAuthenticated" class="alert border border-base-300 bg-base-100">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="text-sm">
            <NuxtLink :to="`/cuenta/login?redirect=/producto/${route.params.slug}`" class="link link-primary font-semibold">Inicia sesión</NuxtLink>
            para dejar una reseña. Solo clientes con compras entregadas pueden opinar.
          </span>
        </div>

        <!-- Autenticado -->
        <div v-else class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-6">
            <h3 class="font-bold mb-1">Deja tu reseña</h3>
            <p class="text-xs text-base-content/50 mb-4">ℹ️ Solo clientes que hayan recibido el producto pueden publicar una reseña.</p>
            <form class="space-y-4" @submit.prevent="enviarResena">
              <div class="form-control">
                <label class="label">
                  <span class="label-text font-medium">Calificación</span>
                </label>
                <div class="flex gap-1">
                  <button v-for="n in 5" :key="n" type="button"
                    class="text-2xl transition-colors"
                    :class="n <= (hoverStar || form.calificacion) ? 'text-amber-400' : 'text-base-300'"
                    @mouseenter="hoverStar = n" @mouseleave="hoverStar = 0"
                    @click="form.calificacion = n">★</button>
                </div>
              </div>

              <div class="form-control">
                <label class="label">
                  <span class="label-text font-medium">
                    Comentario <span class="text-base-content/40">(opcional)</span>
                  </span>
                </label>
                <textarea v-model="form.comentario" rows="3" maxlength="1000"
                  placeholder="Cuéntanos tu experiencia..."
                  class="textarea textarea-bordered textarea-sm" />
              </div>

              <button type="submit" class="btn btn-primary btn-sm" :disabled="enviando">
                {{ enviando ? 'Enviando...' : 'Enviar reseña' }}
              </button>
              <div v-if="formError" class="alert alert-error text-sm py-2">{{ formError }}</div>
              <div v-if="formSuccess" class="alert alert-success text-sm py-2">{{ formSuccess }}</div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </template>

  <!-- No encontrado -->
  <div v-else class="text-center py-20">
    <p class="text-4xl mb-4">😕</p>
    <h1 class="text-2xl font-black">Producto no encontrado</h1>
    <NuxtLink to="/catalogo" class="btn btn-primary mt-6">Regresar al catálogo</NuxtLink>
  </div>
</template>
