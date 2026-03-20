<script setup lang="ts">
useHead({ title: 'Mi Cuenta | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { cliente, isAuthenticated, logout, inicializar, actualizarPerfil, token } = useClienteAuth()
const config = useRuntimeConfig()
const route = useRoute()
const cartStore = useCartStore()

// ── Tabs ──────────────────────────────────────────────────────────────────────
const tabActiva = ref((route.query.tab as string) || 'resumen')

// ── Estado global ─────────────────────────────────────────────────────────────
const cargandoInicio = ref(true)
const pedidos = ref<any[]>([])
const direcciones = ref<any[]>([])

onMounted(async () => {
  await inicializar()
  if (!isAuthenticated.value) {
    await navigateTo('/cuenta/login?redirect=/cuenta')
    return
  }
  await Promise.all([cargarPedidos(), cargarDirecciones()])
  cargandoInicio.value = false
})

const cargarPedidos = async () => {
  try {
    const data = await $fetch<{ pedidos: any[] }>(
      `${config.public.apiBase}/clientes/me/pedidos`,
      { headers: { Authorization: `Bearer ${token.value}` } }
    )
    pedidos.value = data.pedidos || []
  } catch { /* silencioso */ }
}

const cargarDirecciones = async () => {
  try {
    const data = await $fetch<any[]>(`${config.public.apiBase}/direcciones/me`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    direcciones.value = data || []
  } catch { /* silencioso */ }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const badgeColor = (estado: string) => ({
  Pendiente: 'badge-warning',
  Confirmado: 'badge-info',
  Preparando: 'badge-info',
  Enviado: 'badge-primary',
  Entregado: 'badge-success',
  Cancelado: 'badge-error',
}[estado] || 'badge-ghost')

const badgePago = (estado: string) => ({
  Pendiente: 'badge-warning',
  Verificado: 'badge-success',
  Rechazado: 'badge-error',
}[estado] || 'badge-ghost')

const formatPrecio = (v: any) =>
  'L ' + Number(v).toLocaleString('es-HN', { minimumFractionDigits: 2 })

const formatFecha = (d: string) =>
  new Date(d).toLocaleDateString('es-HN', { day: 'numeric', month: 'short', year: 'numeric' })

// ── Stats ─────────────────────────────────────────────────────────────────────
const pedidosActivos = computed(() =>
  pedidos.value.filter(p => ['Pendiente', 'Confirmado', 'Preparando', 'Enviado'].includes(p.estado))
)
const ultimoPedido = computed(() => pedidos.value[0] || null)

// ── PEDIDOS ───────────────────────────────────────────────────────────────────
const filtroEstado = ref('Todos')
const pedidoAbierto = ref<number | null>(null)
const estadosFiltro = ['Todos', 'Pendiente', 'Confirmado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado']

const pedidosFiltrados = computed(() => {
  if (filtroEstado.value === 'Todos') return pedidos.value
  return pedidos.value.filter(p => p.estado === filtroEstado.value)
})

const repetirPedido = (pedido: any) => {
  for (const d of pedido.detalles || []) {
    if (!d.producto) continue
    const itemId = String(d.producto.id)
    cartStore.addItem({
      id: itemId,
      productId: d.producto.id,
      name: d.producto.nombre,
      price: Number(d.precio_unitario),
      image: d.producto.imagen_principal || '',
      stock: d.producto?.variantes?.[0]?.stock ?? 999,
    })
    cartStore.setQuantity(itemId, d.cantidad)
  }
  navigateTo('/carrito')
}

// Subir comprobante
const comprobanteArchivo = ref<File | null>(null)
const subiendoComprobante = ref(false)
const comprobanteExito = ref('')
const comprobanteError = ref('')

const onComprobanteChange = (e: Event) => {
  comprobanteArchivo.value = (e.target as HTMLInputElement).files?.[0] ?? null
  comprobanteExito.value = ''
  comprobanteError.value = ''
}

const subirComprobante = async (numeroPedido: string) => {
  if (!comprobanteArchivo.value) return
  subiendoComprobante.value = true
  comprobanteError.value = ''
  comprobanteExito.value = ''
  try {
    const form = new FormData()
    form.append('comprobante', comprobanteArchivo.value)
    await $fetch(`${config.public.apiBase}/pedidos/${numeroPedido}/comprobante`, {
      method: 'POST',
      body: form,
    })
    comprobanteExito.value = 'Comprobante enviado. Lo verificaremos en breve.'
    comprobanteArchivo.value = null
    await cargarPedidos()
  } catch (e: any) {
    comprobanteError.value = e?.data?.message || 'Error al subir el comprobante.'
  } finally {
    subiendoComprobante.value = false
  }
}

// ── PERFIL ────────────────────────────────────────────────────────────────────
const perfilForm = reactive({ nombre: '', telefono: '', email: '', ciudad: '', direccion: '' })
const perfilGuardando = ref(false)
const perfilExito = ref('')
const perfilError = ref('')
const cambiandoPassword = ref(false)
const pwForm = reactive({ actual: '', nueva: '', confirmar: '' })
const pwGuardando = ref(false)
const pwExito = ref('')
const pwError = ref('')

watch(cliente, (val) => {
  if (val) {
    perfilForm.nombre = val.nombre || ''
    perfilForm.telefono = val.telefono || ''
    perfilForm.email = val.email || ''
    perfilForm.ciudad = (val as any).ciudad || ''
    perfilForm.direccion = (val as any).direccion || ''
  }
}, { immediate: true })

const guardarPerfil = async () => {
  perfilGuardando.value = true; perfilError.value = ''; perfilExito.value = ''
  try {
    await actualizarPerfil({
      nombre: perfilForm.nombre,
      telefono: perfilForm.telefono || undefined,
      email: perfilForm.email || undefined,
      ciudad: perfilForm.ciudad || undefined,
      direccion: perfilForm.direccion || undefined,
    } as any)
    perfilExito.value = 'Perfil actualizado correctamente.'
  } catch (e: any) {
    perfilError.value = e?.data?.message || 'Error al guardar los cambios.'
  } finally { perfilGuardando.value = false }
}

const guardarPassword = async () => {
  pwError.value = ''; pwExito.value = ''
  if (pwForm.nueva !== pwForm.confirmar) { pwError.value = 'Las contraseñas no coinciden.'; return }
  if (pwForm.nueva.length < 8) { pwError.value = 'Mínimo 8 caracteres.'; return }
  pwGuardando.value = true
  try {
    await actualizarPerfil({ password_actual: pwForm.actual, password_nueva: pwForm.nueva } as any)
    pwExito.value = 'Contraseña actualizada.'
    pwForm.actual = ''; pwForm.nueva = ''; pwForm.confirmar = ''
    cambiandoPassword.value = false
  } catch (e: any) {
    pwError.value = e?.data?.message || 'Error al cambiar la contraseña.'
  } finally { pwGuardando.value = false }
}

// ── DIRECCIONES ───────────────────────────────────────────────────────────────
const dirForm = reactive({ alias: 'Casa', direccion: '', ciudad: '', referencia: '', es_predeterminada: false })
const editandoDirId = ref<number | null>(null)
const showDirForm = ref(false)
const dirGuardando = ref(false)
const dirError = ref('')

const abrirNuevaDireccion = () => {
  editandoDirId.value = null
  Object.assign(dirForm, { alias: 'Casa', direccion: '', ciudad: (cliente.value as any)?.ciudad || '', referencia: '', es_predeterminada: false })
  showDirForm.value = true; dirError.value = ''
}

const editarDireccion = (dir: any) => {
  editandoDirId.value = dir.id
  Object.assign(dirForm, { alias: dir.alias, direccion: dir.direccion, ciudad: dir.ciudad || '', referencia: dir.referencia || '', es_predeterminada: dir.es_predeterminada })
  showDirForm.value = true; dirError.value = ''
}

const guardarDireccion = async () => {
  if (!dirForm.direccion.trim()) { dirError.value = 'La dirección es obligatoria.'; return }
  dirGuardando.value = true; dirError.value = ''
  try {
    const url = editandoDirId.value
      ? `${config.public.apiBase}/direcciones/me/${editandoDirId.value}`
      : `${config.public.apiBase}/direcciones/me`
    await $fetch(url, {
      method: editandoDirId.value ? 'PATCH' : 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
      body: { ...dirForm },
    })
    showDirForm.value = false
    await cargarDirecciones()
  } catch (e: any) {
    dirError.value = e?.data?.message || 'Error al guardar la dirección.'
  } finally { dirGuardando.value = false }
}

const eliminarDireccion = async (id: number) => {
  if (!confirm('¿Eliminar esta dirección?')) return
  await $fetch(`${config.public.apiBase}/direcciones/me/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token.value}` },
  }).catch(() => null)
  await cargarDirecciones()
}

const marcarPredeterminada = async (id: number) => {
  await $fetch(`${config.public.apiBase}/direcciones/me/${id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token.value}` },
    body: { es_predeterminada: true },
  }).catch(() => null)
  await cargarDirecciones()
}
</script>

