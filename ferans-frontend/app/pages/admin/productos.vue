<script setup lang="ts">
definePageMeta({ layout: 'admin', ssr: false })
import { useAdminAuth } from '~/composables/useAdminAuth'
import type { ProductoAdmin } from '~/composables/useAdminAuth'

const router = useRouter()
const route = useRoute()
const auth = useAdminAuth()

if (!auth.isAuthenticated.value) {
  await navigateTo('/admin/login', { replace: true })
}

const getQueryValue = (key: string) => {
  const value = route.query[key]
  return Array.isArray(value) ? value[0] : value
}

const initialPage = Number.parseInt(getQueryValue('page') || '1', 10)
const initialLimitRaw = Number.parseInt(getQueryValue('limit') || '20', 10)
const initialLimit = [10, 20, 50].includes(initialLimitRaw) ? initialLimitRaw : 20
const initialGenero = getQueryValue('genero')

const page = ref(Number.isNaN(initialPage) || initialPage < 1 ? 1 : initialPage)
const limit = ref(initialLimit)
const filters = reactive({
  buscar: getQueryValue('buscar') || '',
  categoria: getQueryValue('categoria') || '',
  genero: (['Hombre', 'Mujer', 'Unisex'].includes(initialGenero || '') ? initialGenero : '') as '' | 'Hombre' | 'Mujer' | 'Unisex',
  destacado: ['true', '1'].includes((getQueryValue('destacado') || '').toLowerCase()),
  inactivos: ['true', '1'].includes((getQueryValue('inactivos') || '').toLowerCase()),
})

const syncQuery = async () => {
  const query: Record<string, string> = {
    page: String(page.value),
    limit: String(limit.value),
  }

  if (filters.buscar.trim()) query.buscar = filters.buscar.trim()
  if (filters.categoria) query.categoria = filters.categoria
  if (filters.genero) query.genero = filters.genero
  if (filters.destacado) query.destacado = 'true'
  if (filters.inactivos) query.inactivos = 'true'

  await router.replace({ query })
}

const buildProductsPath = () => {
  const params = new URLSearchParams({
    page: String(page.value),
    limit: String(limit.value),
  })

  if (filters.buscar.trim()) params.append('buscar', filters.buscar.trim())
  if (filters.categoria) params.append('categoria', filters.categoria)
  if (filters.genero) params.append('genero', filters.genero)
  if (filters.destacado) params.append('destacado', 'true')
  if (filters.inactivos) params.append('incluirInactivos', 'true')

  return `/productos?${params.toString()}`
}

const { data, refresh } = await useAsyncData('admin-products-list', () =>
  auth.authFetch<{ results: ProductoAdmin[]; page: number; limit: number; totalPages: number; totalResults: number }>(
    buildProductsPath()
  )
)

const { data: categoriasData } = await useAsyncData('admin-categorias', () => auth.authFetch<Array<{ id: number; nombre: string; slug: string }>>('/categorias'))

const products = computed(() => data.value?.results || [])
const categorias = computed(() => categoriasData.value || [])
const totalPages = computed(() => data.value?.totalPages || 1)
const totalResults = computed(() => data.value?.totalResults || 0)
const copyMessage = ref('')
const activeFilterCount = computed(() => {
  let count = 0
  if (filters.buscar.trim()) count += 1
  if (filters.categoria) count += 1
  if (filters.genero) count += 1
  if (filters.destacado) count += 1
  if (filters.inactivos) count += 1
  return count
})
const activeFilterChips = computed(() => {
  const chips: Array<{ key: 'buscar' | 'categoria' | 'genero' | 'destacado' | 'inactivos'; label: string }> = []
  if (filters.buscar.trim()) chips.push({ key: 'buscar', label: `Buscar: ${filters.buscar.trim()}` })
  if (filters.categoria) {
    const cat = categorias.value.find((item) => item.slug === filters.categoria)
    chips.push({ key: 'categoria', label: `Categoria: ${cat?.nombre || filters.categoria}` })
  }
  if (filters.genero) chips.push({ key: 'genero', label: `Genero: ${filters.genero}` })
  if (filters.destacado) chips.push({ key: 'destacado', label: 'Solo destacados' })
  if (filters.inactivos) chips.push({ key: 'inactivos', label: 'Incluir inactivos' })
  return chips
})
const selectedProductId = ref<number | null>(null)
const variantes = ref<Array<{ id: number; etiqueta: string; stock: number; sku: string | null; activo: boolean }>>([])
const varianteError = ref('')

