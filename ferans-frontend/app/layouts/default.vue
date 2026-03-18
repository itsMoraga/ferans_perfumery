<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div class="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <NuxtLink to="/" class="text-xl font-black tracking-tight text-stone-900">
          FERANS PERFUMERY
        </NuxtLink>

        <nav class="flex items-center gap-2 sm:gap-3">
          <NuxtLink to="/catalogo" class="button-soft">Catalogo</NuxtLink>
          <NuxtLink to="/mis-pedidos" class="button-soft">Mis pedidos</NuxtLink>
          <NuxtLink to="/carrito" class="button-soft">Carrito ({{ cart.itemCount }})</NuxtLink>
          <NuxtLink to="/seguimiento" class="button-soft">Seguimiento</NuxtLink>
          <NuxtLink to="/admin/login" class="button-soft">Login admin</NuxtLink>
          <NuxtLink to="/admin/inventario" class="button-soft">Inventario</NuxtLink>
          <NuxtLink to="/admin" class="button-brand">Admin</NuxtLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <slot />
    </main>
  </div>
</template>
