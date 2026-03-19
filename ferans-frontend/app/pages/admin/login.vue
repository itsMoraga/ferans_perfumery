<script setup lang="ts">
definePageMeta({ layout: false })
import { useAdminAuth } from '~/composables/useAdminAuth'

const auth = useAdminAuth()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const errorMessage = ref('')

const submit = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    await auth.login(form.email, form.password)
    await router.push('/admin')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo iniciar sesión'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div data-theme="ferans" class="min-h-screen bg-base-200 flex items-center justify-center px-4">
    <div class="w-full max-w-sm">
      <div class="text-center mb-8">
        <p class="text-3xl font-black tracking-tight">✦ Ferans</p>
        <p class="text-sm text-base-content/60 mt-1">Panel de administración</p>
      </div>
      <div class="card bg-base-100 shadow-xl border border-base-300">
        <div class="card-body p-8">
          <h2 class="text-xl font-black mb-6">Iniciar sesión</h2>
          <form class="space-y-4" @submit.prevent="submit">
            <div class="form-control">
              <label class="label"><span class="label-text font-medium">Email</span></label>
              <input v-model="form.email" type="email" placeholder="admin@ferans.com"
                class="input input-bordered" required />
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text font-medium">Contraseña</span></label>
              <input v-model="form.password" type="password" placeholder="••••••••"
                class="input input-bordered" required />
            </div>
            <div v-if="errorMessage" class="alert alert-error text-sm py-2">
              {{ errorMessage }}
            </div>
            <button type="submit" class="btn btn-primary w-full" :disabled="loading">
              <span v-if="loading" class="loading loading-spinner loading-sm"></span>
              <span v-else>Entrar</span>
            </button>
          </form>
        </div>
      </div>
      <p class="text-center text-xs text-base-content/40 mt-6">
        © {{ new Date().getFullYear() }} Ferans Perfumery
      </p>
    </div>
  </div>
</template>
