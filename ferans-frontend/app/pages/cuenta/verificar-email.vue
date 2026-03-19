<script setup lang="ts">
useHead({ title: 'Verificar email | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { verificarEmail } = useClienteAuth()
const route = useRoute()

const estado = ref<'cargando' | 'ok' | 'error'>('cargando')
const mensaje = ref('')

onMounted(async () => {
  const token = route.query.token as string | undefined
  if (!token) {
    estado.value = 'error'
    mensaje.value = 'Enlace de verificación inválido.'
    return
  }
  try {
    await verificarEmail(token)
    estado.value = 'ok'
    mensaje.value = '¡Tu email fue verificado correctamente!'
  } catch (err: any) {
    estado.value = 'error'
    mensaje.value = err?.data?.message || 'El enlace es inválido o ya fue utilizado.'
  }
})
</script>

<template>
  <div class="min-h-screen bg-base-200 flex items-center justify-center px-4">
    <div class="card bg-base-100 shadow-lg w-full max-w-sm text-center">
      <div class="card-body gap-6">
        <!-- Cargando -->
        <template v-if="estado === 'cargando'">
          <span class="loading loading-spinner loading-lg text-secondary mx-auto"></span>
          <p class="text-base-content/60">Verificando tu email...</p>
        </template>

        <!-- OK -->
        <template v-else-if="estado === 'ok'">
          <div class="text-5xl">✅</div>
          <h1 class="text-xl font-bold text-success">Email verificado</h1>
          <p class="text-base-content/70 text-sm">{{ mensaje }}</p>
          <NuxtLink to="/cuenta" class="btn bg-secondary text-white border-0 w-full">
            Ir a mi cuenta
          </NuxtLink>
        </template>

        <!-- Error -->
        <template v-else>
          <div class="text-5xl">❌</div>
          <h1 class="text-xl font-bold text-error">Error de verificación</h1>
          <p class="text-base-content/70 text-sm">{{ mensaje }}</p>
          <NuxtLink to="/cuenta/login" class="btn btn-outline w-full">Volver al inicio</NuxtLink>
        </template>
      </div>
    </div>
  </div>
</template>
