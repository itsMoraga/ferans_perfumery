<script setup lang="ts">
// Esta página recibe el token de Google OAuth desde el backend via URL fragment
// Ejemplo: /cuenta/google-callback#token=xxxx
useHead({ title: 'Autenticando con Google... | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { guardarTokenGoogle } = useClienteAuth()
const error = ref(false)

onMounted(async () => {
  // El token viene en el fragment (hash) de la URL para evitar que sea logueado por servidores
  const hash = window.location.hash // '#token=xxx'
  const params = new URLSearchParams(hash.replace('#', ''))
  const token = params.get('token')

  if (!token) {
    error.value = true
    return
  }

  try {
    await guardarTokenGoogle(token)
    await navigateTo('/cuenta')
  } catch {
    error.value = true
  }
})
</script>

<template>
  <div class="min-h-screen bg-base-200 flex items-center justify-center px-4">
    <div class="card bg-base-100 shadow-lg w-full max-w-sm text-center">
      <div class="card-body gap-6">
        <template v-if="!error">
          <span class="loading loading-spinner loading-lg text-secondary mx-auto"></span>
          <p class="text-base-content/60">Autenticando con Google...</p>
        </template>
        <template v-else>
          <div class="text-5xl">❌</div>
          <h1 class="text-xl font-bold text-error">Error de autenticación</h1>
          <p class="text-base-content/70 text-sm">No pudimos completar el inicio de sesión con Google.</p>
          <NuxtLink to="/cuenta/login" class="btn btn-outline w-full">Volver al inicio</NuxtLink>
        </template>
      </div>
    </div>
  </div>
</template>
