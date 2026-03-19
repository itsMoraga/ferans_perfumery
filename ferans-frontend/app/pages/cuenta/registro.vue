<script setup lang="ts">
useHead({ title: 'Crear cuenta | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { registrar, cargando } = useClienteAuth()

const nombre = ref('')
const telefonoDigitos = ref('')
const email = ref('')
const password = ref('')
const confirmarPassword = ref('')
const ciudad = ref('')
const errorMsg = ref('')
const successMsg = ref('')
const mostrarPassword = ref(false)

// Teléfono Honduras: XXXX-XXXX con prefijo fijo +504
const telefonoCompleto = computed(() =>
  telefonoDigitos.value ? `+504${telefonoDigitos.value}` : ''
)
const soloNumerosTel = (e: KeyboardEvent) => {
  if (!/^[0-9]$/.test(e.key) && !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
    e.preventDefault()
  }
}
const formatearTelefono = () => {
  let val = telefonoDigitos.value.replace(/\D/g, '').substring(0, 8)
  if (val.length > 4) val = val.substring(0, 4) + '-' + val.substring(4)
  telefonoDigitos.value = val
}

async function handleRegistro() {
  errorMsg.value = ''
  successMsg.value = ''

  if (!nombre.value.trim() || !telefonoDigitos.value || !password.value) {
    errorMsg.value = 'Nombre, teléfono y contraseña son obligatorios'
    return
  }
  if (!/^[a-záéíóúüñA-ZÁÉÍÓÚÜÑ\s]{2,}$/.test(nombre.value.trim())) {
    errorMsg.value = 'El nombre solo puede contener letras y espacios'
    return
  }
  const digitsOnly = telefonoDigitos.value.replace('-', '')
  if (digitsOnly.length !== 8) {
    errorMsg.value = 'Ingresa un número de teléfono válido (XXXX-XXXX)'
    return
  }
  if (ciudad.value.trim() && !/^[a-záéíóúüñA-ZÁÉÍÓÚÜÑ\s]+$/.test(ciudad.value.trim())) {
    errorMsg.value = 'La ciudad solo puede contener letras y espacios'
    return
  }
  if (password.value.length < 8) {
    errorMsg.value = 'La contraseña debe tener al menos 8 caracteres'
    return
  }
  if (confirmarPassword.value && password.value !== confirmarPassword.value) {
    errorMsg.value = 'Las contraseñas no coinciden'
    return
  }

  try {
    const res = await registrar({
      nombre: nombre.value.trim(),
      telefono: telefonoCompleto.value,
      email: email.value.trim() || undefined,
      password: password.value,
      ciudad: ciudad.value.trim() || undefined,
    })
    successMsg.value = res.message || 'Cuenta creada exitosamente.'
    if (email.value) {
      successMsg.value += ' Revisa tu correo para verificar tu cuenta.'
    }
    await navigateTo('/cuenta')
  } catch (err: any) {
    const msg = err?.data?.message || err?.message || ''
    if (msg.includes('email')) errorMsg.value = 'Ese email ya está registrado'
    else if (msg.includes('teléfono') || msg.includes('telefono')) errorMsg.value = 'Ese teléfono ya está registrado'
    else errorMsg.value = 'Error al crear la cuenta. Intenta de nuevo.'
  }
}
</script>

<template>
  <div class="min-h-screen bg-base-200 flex items-center justify-center px-4 py-16">
    <div class="card bg-base-100 shadow-lg w-full max-w-md">
      <div class="card-body gap-5">
        <!-- Header -->
        <div class="text-center">
          <NuxtLink to="/" class="inline-flex items-center gap-2 mb-4">
            <span class="text-xl font-black tracking-tight">FERANS</span>
            <span class="text-secondary font-black text-xl">✦</span>
          </NuxtLink>
          <h1 class="text-2xl font-bold">Crear cuenta</h1>
          <p class="text-base-content/60 text-sm mt-1">Accede a tu historial de pedidos y más</p>
        </div>

        <!-- Alertas -->
        <div v-if="errorMsg" class="alert alert-error text-sm py-2">{{ errorMsg }}</div>
        <div v-if="successMsg" class="alert alert-success text-sm py-2">{{ successMsg }}</div>

        <form @submit.prevent="handleRegistro" class="flex flex-col gap-4">
          <!-- Nombre -->
          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Nombre completo *</span></div>
            <input v-model="nombre" type="text" placeholder="Tu nombre" class="input input-bordered w-full" required autocomplete="name" />
          </label>

          <!-- Teléfono Honduras -->
          <div class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Teléfono *</span></div>
            <div class="join w-full">
              <span class="join-item btn btn-disabled font-mono text-sm bg-base-200 border border-base-300 px-3">+504</span>
              <input
                v-model="telefonoDigitos"
                type="tel"
                placeholder="9999-9999"
                class="input input-bordered join-item flex-1 font-mono"
                maxlength="9"
                required
                autocomplete="tel"
                @input="formatearTelefono"
                @keypress="soloNumerosTel"
              />
            </div>
            <div class="label pt-1"><span class="label-text-alt text-xs text-base-content/50">Formato: 9999-9999</span></div>
          </div>

          <!-- Email (opcional) -->
          <label class="form-control">
            <div class="label pb-1">
              <span class="label-text text-sm font-medium">Email</span>
              <span class="label-text-alt text-xs text-base-content/50">opcional, para verificación</span>
            </div>
            <input v-model="email" type="email" placeholder="tu@email.com" class="input input-bordered w-full" autocomplete="email" />
          </label>

          <!-- Ciudad -->
          <label class="form-control">
            <div class="label pb-1">
              <span class="label-text text-sm font-medium">Ciudad</span>
              <span class="label-text-alt text-xs text-base-content/50">opcional</span>
            </div>
            <input v-model="ciudad" type="text" placeholder="Tegucigalpa" class="input input-bordered w-full" autocomplete="address-level2" />
          </label>

          <!-- Contraseña -->
          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Contraseña *</span></div>
            <div class="relative">
              <input
                v-model="password"
                :type="mostrarPassword ? 'text' : 'password'"
                placeholder="Mínimo 8 caracteres"
                class="input input-bordered w-full pr-10"
                required
                autocomplete="new-password"
              />
              <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content" @click="mostrarPassword = !mostrarPassword">
                <svg v-if="!mostrarPassword" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21"/></svg>
              </button>
            </div>
          </label>

          <!-- Confirmar contraseña -->
          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Confirmar contraseña *</span></div>
            <input v-model="confirmarPassword" :type="mostrarPassword ? 'text' : 'password'" placeholder="Repite tu contraseña" class="input input-bordered w-full" required autocomplete="new-password" />
          </label>

          <button type="submit" class="btn bg-secondary text-white border-0 hover:bg-secondary/90 w-full mt-2" :disabled="cargando">
            <span v-if="cargando" class="loading loading-spinner loading-sm"></span>
            <span v-else>Crear cuenta</span>
          </button>
        </form>

        <p class="text-center text-sm text-base-content/60">
          ¿Ya tienes cuenta?
          <NuxtLink to="/cuenta/login" class="text-secondary font-medium hover:underline">Inicia sesión</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
