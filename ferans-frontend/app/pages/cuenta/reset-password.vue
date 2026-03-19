<script setup lang="ts">
useHead({ title: 'Restablecer contraseña | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { olvideMiPassword, restablecerPassword } = useClienteAuth()
const route = useRoute()

// Si hay ?token= en la URL, mostramos el form de nueva contraseña
const tokenParam = computed(() => route.query.token as string | undefined)
const modo = computed<'solicitar' | 'restablecer'>(() =>
  tokenParam.value ? 'restablecer' : 'solicitar'
)

const email = ref('')
const password = ref('')
const confirmar = ref('')
const cargando = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

async function handleSolicitar() {
  errorMsg.value = ''
  if (!email.value) { errorMsg.value = 'Ingresa tu email'; return }
  cargando.value = true
  try {
    await olvideMiPassword(email.value)
    successMsg.value = 'Si ese email está registrado, recibirás un enlace en los próximos minutos.'
  } catch {
    errorMsg.value = 'Error al enviar el email. Intenta de nuevo.'
  } finally {
    cargando.value = false
  }
}

async function handleRestablecer() {
  errorMsg.value = ''
  if (!password.value || password.value.length < 6) {
    errorMsg.value = 'La contraseña debe tener al menos 6 caracteres'
    return
  }
  if (password.value !== confirmar.value) {
    errorMsg.value = 'Las contraseñas no coinciden'
    return
  }
  cargando.value = true
  try {
    await restablecerPassword(tokenParam.value!, password.value)
    successMsg.value = 'Contraseña actualizada correctamente.'
    setTimeout(() => navigateTo('/cuenta/login'), 2000)
  } catch (err: any) {
    errorMsg.value = err?.data?.message || 'El enlace es inválido o ha expirado.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-base-200 flex items-center justify-center px-4 py-16">
    <div class="card bg-base-100 shadow-lg w-full max-w-md">
      <div class="card-body gap-6">
        <div class="text-center">
          <NuxtLink to="/" class="inline-flex items-center gap-2 mb-4">
            <span class="text-xl font-black tracking-tight">FERANS</span>
            <span class="text-secondary font-black text-xl">✦</span>
          </NuxtLink>
          <h1 class="text-2xl font-bold">
            {{ modo === 'solicitar' ? '¿Olvidaste tu contraseña?' : 'Nueva contraseña' }}
          </h1>
          <p class="text-base-content/60 text-sm mt-1">
            {{ modo === 'solicitar'
              ? 'Ingresa tu email y te enviamos un enlace para restablecerla.'
              : 'Crea una nueva contraseña para tu cuenta.' }}
          </p>
        </div>

        <!-- Alertas -->
        <div v-if="errorMsg" class="alert alert-error text-sm py-2">{{ errorMsg }}</div>
        <div v-if="successMsg" class="alert alert-success text-sm py-2">{{ successMsg }}</div>

        <!-- Formulario: solicitar enlace -->
        <form v-if="modo === 'solicitar' && !successMsg" @submit.prevent="handleSolicitar" class="flex flex-col gap-4">
          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Email de tu cuenta</span></div>
            <input v-model="email" type="email" placeholder="tu@email.com" class="input input-bordered w-full" required autocomplete="email" />
          </label>
          <button type="submit" class="btn bg-secondary text-white border-0 hover:bg-secondary/90 w-full" :disabled="cargando">
            <span v-if="cargando" class="loading loading-spinner loading-sm"></span>
            <span v-else>Enviar enlace</span>
          </button>
        </form>

        <!-- Formulario: nueva contraseña -->
        <form v-if="modo === 'restablecer' && !successMsg" @submit.prevent="handleRestablecer" class="flex flex-col gap-4">
          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Nueva contraseña</span></div>
            <input v-model="password" type="password" placeholder="Mínimo 6 caracteres" class="input input-bordered w-full" required autocomplete="new-password" />
          </label>
          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Confirmar contraseña</span></div>
            <input v-model="confirmar" type="password" placeholder="Repite tu contraseña" class="input input-bordered w-full" required autocomplete="new-password" />
          </label>
          <button type="submit" class="btn bg-secondary text-white border-0 hover:bg-secondary/90 w-full" :disabled="cargando">
            <span v-if="cargando" class="loading loading-spinner loading-sm"></span>
            <span v-else>Actualizar contraseña</span>
          </button>
        </form>

        <p class="text-center text-sm text-base-content/60">
          <NuxtLink to="/cuenta/login" class="text-secondary hover:underline">← Volver al inicio de sesión</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