const variantForm = reactive({
  etiqueta: '',
  stock: 0,
  sku: ''
})

const stockAdjust = reactive<Record<number, number>>({})

// Vista: tabla o tarjeta
const vistaProductos = ref<'tabla' | 'tarjeta'>('tabla')

// Subir imagen del producto
const imagenSubiendo = ref(false)
const imagenError = ref('')
const pendingImageFile = ref<File | null>(null)

const subirImagenProducto = async (productId: number, file: File) => {
  imagenSubiendo.value = true
  imagenError.value = ''
  try {
    const formData = new FormData()
    formData.append('imagen', file)
    const config = useRuntimeConfig()
    const res = await $fetch<{ url: string }>(`${config.public.apiBase}/productos/${productId}/imagen`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.accessToken.value}` },
      body: formData,
    })
    await refresh()
    return res.url
  } catch {
    imagenError.value = 'No se pudo subir la imagen'
    return null
  } finally {
    imagenSubiendo.value = false
  }
}

const handleImageUpload = async (productId: number, event: Event) => {
  const target = event.target as HTMLInputElement
  const files = target.files
  if (!files?.length) return
  for (const file of Array.from(files)) {
    await subirImagenProducto(productId, file)
  }
  target.value = ''
}

const mapImage = (url?: string | null) => {
  if (!url) return '/placeholder-product.png'
  if (url.startsWith('http')) return url
  const config = useRuntimeConfig()
  return `${config.public.apiBase?.replace('/v1', '')}${url}`
}

const form = reactive({
  nombre: '',
  slug: '',
  descripcion: '',
  descripcion_corta: '',
  precio: null as number | null,
  genero: 'Unisex' as 'Hombre' | 'Mujer' | 'Unisex',
  imagen_principal: '',
  categoria_id: 0,
  stock: 0
})

const saving = ref(false)
const formError = ref('')
const editingProductId = ref<number | null>(null)

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

watch(() => form.nombre, (value) => {
  if (!form.slug) {
    form.slug = slugify(value)
  }
})

const create = async () => {
  if (!form.nombre.trim() || !form.slug.trim() || !form.categoria_id || !form.precio || form.precio <= 0) {
    formError.value = 'Completa nombre, slug, categoria y precio'
    return
  }

  saving.value = true
  formError.value = ''

  try {
    const payload = {
      nombre: form.nombre,
      slug: form.slug,
      descripcion: form.descripcion || undefined,
      descripcion_corta: form.descripcion_corta || undefined,
      precio: form.precio,
      genero: form.genero,
      imagen_principal: form.imagen_principal || undefined,
      categoria_id: form.categoria_id,
      destacado: false
    }

    if (editingProductId.value) {
      await auth.updateProduct(editingProductId.value, payload)
      if (pendingImageFile.value) {
        const url = await subirImagenProducto(editingProductId.value, pendingImageFile.value)
        if (url) form.imagen_principal = url
        pendingImageFile.value = null
      }
      // Actualizar stock de la variante principal
      const vars = await auth.listVariantesByProducto(editingProductId.value)
      if (vars.length > 0) {
        await auth.updateVariante(vars[0].id, { stock: form.stock })
      } else {
        await auth.createVariante({ producto_id: editingProductId.value, etiqueta: 'Default', stock: form.stock })
      }
    } else {
      const newProduct = await auth.createProduct(payload) as { id: number }
      if (newProduct?.id) {
        if (pendingImageFile.value) {
          await subirImagenProducto(newProduct.id, pendingImageFile.value)
          pendingImageFile.value = null
        }
        // Crear variante por defecto con el stock indicado
        await auth.createVariante({ producto_id: newProduct.id, etiqueta: 'Default', stock: form.stock })
      }
    }

    resetForm()

    await refresh()
  } catch (error: unknown) {
    formError.value = error instanceof Error ? error.message : 'No se pudo guardar el producto'
  } finally {
    saving.value = false
  }
}

const resetForm = () => {
  editingProductId.value = null
  form.nombre = ''
  form.slug = ''
  form.descripcion = ''
  form.descripcion_corta = ''
  form.precio = null
  form.genero = 'Unisex'
  form.imagen_principal = ''
  form.categoria_id = 0
  form.stock = 0
  pendingImageFile.value = null
}

const startEdit = (item: ProductoAdmin) => {
  editingProductId.value = item.id
  form.nombre = item.nombre
  form.slug = item.slug
  form.descripcion = item.descripcion || ''
  form.descripcion_corta = item.descripcion_corta || ''
  form.precio = Number(item.precio)
  form.genero = item.genero
  form.imagen_principal = item.imagen_principal || ''
  form.categoria_id = item.categoria_id
  form.stock = item.variantes?.[0]?.stock ?? 0
  formError.value = ''
  pendingImageFile.value = null
  loadVariantes(item.id)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const toggleFeatured = async (item: { id: number; destacado: boolean }) => {
  await auth.updateProduct(item.id, { destacado: !item.destacado })
  await refresh()
}

const deactivate = async (id: number) => {
  await auth.deactivateProduct(id)
  await refresh()
}

const toggleActivo = async (item: ProductoAdmin) => {
  await auth.updateProduct(item.id, { activo: !item.activo })
  await refresh()
}

const goPrev = async () => {
  if (page.value <= 1) return
  page.value -= 1
  await syncQuery()
  await refresh()
}

const goNext = async () => {
  if (page.value >= totalPages.value) return
  page.value += 1
  await syncQuery()
  await refresh()
}

const onLimitChange = async () => {
  page.value = 1
  await syncQuery()
  await refresh()
}

const applyFilters = async () => {
  page.value = 1
  await syncQuery()
  await refresh()
}

const clearFilters = async () => {
  filters.buscar = ''
  filters.categoria = ''
  filters.genero = ''
  filters.destacado = false
  filters.inactivos = false
  page.value = 1
  await refresh()
}

const removeFilter = async (key: 'buscar' | 'categoria' | 'genero' | 'destacado' | 'inactivos') => {
  if (key === 'buscar') filters.buscar = ''
  if (key === 'categoria') filters.categoria = ''
  if (key === 'genero') filters.genero = ''
  if (key === 'destacado') filters.destacado = false
  if (key === 'inactivos') filters.inactivos = false
  page.value = 1
  await syncQuery()
  await refresh()
}

const copyViewLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copyMessage.value = 'Enlace copiado'
  } catch {
    copyMessage.value = 'No se pudo copiar'
  }

  setTimeout(() => {
    copyMessage.value = ''
  }, 1800)
}

const loadVariantes = async (productId: number) => {
  selectedProductId.value = productId
  varianteError.value = ''
  try {
    variantes.value = await auth.listVariantesByProducto(productId)
    for (const variante of variantes.value) {
      stockAdjust[variante.id] = variante.stock
    }
  } catch (error: unknown) {
    varianteError.value = error instanceof Error ? error.message : 'No se pudieron cargar variantes'
  }
}

const createVariante = async () => {
  if (!selectedProductId.value) {
    varianteError.value = 'Selecciona un producto'
    return
  }

  if (!variantForm.etiqueta.trim()) {
    varianteError.value = 'Ingresa la etiqueta de la variante'
    return
  }

  await auth.createVariante({
    producto_id: selectedProductId.value,
    etiqueta: variantForm.etiqueta,
    stock: variantForm.stock,
    sku: variantForm.sku || undefined,
    precio_extra: 0,
    activo: true
  })

  variantForm.etiqueta = ''
  variantForm.stock = 0
  variantForm.sku = ''
  await loadVariantes(selectedProductId.value)
}

const adjustStock = async (varianteId: number) => {
  await auth.updateVariante(varianteId, {
    stock: Number(stockAdjust[varianteId] ?? 0),
    motivo: 'Ajuste desde panel admin'
  })

  if (selectedProductId.value) {
    await loadVariantes(selectedProductId.value)
  }
}
</script>

<template>
  <section class="space-y-5">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Gestion de productos</h1>
      <p class="mt-1 text-sm text-stone-600">Inventario base para perfumes, moda y accesorios.</p>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" class="button-soft" @click="refresh">Recargar</button>
        <button
          type="button"
          class="button-soft"
          title="Copia enlace con filtros y pagina actuales"
          @click="copyViewLink"
        >
          Copiar enlace
        </button>
        <p v-if="copyMessage" class="text-xs font-semibold text-stone-600">{{ copyMessage }}</p>
        <label class="ml-auto flex items-center gap-2 text-sm text-stone-600">
          Vista
          <select v-model="vistaProductos" class="rounded-lg border border-stone-300 px-2 py-1">
            <option value="tabla">Tabla</option>
            <option value="tarjeta">Tarjetas</option>
          </select>
        </label>
        <label class="flex items-center gap-2 text-sm text-stone-600">
          Filas
          <select v-model.number="limit" class="rounded-lg border border-stone-300 px-2 py-1" @change="onLimitChange">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>
      </div>
    </header>

    <article class="card-surface p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-black text-stone-900">Filtros</h2>
        <p class="text-sm font-semibold text-stone-600">Activos: {{ activeFilterCount }}</p>
      </div>
      <div class="mt-4 grid gap-3 md:grid-cols-4">
        <input v-model="filters.buscar" type="text" placeholder="Buscar por nombre" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        <select v-model="filters.categoria" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="">Todas las categorias</option>
          <option v-for="cat in categorias" :key="cat.id" :value="cat.slug">{{ cat.nombre }}</option>
        </select>
        <select v-model="filters.genero" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="">Todos los generos</option>
          <option value="Unisex">Unisex</option>
          <option value="Hombre">Hombre</option>
          <option value="Mujer">Mujer</option>
        </select>
        <label class="flex items-center gap-2 rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-700">
          <input v-model="filters.destacado" type="checkbox" class="h-4 w-4" />
          Solo destacados
        </label>
        <label class="flex items-center gap-2 rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-700">
          <input v-model="filters.inactivos" type="checkbox" class="h-4 w-4" />
          Incluir inactivos
        </label>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="button-brand" @click="applyFilters">Aplicar filtros</button>
        <button type="button" class="button-soft" @click="clearFilters">Limpiar</button>
      </div>

      <div v-if="activeFilterChips.length" class="mt-3 flex flex-wrap gap-2">
        <span
          v-for="chip in activeFilterChips"
          :key="chip.key"
          class="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700"
        >
          {{ chip.label }}
          <button type="button" class="text-stone-500 hover:text-stone-900" @click="removeFilter(chip.key)">x</button>
        </span>
      </div>
    </article>

    <article class="card-surface p-5">
      <h2 class="text-lg font-black text-stone-900">{{ editingProductId ? `Editar producto #${editingProductId}` : 'Nuevo producto' }}</h2>
      <div class="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Nombre *</label>
          <input v-model="form.nombre" type="text" placeholder="Ej: Perfume Chanel N°5" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Slug (URL) *</label>
          <input v-model="form.slug" type="text" placeholder="perfume-chanel-n5" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Precio (L) *</label>
          <input v-model.number="form.precio" type="number" min="1" step="0.01" placeholder="Ej: 250.00" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Categoría *</label>
          <select v-model.number="form.categoria_id" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
            <option :value="0">Selecciona categoría</option>
            <option v-for="cat in categorias" :key="cat.id" :value="cat.id">{{ cat.nombre }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Stock *</label>
          <input v-model.number="form.stock" type="number" min="0" placeholder="Ej: 50" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Género</label>
          <select v-model="form.genero" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
            <option value="Unisex">Unisex</option>
            <option value="Hombre">Hombre</option>
            <option value="Mujer">Mujer</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-stone-600 mb-1">Imagen principal</label>
          <div class="flex gap-2">
            <input v-model="form.imagen_principal" type="text" placeholder="https://... o selecciona un archivo" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm flex-1" />
            <label class="button-soft cursor-pointer whitespace-nowrap" :class="{ 'opacity-50': imagenSubiendo }" title="Seleccionar imagen local">
              📷 {{ editingProductId ? 'Subir' : 'Seleccionar' }}
              <input
                type="file"
                accept="image/*"
                class="hidden"
                :disabled="imagenSubiendo"
                @change="async (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0]
                  if (!file) return
                  if (editingProductId) {
                    const url = await subirImagenProducto(editingProductId, file)
                    if (url) form.imagen_principal = url
                  } else {
                    pendingImageFile.value = file
                  }
                  ;(e.target as HTMLInputElement).value = ''
                }"
              />
            </label>
          </div>
          <p v-if="pendingImageFile && !editingProductId" class="text-xs text-emerald-600 mt-1">✓ {{ pendingImageFile.name }} — se subirá al crear el producto</p>
          <p v-else-if="editingProductId" class="text-xs text-stone-400 mt-1">Sube una imagen o escribe la URL directamente</p>
          <p v-else class="text-xs text-stone-400 mt-1">Escribe la URL o selecciona un archivo local</p>
        </div>
      </div>
      <textarea v-model="form.descripcion_corta" rows="2" placeholder="Descripcion corta" class="mt-3 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
      <textarea v-model="form.descripcion" rows="3" placeholder="Descripcion completa" class="mt-3 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />

      <button type="button" class="button-brand mt-3" :disabled="saving" @click="create">
        {{ saving ? 'Guardando...' : editingProductId ? 'Guardar cambios' : 'Crear producto' }}
      </button>
      <button v-if="editingProductId" type="button" class="button-soft ml-2 mt-3" @click="resetForm">Cancelar edicion</button>
      <p v-if="formError" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ formError }}</p>
    </article>

    <!-- Vista Tabla -->
    <div v-if="vistaProductos === 'tabla'" class="card-surface overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="bg-stone-100 text-left text-xs uppercase tracking-wide text-stone-600">
          <tr>
            <th class="px-4 py-3">Producto</th>
            <th class="px-4 py-3">Categoria</th>
            <th class="px-4 py-3">Precio</th>
            <th class="px-4 py-3">Stock</th>
            <th class="px-4 py-3">Estado</th>
            <th class="px-4 py-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in products" :key="item.id" class="border-t border-stone-200">
            <td class="px-4 py-3 font-semibold text-stone-900">{{ item.nombre }}</td>
            <td class="px-4 py-3 text-stone-700">{{ item.categoria?.nombre || 'Sin categoria' }}</td>
            <td class="px-4 py-3 text-stone-700">L {{ Number(item.precio).toLocaleString('es-HN') }}</td>
            <td class="px-4 py-3" :class="(item.variantes?.[0]?.stock || 0) <= 5 ? 'text-amber-700 font-bold' : 'text-stone-700'">{{ item.variantes?.[0]?.stock ?? 0 }}</td>
            <td class="px-4 py-3">
              <span class="rounded-full px-2 py-1 text-xs font-semibold" :class="item.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'">
                {{ item.activo ? 'Activo' : 'Inactivo' }}
              </span>
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap gap-2">
                <button type="button" class="button-soft" @click="toggleFeatured(item)">
                  {{ item.destacado ? 'Quitar destacado' : 'Destacar' }}
                </button>
                <button type="button" class="button-soft" @click="startEdit(item)">Editar</button>
                <button type="button" class="button-soft" @click="toggleActivo(item)">
                  {{ item.activo ? 'Desactivar' : 'Activar' }}
                </button>
                <button type="button" class="button-soft" @click="loadVariantes(item.id)">Variantes</button>
                <label class="button-soft cursor-pointer" :class="{ 'opacity-50': imagenSubiendo }">
                  📷 Imagen
                  <input type="file" accept="image/*" multiple class="hidden" :disabled="imagenSubiendo" @change="handleImageUpload(item.id, $event)" />
                </label>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Vista Tarjetas -->
    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article
        v-for="item in products" :key="item.id"
        class="card-surface overflow-hidden"
      >
        <figure class="relative h-48 bg-stone-100">
          <img :src="mapImage(item.imagen_principal)" :alt="item.nombre" class="w-full h-full object-cover" />
          <span
            class="absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10px] font-bold"
            :class="item.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'">
            {{ item.activo ? 'Activo' : 'Inactivo' }}
          </span>
          <span v-if="item.destacado" class="absolute top-2 left-2 rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-[10px] font-bold">★ Destacado</span>
        </figure>
        <div class="p-4">
          <h3 class="font-bold text-sm text-stone-900 line-clamp-2">{{ item.nombre }}</h3>
          <p class="text-xs text-stone-500 mt-0.5">{{ item.categoria?.nombre || 'Sin categoría' }} · {{ item.genero }}</p>
          <div class="flex items-center justify-between mt-2">
            <span class="font-black text-stone-900">L {{ Number(item.precio).toLocaleString('es-HN') }}</span>
            <span class="text-xs" :class="(item.variantes?.[0]?.stock || 0) <= 5 ? 'text-amber-700 font-bold' : 'text-stone-500'">
              Stock: {{ item.variantes?.[0]?.stock ?? 0 }}
            </span>
          </div>
          <div class="flex flex-wrap gap-1.5 mt-3">
            <button type="button" class="button-soft text-xs !py-1 !px-2" @click="startEdit(item)">Editar</button>
            <button type="button" class="button-soft text-xs !py-1 !px-2" @click="toggleFeatured(item)">
              {{ item.destacado ? 'No destacar' : 'Destacar' }}
            </button>
            <button type="button" class="button-soft text-xs !py-1 !px-2" @click="toggleActivo(item)">
              {{ item.activo ? 'Desactivar' : 'Activar' }}
            </button>
            <button type="button" class="button-soft text-xs !py-1 !px-2" @click="loadVariantes(item.id)">Variantes</button>
            <label class="button-soft text-xs !py-1 !px-2 cursor-pointer" :class="{ 'opacity-50': imagenSubiendo }">
              📷
              <input type="file" accept="image/*" multiple class="hidden" :disabled="imagenSubiendo" @change="handleImageUpload(item.id, $event)" />
            </label>
          </div>
        </div>
      </article>
    </div>
    <p v-if="imagenError" class="text-sm text-rose-600 mt-2">{{ imagenError }}</p>

    <div class="card-surface flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-stone-600">
      <p>Total: {{ totalResults }} productos</p>
      <div class="flex items-center gap-2">
        <button type="button" class="button-soft" :disabled="page <= 1" @click="goPrev">Anterior</button>
        <span>Pagina {{ page }} de {{ totalPages }}</span>
        <button type="button" class="button-soft" :disabled="page >= totalPages" @click="goNext">Siguiente</button>
      </div>
    </div>

    <article v-if="selectedProductId" class="card-surface p-5">
      <h2 class="text-lg font-black text-stone-900">Variantes del producto #{{ selectedProductId }}</h2>

      <div class="mt-4 grid gap-3 md:grid-cols-3">
        <input v-model="variantForm.etiqueta" type="text" placeholder="Etiqueta (ej: 100ml, Talla M)" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        <input v-model.number="variantForm.stock" type="number" min="0" placeholder="Stock inicial" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        <input v-model="variantForm.sku" type="text" placeholder="SKU (opcional)" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
      </div>
      <button type="button" class="button-brand mt-3" @click="createVariante">Agregar variante</button>
      <p v-if="varianteError" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ varianteError }}</p>

      <div class="mt-5 overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-stone-100 text-left text-xs uppercase tracking-wide text-stone-600">
            <tr>
              <th class="px-4 py-3">Etiqueta</th>
              <th class="px-4 py-3">SKU</th>
              <th class="px-4 py-3">Stock actual</th>
              <th class="px-4 py-3">Nuevo stock</th>
              <th class="px-4 py-3">Accion</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="variante in variantes" :key="variante.id" class="border-t border-stone-200">
              <td class="px-4 py-3 font-semibold text-stone-900">{{ variante.etiqueta }}</td>
              <td class="px-4 py-3 text-stone-700">{{ variante.sku || '-' }}</td>
              <td class="px-4 py-3 text-stone-700">{{ variante.stock }}</td>
              <td class="px-4 py-3">
                <input v-model.number="stockAdjust[variante.id]" type="number" min="0" class="w-24 rounded-lg border border-stone-300 px-2 py-1" />
              </td>
              <td class="px-4 py-3">
                <button type="button" class="button-soft" @click="adjustStock(variante.id)">Guardar stock</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </section>
</template>
