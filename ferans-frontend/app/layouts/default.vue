<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const mobileMenuOpen = ref(false)
</script>

<template>
  <div data-theme="ferans" class="min-h-screen bg-base-100">
    <!-- Navbar -->
    <header class="navbar bg-base-100 border-b border-base-300 sticky top-0 z-50 shadow-sm px-4 lg:px-8">
      <!-- Logo -->
      <div class="navbar-start">
        <NuxtLink to="/" class="flex items-center gap-2 group">
          <span class="text-lg font-black tracking-tight text-base-content group-hover:text-secondary transition-colors">
            FERANS
          </span>
          <span class="text-secondary font-black text-lg">✦</span>
          <span class="text-lg font-light tracking-widest text-base-content/70 uppercase text-xs mt-0.5">
            PERFUMERY
          </span>
        </NuxtLink>
      </div>

      <!-- Nav desktop -->
      <div class="navbar-center hidden md:flex">
        <ul class="menu menu-horizontal px-1 gap-1">
          <li><NuxtLink to="/catalogo" class="font-medium text-sm">Catálogo</NuxtLink></li>
          <li><NuxtLink to="/mis-pedidos" class="font-medium text-sm">Mis pedidos</NuxtLink></li>
        </ul>
      </div>

      <!-- Carrito + mobile menu -->
      <div class="navbar-end gap-2">
        <!-- Carrito -->
        <NuxtLink to="/carrito" class="btn btn-ghost btn-sm gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span class="font-semibold text-sm" v-if="cart.itemCount > 0">
            <span class="badge badge-primary badge-sm">{{ cart.itemCount }}</span>
          </span>
          <span class="hidden sm:inline text-sm">Carrito</span>
        </NuxtLink>

        <!-- Hamburger mobile -->
        <button class="btn btn-ghost btn-sm md:hidden" @click="mobileMenuOpen = !mobileMenuOpen">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Mobile menu -->
    <div v-if="mobileMenuOpen" class="md:hidden bg-base-100 border-b border-base-300 px-4 py-3 flex flex-col gap-2 text-sm font-medium">
      <NuxtLink to="/catalogo" class="py-2" @click="mobileMenuOpen = false">Catálogo</NuxtLink>
      <NuxtLink to="/mis-pedidos" class="py-2" @click="mobileMenuOpen = false">Mis pedidos</NuxtLink>
      <NuxtLink to="/carrito" class="py-2" @click="mobileMenuOpen = false">Carrito ({{ cart.itemCount }})</NuxtLink>
    </div>

    <!-- Contenido -->
    <main class="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <slot />
    </main>

    <!-- Footer -->
    <footer class="footer footer-center bg-base-200 border-t border-base-300 p-6 mt-16 text-base-content/60 text-xs">
      <p>© {{ new Date().getFullYear() }} Ferans Perfumery · Honduras · Todos los derechos reservados</p>
    </footer>
  </div>
</template>
