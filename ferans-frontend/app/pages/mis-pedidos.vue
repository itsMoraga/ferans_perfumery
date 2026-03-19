<script setup lang="ts">
useHead({ title: 'Mis Pedidos | Ferans Perfumería' })

const { isAuthenticated, inicializar } = useClienteAuth()
const config = useRuntimeConfig()

onMounted(async () => {
  await inicializar()
  if (!isAuthenticated.value) {
    await navigateTo('/cuenta/login?redirect=/mis-pedidos')
  }
})
</script>

<template>
  <!-- Esta página redirige a /cuenta si el usuario está autenticado. -->
  <!-- Si no lo está, redirige a /cuenta/login. -->
  <div class="flex justify-center items-center min-h-[40vh]">
    <span class="loading loading-spinner loading-lg text-secondary"></span>
  </div>
</template>