<template>
  <!-- Spinner inicial -->
  <div v-if="cargandoInicio" class="flex justify-center py-32">
    <span class="loading loading-spinner loading-lg text-secondary"></span>
  </div>

  <div v-else-if="cliente" class="max-w-5xl mx-auto">
    <!-- Header -->
    <div class="flex items-center justify-between mb-6 flex-wrap gap-3">
      <div class="flex items-center gap-4">
        <div class="w-12 h-12 rounded-full bg-secondary text-white font-bold text-lg flex items-center justify-center overflow-hidden shrink-0">
          <img v-if="(cliente as any).foto_perfil" :src="(cliente as any).foto_perfil" :alt="cliente.nombre" class="w-full h-full object-cover" />
          <span v-else>{{ cliente.nombre?.charAt(0).toUpperCase() }}</span>
        </div>
        <div>
          <h1 class="text-xl font-black">Hola, {{ cliente.nombre?.split(' ')[0] }} 👋</h1>
          <p class="text-sm text-base-content/50">{{ cliente.email || cliente.telefono }}</p>
        </div>
      </div>
      <button @click="logout" class="btn btn-ghost btn-sm text-error gap-1.5">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
        </svg>
        Cerrar sesión
      </button>
    </div>

    <!-- Alerta email -->
    <div v-if="!cliente.email_verificado && cliente.email" class="alert alert-warning mb-4 text-sm gap-2">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
      Verifica tu email <strong>{{ cliente.email }}</strong> para recibir notificaciones.
    </div>

    <!-- Tabs -->
    <div class="tabs tabs-bordered mb-6 flex flex-wrap gap-0">
      <button v-for="tab in [
        { key: 'resumen',     label: 'Resumen',      icon: '🏠' },
        { key: 'pedidos',     label: 'Mis Pedidos',  icon: '📦' },
        { key: 'perfil',      label: 'Mi Perfil',    icon: '👤' },
        { key: 'direcciones', label: 'Direcciones',  icon: '📍' },
      ]" :key="tab.key"
        class="tab gap-1 font-medium"
        :class="tabActiva === tab.key ? 'tab-active' : ''"
        @click="tabActiva = tab.key">
        {{ tab.icon }} {{ tab.label }}
        <span v-if="tab.key === 'pedidos' && pedidosActivos.length" class="badge badge-primary badge-xs ml-0.5">{{ pedidosActivos.length }}</span>
      </button>
    </div>

    <!-- ══ RESUMEN ══════════════════════════════════════════════════════════ -->
    <div v-if="tabActiva === 'resumen'" class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <!-- Pedidos activos -->
        <div class="card bg-base-100 border border-base-300 shadow-sm cursor-pointer hover:border-primary/40 transition"
          @click="tabActiva = 'pedidos'">
          <div class="card-body p-4">
            <div class="flex justify-between items-center">
              <span class="text-sm text-base-content/60">Pedidos activos</span>
              <span class="text-xl">🚚</span>
            </div>
            <p class="text-3xl font-black mt-1">{{ pedidosActivos.length }}</p>
            <p class="text-xs text-base-content/40">Pendiente · Enviado</p>
          </div>
        </div>
        <!-- Último pedido -->
        <div class="card bg-base-100 border border-base-300 shadow-sm cursor-pointer hover:border-primary/40 transition"
          @click="tabActiva = 'pedidos'">
          <div class="card-body p-4">
            <div class="flex justify-between items-center">
              <span class="text-sm text-base-content/60">Último pedido</span>
              <span class="text-xl">🧾</span>
            </div>
            <template v-if="ultimoPedido">
              <p class="font-mono font-bold text-secondary mt-1">{{ ultimoPedido.numero }}</p>
              <p class="text-xs text-base-content/40">{{ formatFecha(ultimoPedido.createdAt) }} · {{ formatPrecio(ultimoPedido.total) }}</p>
            </template>
            <p v-else class="text-sm text-base-content/40 mt-2">Sin pedidos aún</p>
          </div>
        </div>
        <!-- Dirección -->
        <div class="card bg-base-100 border border-base-300 shadow-sm cursor-pointer hover:border-primary/40 transition"
          @click="tabActiva = 'direcciones'">
          <div class="card-body p-4">
            <div class="flex justify-between items-center">
              <span class="text-sm text-base-content/60">Dirección guardada</span>
              <span class="text-xl">📍</span>
            </div>
            <template v-if="direcciones.length">
              <p class="text-sm font-medium mt-1 line-clamp-1">{{ direcciones[0].alias }}</p>
              <p class="text-xs text-base-content/40 line-clamp-1">{{ direcciones[0].ciudad }}</p>
            </template>
            <p v-else class="text-xs text-base-content/40 mt-2">Ninguna guardada</p>
          </div>
        </div>
      </div>

      <!-- Accesos rápidos -->
      <div>
        <h2 class="text-sm font-bold text-base-content/60 uppercase tracking-wider mb-3">Accesos rápidos</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button @click="tabActiva = 'pedidos'" class="btn btn-outline btn-sm">📦 Mis Pedidos</button>
          <button @click="tabActiva = 'perfil'" class="btn btn-outline btn-sm">✏️ Editar perfil</button>
          <button @click="tabActiva = 'direcciones'" class="btn btn-outline btn-sm">📍 Direcciones</button>
          <NuxtLink to="/catalogo" class="btn btn-outline btn-sm">🛍️ Catálogo</NuxtLink>
        </div>
      </div>

      <!-- Actividad reciente -->
      <div v-if="pedidos.length">
        <h2 class="text-sm font-bold text-base-content/60 uppercase tracking-wider mb-3">Actividad reciente</h2>
        <div class="flex flex-col gap-2">
          <div v-for="p in pedidos.slice(0, 3)" :key="p.id"
            class="flex items-center gap-3 p-3 bg-base-100 border border-base-300 rounded-xl cursor-pointer hover:border-primary/40 transition"
            @click="tabActiva = 'pedidos'; pedidoAbierto = p.id">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-sm font-bold text-secondary">{{ p.numero }}</span>
                <span :class="['badge badge-xs', badgeColor(p.estado)]">{{ p.estado }}</span>
              </div>
              <p class="text-xs text-base-content/40">{{ formatFecha(p.createdAt) }}</p>
            </div>
            <span class="font-bold text-sm shrink-0">{{ formatPrecio(p.total) }}</span>
          </div>
        </div>
        <button @click="tabActiva = 'pedidos'" class="btn btn-ghost btn-sm mt-1 text-secondary">Ver todos →</button>
      </div>
    </div>

    <!-- ══ MIS PEDIDOS ══════════════════════════════════════════════════════ -->
    <div v-if="tabActiva === 'pedidos'" class="space-y-4">
      <!-- Filtros -->
      <div class="flex flex-wrap gap-2 items-center">
        <span class="text-sm font-medium text-base-content/60">Filtrar:</span>
        <button v-for="estado in estadosFiltro" :key="estado"
          class="btn btn-xs"
          :class="filtroEstado === estado ? 'btn-secondary' : 'btn-ghost border border-base-300'"
          @click="filtroEstado = estado">
          {{ estado }}
          <span v-if="estado !== 'Todos'" class="ml-0.5 opacity-60 text-[10px]">({{ pedidos.filter(p => p.estado === estado).length }})</span>
        </button>
      </div>

      <!-- Sin resultados -->
      <div v-if="pedidosFiltrados.length === 0" class="text-center py-16">
        <p class="text-4xl mb-3">📭</p>
        <p class="font-semibold">No hay pedidos {{ filtroEstado !== 'Todos' ? `con estado "${filtroEstado}"` : 'aún' }}</p>
        <button v-if="filtroEstado !== 'Todos'" @click="filtroEstado = 'Todos'" class="btn btn-ghost btn-sm mt-3">Ver todos</button>
        <NuxtLink v-else to="/catalogo" class="btn btn-secondary btn-sm mt-3">Ir al catálogo</NuxtLink>
      </div>

      <!-- Cards de pedidos -->
      <div v-for="pedido in pedidosFiltrados" :key="pedido.id" class="card bg-base-100 border border-base-300 shadow-sm">
        <!-- Cabecera -->
        <div class="card-body p-4 cursor-pointer" @click="pedidoAbierto = pedidoAbierto === pedido.id ? null : pedido.id">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-mono font-bold text-secondary">{{ pedido.numero }}</span>
              <span :class="['badge badge-sm', badgeColor(pedido.estado)]">{{ pedido.estado }}</span>
              <span :class="['badge badge-sm badge-outline', badgePago(pedido.estado_pago)]">{{ pedido.estado_pago }}</span>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right">
                <p class="font-bold">{{ formatPrecio(pedido.total) }}</p>
                <p class="text-xs text-base-content/40">{{ formatFecha(pedido.createdAt) }}</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-base-content/40 transition-transform" :class="{ 'rotate-180': pedidoAbierto === pedido.id }" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
              </svg>
            </div>
          </div>
        </div>

        <!-- Detalle expandible -->
        <div v-if="pedidoAbierto === pedido.id" class="border-t border-base-200">
          <!-- Productos -->
          <div class="px-4 pt-3 pb-2">
            <p class="text-xs font-bold text-base-content/40 uppercase tracking-wider mb-2">Productos</p>
            <div class="flex flex-col gap-2">
              <div v-for="d in pedido.detalles" :key="d.id" class="flex items-center gap-3">
                <img v-if="d.producto?.imagen_principal" :src="d.producto.imagen_principal" :alt="d.producto?.nombre"
                  class="w-10 h-10 object-cover rounded border border-base-200 shrink-0" />
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium truncate">{{ d.producto?.nombre || 'Producto no disponible' }}</p>
                  <p class="text-xs text-base-content/50">× {{ d.cantidad }} · {{ formatPrecio(d.precio_unitario) }}</p>
                </div>
                <p class="text-sm font-bold shrink-0">{{ formatPrecio(d.subtotal) }}</p>
              </div>
            </div>
          </div>

          <!-- Totales -->
          <div class="px-4 pb-3 border-t border-base-200 pt-2 text-sm space-y-1">
            <div class="flex justify-between text-base-content/60"><span>Subtotal</span><span>{{ formatPrecio(pedido.subtotal) }}</span></div>
            <div v-if="pedido.descuento > 0" class="flex justify-between text-success">
              <span>Descuento{{ pedido.codigo_cupon ? ` (${pedido.codigo_cupon})` : '' }}</span>
              <span>− {{ formatPrecio(pedido.descuento) }}</span>
            </div>
            <div class="flex justify-between text-base-content/60">
              <span>Envío</span>
              <span v-if="!pedido.costo_envio || pedido.costo_envio == 0" class="text-success">Gratis</span>
              <span v-else>{{ formatPrecio(pedido.costo_envio) }}</span>
            </div>
            <div class="flex justify-between font-bold pt-1 border-t border-base-200">
              <span>Total</span><span class="text-secondary">{{ formatPrecio(pedido.total) }}</span>
            </div>
          </div>

          <!-- Info entrega -->
          <div class="px-4 pb-2 text-xs text-base-content/50 space-y-0.5">
            <p v-if="pedido.metodo_pago"><span class="font-semibold">Método de pago:</span> {{ pedido.metodo_pago }}</p>
            <p v-if="pedido.direccion_entrega"><span class="font-semibold">Entrega:</span> {{ pedido.direccion_entrega }}</p>
            <p v-if="pedido.numero_guia"><span class="font-semibold">Guía:</span> {{ pedido.numero_guia }}{{ pedido.empresa_envio ? ` · ${pedido.empresa_envio}` : '' }}</p>
          </div>

          <!-- Acciones -->
          <div class="px-4 pb-4 pt-2 border-t border-base-200 flex flex-wrap gap-2">
            <button class="btn btn-xs btn-outline gap-1" @click="repetirPedido(pedido)">🔁 Repetir pedido</button>
            <a :href="`https://wa.me/50499661903?text=${encodeURIComponent(`Hola, tengo una consulta sobre mi pedido ${pedido.numero}`)}`"
              target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-success gap-1">
              💬 Consultar por WhatsApp
            </a>
            <NuxtLink v-if="pedido.numero_guia" :to="`/seguimiento?numero=${pedido.numero}`" class="btn btn-xs btn-ghost border border-base-300">
              📍 Seguimiento
            </NuxtLink>

            <!-- Subir comprobante -->
            <div v-if="pedido.metodo_pago === 'Transferencia' && pedido.estado_pago === 'Pendiente'"
              class="w-full mt-1 p-3 bg-warning/10 rounded-lg border border-warning/30">
              <p class="text-xs font-bold text-warning mb-2">📎 Sube tu comprobante de transferencia</p>
              <input type="file" accept="image/*,.pdf"
                class="file-input file-input-bordered file-input-xs w-full max-w-xs mb-2"
                @change="onComprobanteChange" />
              <div class="flex gap-2 items-center flex-wrap">
                <button class="btn btn-xs btn-warning" :disabled="!comprobanteArchivo || subiendoComprobante"
                  @click="subirComprobante(pedido.numero)">
                  <span v-if="subiendoComprobante" class="loading loading-spinner loading-xs mr-1"></span>
                  Enviar comprobante
                </button>
                <span v-if="comprobanteExito" class="text-xs text-success">{{ comprobanteExito }}</span>
                <span v-if="comprobanteError" class="text-xs text-error">{{ comprobanteError }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══ MI PERFIL ════════════════════════════════════════════════════════ -->
    <div v-if="tabActiva === 'perfil'" class="space-y-5">
      <!-- Datos personales -->
      <div class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-6">
          <h2 class="font-bold text-base mb-4">Datos personales</h2>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Nombre completo *</span></label>
              <input v-model="perfilForm.nombre" type="text" class="input input-bordered input-sm" placeholder="Tu nombre" maxlength="120" />
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Teléfono / WhatsApp</span></label>
              <input v-model="perfilForm.telefono" type="tel" class="input input-bordered input-sm" placeholder="+504 9999-9999" />
            </div>
            <div class="form-control sm:col-span-2">
              <label class="label"><span class="label-text text-sm font-medium">Email</span></label>
              <input v-model="perfilForm.email" type="email" class="input input-bordered input-sm" placeholder="correo@ejemplo.com" />
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Ciudad</span></label>
              <input v-model="perfilForm.ciudad" type="text" class="input input-bordered input-sm" placeholder="Tegucigalpa" />
            </div>
            <div class="form-control sm:col-span-2">
              <label class="label"><span class="label-text text-sm font-medium">Dirección</span></label>
              <input v-model="perfilForm.direccion" type="text" class="input input-bordered input-sm" placeholder="Colonia, calle y número" />
            </div>
          </div>
          <div class="flex items-center gap-3 mt-4 flex-wrap">
            <button class="btn btn-secondary btn-sm" :disabled="perfilGuardando" @click="guardarPerfil">
              <span v-if="perfilGuardando" class="loading loading-spinner loading-xs mr-1"></span>
              Guardar cambios
            </button>
            <span v-if="perfilExito" class="text-sm text-success">✓ {{ perfilExito }}</span>
            <span v-if="perfilError" class="text-sm text-error">{{ perfilError }}</span>
          </div>
        </div>
      </div>

      <!-- Contraseña -->
      <div v-if="cliente.email" class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-6">
          <div class="flex items-center justify-between mb-3">
            <h2 class="font-bold text-base">Contraseña</h2>
            <button class="btn btn-ghost btn-xs" @click="cambiandoPassword = !cambiandoPassword">
              {{ cambiandoPassword ? 'Cancelar' : 'Cambiar contraseña' }}
            </button>
          </div>
          <p v-if="!cambiandoPassword" class="text-base-content/40 text-sm">••••••••</p>
          <div v-else class="grid gap-3">
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Contraseña actual</span></label>
              <input v-model="pwForm.actual" type="password" class="input input-bordered input-sm" />
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Nueva contraseña</span></label>
              <input v-model="pwForm.nueva" type="password" class="input input-bordered input-sm" placeholder="Mínimo 8 caracteres" />
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Confirmar nueva contraseña</span></label>
              <input v-model="pwForm.confirmar" type="password" class="input input-bordered input-sm" />
            </div>
            <div class="flex gap-3 items-center flex-wrap">
              <button class="btn btn-secondary btn-sm" :disabled="pwGuardando" @click="guardarPassword">
                <span v-if="pwGuardando" class="loading loading-spinner loading-xs mr-1"></span>
                Actualizar contraseña
              </button>
              <span v-if="pwExito" class="text-sm text-success">✓ {{ pwExito }}</span>
              <span v-if="pwError" class="text-sm text-error">{{ pwError }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══ DIRECCIONES ══════════════════════════════════════════════════════ -->
    <div v-if="tabActiva === 'direcciones'" class="space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="font-bold text-base">Mis direcciones ({{ direcciones.length }})</h2>
        <button class="btn btn-secondary btn-sm" @click="abrirNuevaDireccion">+ Agregar</button>
      </div>

      <!-- Formulario -->
      <div v-if="showDirForm" class="card bg-base-100 border border-secondary/40 shadow-sm">
        <div class="card-body p-5">
          <h3 class="font-bold mb-3">{{ editandoDirId ? 'Editar dirección' : 'Nueva dirección' }}</h3>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Alias *</span></label>
              <input v-model="dirForm.alias" type="text" class="input input-bordered input-sm" placeholder="Casa, Trabajo…" maxlength="60" />
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text text-sm font-medium">Ciudad</span></label>
              <input v-model="dirForm.ciudad" type="text" class="input input-bordered input-sm" placeholder="Tegucigalpa" />
            </div>
            <div class="form-control sm:col-span-2">
              <label class="label"><span class="label-text text-sm font-medium">Dirección completa *</span></label>
              <input v-model="dirForm.direccion" type="text" class="input input-bordered input-sm" placeholder="Colonia, calle, número" />
            </div>
            <div class="form-control sm:col-span-2">
              <label class="label"><span class="label-text text-sm font-medium">Referencia <span class="opacity-50">(opcional)</span></span></label>
              <input v-model="dirForm.referencia" type="text" class="input input-bordered input-sm" placeholder="Frente al semáforo, casa azul…" maxlength="200" />
            </div>
            <div class="form-control sm:col-span-2">
              <label class="label cursor-pointer gap-3 justify-start">
                <input type="checkbox" v-model="dirForm.es_predeterminada" class="checkbox checkbox-secondary checkbox-sm" />
                <span class="label-text text-sm">Marcar como predeterminada</span>
              </label>
            </div>
          </div>
          <p v-if="dirError" class="text-sm text-error mt-1">{{ dirError }}</p>
          <div class="flex gap-2 mt-3">
            <button class="btn btn-secondary btn-sm" :disabled="dirGuardando" @click="guardarDireccion">
              <span v-if="dirGuardando" class="loading loading-spinner loading-xs mr-1"></span>
              Guardar
            </button>
            <button class="btn btn-ghost btn-sm" @click="showDirForm = false">Cancelar</button>
          </div>
        </div>
      </div>

      <!-- Sin direcciones -->
      <div v-if="!direcciones.length && !showDirForm" class="text-center py-12">
        <p class="text-4xl mb-3">📍</p>
        <p class="font-semibold">No tienes direcciones guardadas</p>
        <p class="text-sm text-base-content/50 mb-4">Agrégalas para agilizar tus próximos pedidos.</p>
        <button class="btn btn-secondary btn-sm" @click="abrirNuevaDireccion">Agregar dirección</button>
      </div>

      <!-- Lista de direcciones -->
      <div v-for="dir in direcciones" :key="dir.id"
        class="card bg-base-100 shadow-sm transition border"
        :class="dir.es_predeterminada ? 'border-secondary/60' : 'border-base-300'">
        <div class="card-body p-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <span class="font-bold text-sm">{{ dir.alias }}</span>
                <span v-if="dir.es_predeterminada" class="badge badge-secondary badge-xs">Predeterminada</span>
              </div>
              <p class="text-sm text-base-content/70">{{ dir.direccion }}</p>
              <p v-if="dir.ciudad" class="text-xs text-base-content/50">{{ dir.ciudad }}</p>
              <p v-if="dir.referencia" class="text-xs text-base-content/40 italic mt-0.5">{{ dir.referencia }}</p>
            </div>
            <div class="flex gap-1 shrink-0">
              <button v-if="!dir.es_predeterminada" title="Marcar como predeterminada" class="btn btn-ghost btn-xs" @click="marcarPredeterminada(dir.id)">⭐</button>
              <button title="Editar" class="btn btn-ghost btn-xs" @click="editarDireccion(dir)">✏️</button>
              <button title="Eliminar" class="btn btn-ghost btn-xs text-error" @click="eliminarDireccion(dir.id)">🗑️</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
