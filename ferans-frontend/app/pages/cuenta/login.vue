<script setup lang="ts">
useHead({ title: 'Iniciar sesión | Ferans Perfumería' })
definePageMeta({ layout: 'default' })

const { login, loginConGoogle, cargando } = useClienteAuth()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const errorMsg = ref('')
const mostrarPassword = ref(false)

const googleError = computed(() => route.query.error === 'google')

async function handleLogin() {
  errorMsg.value = ''
  if (!email.value || !password.value) {
    errorMsg.value = 'Completa todos los campos'
    return
  }
  try {
    await login(email.value, password.value)
    const redirect = route.query.redirect as string | undefined
    await navigateTo(redirect || '/cuenta')
  } catch (err: any) {
    const msg = err?.data?.message || err?.message || ''
    if (msg.includes('contraseña') || msg.includes('incorrect') || err?.status === 401) {
      errorMsg.value = 'Email o contraseña incorrectos'
    } else {
      errorMsg.value = 'Error al iniciar sesión. Intenta de nuevo.'
    }
  }
}
</script>

<template>
  <div class="min-h-screen bg-base-200 flex items-center justify-center px-4 py-16">
    <div class="card bg-base-100 shadow-lg w-full max-w-md">
      <div class="card-body gap-6">
        <!-- Header -->
        <div class="text-center">
          <NuxtLink to="/" class="inline-flex items-center gap-2 mb-4">
            <span class="text-xl font-black tracking-tight">FERANS</span>
            <span class="text-secondary font-black text-xl">✦</span>
          </NuxtLink>
          <h1 class="text-2xl font-bold">Bienvenida/o</h1>
          <p class="text-base-content/60 text-sm mt-1">Inicia sesión para ver tus pedidos y más</p>
        </div>

        <!-- Error Google -->
        <div v-if="googleError" class="alert alert-error text-sm">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          No pudimos conectar con Google. Intenta de nuevo.
        </div>

        <!-- Botón Google -->
        <button @click="loginConGoogle" class="btn btn-outline btn-neutral w-full gap-2">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continuar con Google
        </button>

        <div class="divider text-xs text-base-content/40">o con email</div>

        <!-- Formulario -->
        <form @submit.prevent="handleLogin" class="flex flex-col gap-4">
          <div v-if="errorMsg" class="alert alert-error text-sm py-2">
            {{ errorMsg }}
          </div>

          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Email</span></div>
            <input
              v-model="email"
              type="email"
              placeholder="tu@email.com"
              class="input input-bordered w-full"
              autocomplete="email"
              required
            />
          </label>

          <label class="form-control">
            <div class="label pb-1"><span class="label-text text-sm font-medium">Contraseña</span></div>
            <div class="relative">
              <input
                v-model="password"
                :type="mostrarPassword ? 'text' : 'password'"
                placeholder="••••••••"
                class="input input-bordered w-full pr-10"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content"
                @click="mostrarPassword = !mostrarPassword"
              >
                <svg v-if="!mostrarPassword" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21"/></svg>
              </button>
            </div>
          </label>

          <div class="text-right">
            <NuxtLink to="/cuenta/reset-password" class="text-xs text-secondary hover:underline">
              ¿Olvidaste tu contraseña?
            </NuxtLink>
          </div>

          <button type="submit" class="btn bg-secondary text-white border-0 hover:bg-secondary/90 w-full" :disabled="cargando">
            <span v-if="cargando" class="loading loading-spinner loading-sm"></span>
            <span v-else>Iniciar sesión</span>
          </button>
        </form>

        <p class="text-center text-sm text-base-content/60">
          ¿Aún no tienes cuenta?
          <NuxtLink to="/cuenta/registro" class="text-secondary font-medium hover:underline">
            Regístrate aquí
          </NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
