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

const added = ref(false)
const addToCart_new = () => {
  if (!product.value) return
  cart.addItem({
    id: String(product.value.id),
    productId: product.value.id,
    name: product.value.nombre,
    price: Number(product.value.precio),
    image: mapImage(product.value.imagen_principal)
  })
  added.value = true
  setTimeout(() => { added.value = false }, 2000)
}

const addToCart = () => addToCart_new()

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

        <div class="mt-8">
          <span class="text-4xl font-black">L {{ Number(product.precio).toLocaleString('es-HN') }}</span>
        </div>

        <div class="flex flex-wrap gap-3 mt-4">
          <button type="button"
            class="btn btn-primary btn-lg flex-1 sm:flex-none"
            :class="{ 'btn-success': added }"
            :disabled="(product.variantes?.[0]?.stock ?? 0) === 0"
            @click="addToCart_new">
            {{ added ? '✓ Agregado al carrito' : 'Agregar al carrito' }}
          </button>
          <NuxtLink to="/catalogo" class="btn btn-outline btn-lg">← Catálogo</NuxtLink>
        </div>
      </div>
    </div>

    <!-- Reseñas -->
    <div class="mt-14">
      <div class="divider">
        <span class="text-sm font-bold text-base-content/50 uppercase tracking-widest">Reseñas</span>
      </div>

      <div v-if="resenas.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-6">
        <div v-for="r in resenas" :key="r.id" class="card bg-base-100 border border-base-300 shadow-sm">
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
      <div class="card bg-base-100 border border-base-300 shadow-sm mt-8 max-w-lg">
        <div class="card-body p-6">
          <h3 class="font-bold mb-4">Deja tu reseña</h3>
          <form class="space-y-4" @submit.prevent="enviarResena">
            <div class="form-control">
              <label class="label">
                <span class="label-text font-medium">Tu nombre</span>
              </label>
              <input v-model="form.autor" type="text" maxlength="100"
                placeholder="Ej. María García" class="input input-bordered input-sm" />
            </div>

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
  </template>

  <!-- No encontrado -->
  <div v-else class="text-center py-20">
    <p class="text-4xl mb-4">😕</p>
    <h1 class="text-2xl font-black">Producto no encontrado</h1>
    <NuxtLink to="/catalogo" class="btn btn-primary mt-6">Regresar al catálogo</NuxtLink>
  </div>
</template>
