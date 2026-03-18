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

const form = reactive({ autor: '', calificacion: 0, comentario: '' })
const formError = ref('')
const formSuccess = ref('')
const enviando = ref(false)
const hoverStar = ref(0)

const enviarResena = async () => {
  formError.value = ''
  formSuccess.value = ''
  if (!form.autor.trim()) { formError.value = 'Ingresa tu nombre.'; return }
  if (!form.calificacion) { formError.value = 'Selecciona una calificación.'; return }
  enviando.value = true
  try {
    await api.crearResena({
      producto_id: product.value!.id,
      autor: form.autor.trim(),
      calificacion: form.calificacion,
      comentario: form.comentario.trim() || undefined,
    })
    formSuccess.value = '¡Gracias! Tu reseña está pendiente de aprobación.'
    form.autor = ''
    form.calificacion = 0
    form.comentario = ''
  } catch {
    formError.value = 'No se pudo enviar la reseña. Intenta de nuevo.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <section v-if="pending" class="card-surface p-8 text-center">
    <h1 class="text-2xl font-black text-stone-900">Cargando producto...</h1>
  </section>

  <template v-else-if="product">
    <section class="grid gap-6 lg:grid-cols-2">
      <div class="card-surface overflow-hidden">
        <img :src="mapImage(product.imagen_principal)" :alt="product.nombre" class="h-full min-h-96 w-full object-cover" />
      </div>

      <article class="card-surface p-6">
        <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">{{ product.categoria?.nombre || 'Sin categoria' }} · {{ product.genero }}</p>
        <h1 class="mt-1 text-3xl font-black text-stone-900">{{ product.nombre }}</h1>

        <div v-if="resenas.length" class="mt-2 flex items-center gap-1.5">
          <span class="text-amber-400">★</span>
          <span class="text-sm font-semibold text-stone-900">{{ promedioCalificacion }}</span>
          <span class="text-sm text-stone-500">({{ resenas.length }} reseña{{ resenas.length !== 1 ? 's' : '' }})</span>
        </div>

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

    <!-- Reseñas -->
    <section class="mt-6 space-y-5">
      <h2 class="text-xl font-black text-stone-900">Reseñas de clientes</h2>

      <div v-if="resenas.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article v-for="r in resenas" :key="r.id" class="card-surface p-4">
          <div class="flex items-center justify-between">
            <p class="font-semibold text-stone-900">{{ r.autor }}</p>
            <span class="text-sm text-amber-500">{{ '★'.repeat(r.calificacion) }}{{ '☆'.repeat(5 - r.calificacion) }}</span>
          </div>
          <p v-if="r.comentario" class="mt-2 text-sm text-stone-600">{{ r.comentario }}</p>
          <p class="mt-2 text-xs text-stone-400">{{ new Date(r.createdAt).toLocaleDateString('es-HN') }}</p>
        </article>
      </div>
      <p v-else class="text-sm text-stone-500">Aún no hay reseñas aprobadas. ¡Sé el primero!</p>

      <article class="card-surface p-5">
        <h3 class="text-base font-bold text-stone-900">Deja tu reseña</h3>
        <form class="mt-4 space-y-4" @submit.prevent="enviarResena">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Tu nombre</label>
            <input v-model="form.autor" type="text" maxlength="100" placeholder="Ej. María García"
              class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Calificación</label>
            <div class="mt-1 flex gap-1">
              <button v-for="n in 5" :key="n" type="button"
                class="text-2xl transition-colors"
                :class="n <= (hoverStar || form.calificacion) ? 'text-amber-400' : 'text-stone-300'"
                @mouseenter="hoverStar = n" @mouseleave="hoverStar = 0" @click="form.calificacion = n">★</button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Comentario <span class="text-stone-400">(opcional)</span></label>
            <textarea v-model="form.comentario" rows="3" maxlength="1000" placeholder="Cuéntanos tu experiencia..."
              class="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>

          <button type="submit" class="button-brand" :disabled="enviando">
            {{ enviando ? 'Enviando...' : 'Enviar reseña' }}
          </button>
          <p v-if="formError" class="text-sm text-rose-600">{{ formError }}</p>
          <p v-if="formSuccess" class="text-sm text-emerald-700">{{ formSuccess }}</p>
        </form>
      </article>
    </section>
  </template>

  <section v-else class="card-surface p-8">
    <h1 class="text-2xl font-black text-stone-900">Producto no encontrado</h1>
    <p v-if="error" class="mt-2 text-sm text-rose-700">{{ error.message }}</p>
    <NuxtLink to="/catalogo" class="button-brand mt-4">Regresar al catalogo</NuxtLink>
  </section>
</template>
