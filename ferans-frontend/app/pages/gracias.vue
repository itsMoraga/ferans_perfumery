<script setup lang="ts">
const route = useRoute()
const numeroPedido = computed(() => route.query.pedido as string || '')
</script>

<template>
  <div class="min-h-[60vh] flex items-center justify-center">
    <div class="text-center max-w-md">
      <div class="text-7xl mb-6">🎉</div>
      <h1 class="text-3xl font-black mb-2">¡Pedido recibido!</h1>
      <p v-if="numeroPedido" class="text-base-content/60 mb-1">
        Número de pedido:
      </p>
      <p v-if="numeroPedido" class="text-2xl font-black text-primary mb-6">
        #{{ numeroPedido }}
      </p>
      <p class="text-base-content/70 mb-8">
        Nos pondremos en contacto contigo pronto para coordinar la entrega.
        Si elegiste WhatsApp, revisa tu chat.
      </p>
      <div class="flex flex-wrap gap-3 justify-center">
        <NuxtLink to="/mis-pedidos" class="btn btn-primary">Ver mis pedidos</NuxtLink>
        <NuxtLink to="/catalogo" class="btn btn-ghost">Seguir comprando</NuxtLink>
      </div>
    </div>
  </div>
</template>
