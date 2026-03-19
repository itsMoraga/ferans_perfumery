<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const router = useRouter()
const route = useRoute()
const { cliente, isAuthenticated, logout, inicializar } = useClienteAuth()

const mobileMenuOpen = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')

// Mostrar búsqueda solo en /catalogo
const isEnCatalogo = computed(() => route.path === '/catalogo')

// Botón de retroceso en páginas internas
const showBackButton = computed(() =>
  route.path !== '/' &&
  route.path !== '/catalogo' &&
  !route.path.startsWith('/cuenta/login') &&
  !route.path.startsWith('/cuenta/registro') &&
  !route.path.startsWith('/admin')
)

onMounted(async () => {
  await inicializar()
})

const doSearch = () => {
  if (!searchQuery.value.trim()) return
  router.push({ path: '/catalogo', query: { buscar: searchQuery.value.trim() } })
  searchQuery.value = ''
  searchOpen.value = false
  mobileMenuOpen.value = false
}
</script>

<template>
  <div data-theme="ferans" class="min-h-screen bg-base-100">
    <!-- Navbar -->
    <header class="bg-base-100 border-b border-base-300 sticky top-0 z-50 shadow-sm">
      <div class="navbar max-w-7xl mx-auto px-4 lg:px-8">

        <!-- Logo -->
        <div class="navbar-start">
          <NuxtLink to="/" class="flex items-center gap-2 group">
            <span class="text-lg font-black tracking-tight text-base-content group-hover:text-secondary transition-colors">FERANS</span>
            <span class="text-secondary font-black text-lg">✦</span>
            <span class="text-xs font-light tracking-widest text-base-content/70 uppercase mt-0.5 hidden sm:inline">PERFUMERY</span>
          </NuxtLink>
        </div>

        <!-- Nav center -->
        <div class="navbar-center hidden md:flex gap-1 items-center">
          <NuxtLink to="/catalogo" class="btn btn-ghost btn-sm font-medium">Catálogo</NuxtLink>
        </div>

        <!-- Actions desktop -->
        <div class="navbar-end gap-1">
          <!-- Búsqueda desktop (solo en catálogo) -->
          <div v-if="isEnCatalogo" class="hidden md:flex items-center gap-1">
            <div v-if="searchOpen" class="flex items-center gap-1">
              <input v-model="searchQuery" type="text" placeholder="Buscar perfumes..."
                class="input input-bordered input-sm w-52"
                autofocus @keyup.enter="doSearch" @keyup.escape="searchOpen = false" />
              <button class="btn btn-primary btn-sm" @click="doSearch">Buscar</button>
              <button class="btn btn-ghost btn-sm" @click="searchOpen = false; searchQuery = ''">✕</button>
            </div>
            <button v-else class="btn btn-ghost btn-sm" @click="searchOpen = true" title="Buscar">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>

          <!-- WhatsApp -->
          <a href="https://wa.me/50499661903" target="_blank" rel="noopener noreferrer"
            class="btn btn-ghost btn-sm hidden sm:flex gap-1.5 text-green-600 hover:bg-green-50" title="Contáctanos por WhatsApp">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            <span class="text-xs font-medium hidden lg:inline">WhatsApp</span>
          </a>

          <!-- Carrito flotante -->
          <div class="dropdown dropdown-end">
            <label tabindex="0" role="button" class="btn btn-ghost btn-sm gap-1.5">
              <div class="indicator">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span v-if="cart.itemCount > 0" class="badge badge-primary badge-xs indicator-item">{{ cart.itemCount }}</span>
              </div>
              <span class="hidden sm:inline text-sm">Carrito</span>
            </label>
            <div tabindex="0" class="dropdown-content z-[100] bg-base-100 shadow-2xl border border-base-300 rounded-2xl mt-3 w-80 overflow-hidden">
              <div v-if="!cart.itemCount" class="p-6 text-center">
                <div class="text-3xl mb-2">🛒</div>
                <p class="text-sm text-base-content/50">Tu carrito está vacío</p>
                <NuxtLink to="/catalogo" class="btn btn-ghost btn-sm mt-3">Ver catálogo</NuxtLink>
              </div>
              <div v-else>
                <div class="max-h-60 overflow-y-auto divide-y divide-base-200">
                  <div v-for="item in cart.items" :key="item.id" class="flex items-center gap-3 px-4 py-3">
                    <img v-if="item.image" :src="item.image" :alt="item.name"
                      class="w-10 h-10 object-cover rounded-lg shrink-0 border border-base-200" />
                    <div class="flex-1 min-w-0">
                      <p class="text-xs font-medium line-clamp-1">{{ item.name }}</p>
                      <p class="text-xs text-base-content/50">× {{ item.quantity }} · L {{ item.price.toLocaleString('es-HN') }}</p>
                    </div>
                    <p class="text-xs font-bold shrink-0">L {{ (item.price * item.quantity).toLocaleString('es-HN') }}</p>
                  </div>
                </div>
                <div class="px-4 py-3 border-t border-base-200">
                  <div class="flex justify-between items-center mb-2">
                    <span class="text-sm font-bold">Total</span>
                    <span class="text-sm font-black text-secondary">L {{ cart.subtotal.toLocaleString('es-HN', { minimumFractionDigits: 2 }) }}</span>
                  </div>
                  <NuxtLink to="/carrito" class="btn btn-secondary btn-sm w-full font-bold">
                    Ver carrito ({{ cart.itemCount }}) →
                  </NuxtLink>
                </div>
              </div>
            </div>
          </div>

          <!-- Cuenta: autenticado → dropdown; no autenticado → botón Ingresar -->
          <div v-if="isAuthenticated" class="dropdown dropdown-end hidden md:block">
            <div tabindex="0" role="button" class="btn btn-ghost btn-sm gap-1.5">
              <div class="avatar placeholder" v-if="!cliente?.foto_perfil">
                <div class="bg-secondary text-white rounded-full w-7 h-7 text-xs font-bold flex items-center justify-center">
                  {{ cliente?.nombre?.charAt(0).toUpperCase() }}
                </div>
              </div>
              <img v-else :src="cliente.foto_perfil" :alt="cliente.nombre" class="w-7 h-7 rounded-full object-cover" />
              <span class="text-sm max-w-[100px] truncate">{{ cliente?.nombre?.split(' ')[0] }}</span>
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
            <ul tabindex="0" class="dropdown-content menu bg-base-100 rounded-box shadow-lg border border-base-300 z-50 w-48 mt-1 p-1">
              <li class="px-3 py-2 border-b border-base-200">
                <span class="text-xs text-base-content/50 font-medium block truncate">{{ cliente?.email || cliente?.telefono }}</span>
              </li>
              <li><NuxtLink to="/cuenta" class="hover:bg-base-200 rounded px-3 py-2 text-sm">Mi cuenta</NuxtLink></li>
              <li><NuxtLink to="/cuenta" class="hover:bg-base-200 rounded px-3 py-2 text-sm">Mis pedidos</NuxtLink></li>
              <li class="border-t border-base-200 mt-1">
                <button @click="logout" class="hover:bg-base-200 rounded px-3 py-2 text-sm text-error w-full text-left">Cerrar sesión</button>
              </li>
            </ul>
          </div>
          <NuxtLink v-else to="/cuenta/login" class="btn btn-ghost btn-sm hidden md:flex gap-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            Ingresar
          </NuxtLink>

          <!-- Búsqueda móvil (solo en catálogo) -->
          <button v-if="isEnCatalogo" class="btn btn-ghost btn-sm md:hidden" @click="searchOpen = !searchOpen">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          <!-- Hamburger mobile -->
          <button class="btn btn-ghost btn-sm md:hidden" @click="mobileMenuOpen = !mobileMenuOpen">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Barra de búsqueda móvil -->
      <div v-if="searchOpen" class="md:hidden border-t border-base-300 px-4 py-2 bg-base-100">
        <form class="flex gap-2" @submit.prevent="doSearch">
          <input v-model="searchQuery" type="text" placeholder="Buscar perfumes..."
            class="input input-bordered input-sm flex-1" autofocus />
          <button type="submit" class="btn btn-primary btn-sm">Buscar</button>
        </form>
      </div>
    </header>

    <!-- Overlay oscuro -->
    <Transition
      enter-active-class="transition-opacity duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0">
      <div v-if="mobileMenuOpen"
        class="fixed inset-0 bg-black/50 z-40 md:hidden"
        @click="mobileMenuOpen = false">
      </div>
    </Transition>

    <!-- Sidebar deslizable desde la derecha -->
    <Transition
      enter-active-class="transition-transform duration-300 ease-out"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition-transform duration-200 ease-in"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full">
      <aside v-if="mobileMenuOpen"
        class="fixed top-0 right-0 h-full w-72 max-w-[85vw] bg-base-100 z-50 md:hidden shadow-2xl flex flex-col">
        <!-- Header del sidebar -->
        <div class="flex items-center justify-between px-5 py-4 border-b border-base-200">
          <NuxtLink to="/" class="flex items-center gap-1.5" @click="mobileMenuOpen = false">
            <span class="font-black tracking-tight text-base-content">FERANS</span>
            <span class="text-secondary font-black">✶</span>
          </NuxtLink>
          <button class="btn btn-ghost btn-sm btn-circle" @click="mobileMenuOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- Info del cliente autenticado -->
        <div v-if="isAuthenticated && cliente" class="px-5 py-3 border-b border-base-200 bg-base-200/50">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-secondary flex items-center justify-center">
              <img v-if="cliente.foto_perfil" :src="cliente.foto_perfil" :alt="cliente.nombre" class="w-full h-full object-cover" />
              <span v-else class="text-white font-bold text-sm">{{ cliente.nombre?.charAt(0).toUpperCase() }}</span>
            </div>
            <div class="min-w-0">
              <p class="text-sm font-bold truncate">{{ cliente.nombre }}</p>
              <p class="text-xs text-base-content/50 truncate">{{ cliente.email || cliente.telefono }}</p>
            </div>
          </div>
        </div>

        <!-- Nav links -->
        <nav class="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-0.5">
          <NuxtLink to="/catalogo"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-base-200 transition-colors"
            @click="mobileMenuOpen = false">
            🛍️ <span>Catálogo</span>
          </NuxtLink>
          <NuxtLink v-if="isAuthenticated" to="/cuenta"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-base-200 transition-colors"
            @click="mobileMenuOpen = false">
            👤 <span>Mi cuenta</span>
          </NuxtLink>
          <NuxtLink v-if="isAuthenticated" to="/cuenta?tab=pedidos"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-base-200 transition-colors"
            @click="mobileMenuOpen = false">
            📦 <span>Mis pedidos</span>
          </NuxtLink>
          <NuxtLink v-if="!isAuthenticated" to="/cuenta/login"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-base-200 transition-colors"
            @click="mobileMenuOpen = false">
            👤 <span>Iniciar sesión</span>
          </NuxtLink>
          <NuxtLink v-if="!isAuthenticated" to="/cuenta/registro"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-base-200 transition-colors"
            @click="mobileMenuOpen = false">
            ✨ <span>Crear cuenta</span>
          </NuxtLink>

          <div class="border-t border-base-200 my-2"></div>

          <a href="https://wa.me/50499661903" target="_blank" rel="noopener noreferrer"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-green-600 hover:bg-green-50 transition-colors"
            @click="mobileMenuOpen = false">
            💬 <span>WhatsApp</span>
          </a>
          <a href="https://www.instagram.com/feranshn/" target="_blank" rel="noopener noreferrer"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-pink-50 hover:text-pink-600 transition-colors"
            @click="mobileMenuOpen = false">
            📸 <span>Instagram @feranshn</span>
          </a>

          <button v-if="isAuthenticated" @click="logout(); mobileMenuOpen = false"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-error hover:bg-error/10 transition-colors w-full text-left mt-2">
            🚪 <span>Cerrar sesión</span>
          </button>
        </nav>
      </aside>
    </Transition>

    <!-- Contenido -->
    <main class="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <!-- Botón de retroceso -->
      <div v-if="showBackButton" class="mb-4">
        <button @click="router.back()"
          class="btn btn-ghost btn-sm gap-1.5 text-base-content/60 hover:text-base-content -ml-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
          </svg>
          Volver
        </button>
      </div>
      <slot />
    </main>

    <!-- Footer -->
    <footer class="bg-base-200 border-t border-base-300 mt-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div class="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <!-- Marca -->
          <div>
            <p class="font-black text-lg mb-1">FERANS <span class="text-secondary">✦</span> PERFUMERY</p>
            <p class="text-sm text-base-content/60 mb-4">Fragancias auténticas para cada personalidad. Honduras.</p>
            <div class="flex gap-2 flex-wrap">
              <a href="https://wa.me/50499661903" target="_blank" rel="noopener noreferrer"
                class="btn btn-ghost btn-sm text-green-600 hover:bg-green-50">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                WhatsApp
              </a>
              <a href="https://www.instagram.com/feranshn/" target="_blank" rel="noopener noreferrer"
                class="btn btn-ghost btn-sm hover:text-pink-600 hover:bg-pink-50">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
                Instagram
              </a>
            </div>
          </div>

          <!-- Navegación -->
          <div>
            <p class="font-bold text-sm uppercase tracking-wider mb-4 text-base-content/70">Tienda</p>
            <ul class="space-y-2 text-sm">
              <li><NuxtLink to="/catalogo" class="text-base-content/70 hover:text-base-content transition-colors">Catálogo</NuxtLink></li>
              <li><NuxtLink to="/catalogo?genero=Hombre" class="text-base-content/70 hover:text-base-content transition-colors">Perfumes Hombre</NuxtLink></li>
              <li><NuxtLink to="/catalogo?genero=Mujer" class="text-base-content/70 hover:text-base-content transition-colors">Perfumes Mujer</NuxtLink></li>
              <li><NuxtLink to="/catalogo?genero=Unisex" class="text-base-content/70 hover:text-base-content transition-colors">Unisex</NuxtLink></li>
            </ul>
          </div>

          <!-- Ayuda -->
          <div>
            <p class="font-bold text-sm uppercase tracking-wider mb-4 text-base-content/70">Ayuda</p>
            <ul class="space-y-2 text-sm">
              <li><NuxtLink to="/cuenta?tab=pedidos" class="text-base-content/70 hover:text-base-content transition-colors">Mis pedidos</NuxtLink></li>
              <li><NuxtLink to="/cuenta" class="text-base-content/70 hover:text-base-content transition-colors">Mi cuenta</NuxtLink></li>
              <li><a href="https://wa.me/50499661903" target="_blank" rel="noopener noreferrer" class="text-base-content/70 hover:text-base-content transition-colors">Contacto</a></li>
            </ul>
          </div>

          <!-- Contacto -->
          <div>
            <p class="font-bold text-sm uppercase tracking-wider mb-4 text-base-content/70">Contacto</p>
            <ul class="space-y-2 text-sm text-base-content/70">
              <li>📍 Honduras</li>
              <li>📞 +504 9966-1903</li>
              <li>
                <a href="https://www.instagram.com/feranshn/" target="_blank" rel="noopener noreferrer"
                  class="hover:text-pink-500 transition-colors">
                  📸 @feranshn
                </a>
              </li>
              <li class="text-xs mt-3">Envíos a todo el país</li>
            </ul>
          </div>
        </div>

        <div class="border-t border-base-300 mt-8 pt-6 text-xs text-base-content/50 flex flex-wrap justify-between gap-2">
          <p>© {{ new Date().getFullYear() }} Ferans Perfumery · Honduras · Todos los derechos reservados</p>
          <p>Pagos: WhatsApp · Transferencia · PayPal</p>
        </div>
      </div>
    </footer>
  </div>
</template>
