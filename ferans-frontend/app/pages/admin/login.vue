<script setup lang="ts">
import { useAdminAuth } from '~/composables/useAdminAuth'

const auth = useAdminAuth()
const router = useRouter()

const form = reactive({
  email: 'admin@ferans.com',
  password: 'Admin1234'
})

const loading = ref(false)
const errorMessage = ref('')

const submit = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    await auth.login(form.email, form.password)
    await router.push('/admin')
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo iniciar sesion'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="mx-auto max-w-md space-y-5">
    <header class="card-surface p-5">
      <h1 class="text-2xl font-black text-stone-900">Acceso admin</h1>
      <p class="mt-1 text-sm text-stone-600">Ingresa para gestionar productos y pedidos reales.</p>
    </header>

    <form class="card-surface space-y-3 p-5" @submit.prevent="submit">
      <input v-model="form.email" type="email" placeholder="Email" class="w-full rounded-xl border border-stone-300 px-4 py-2 text-sm" />
      <input v-model="form.password" type="password" placeholder="Password" class="w-full rounded-xl border border-stone-300 px-4 py-2 text-sm" />
      <button type="submit" class="button-brand w-full" :disabled="loading">
        {{ loading ? 'Entrando...' : 'Iniciar sesion' }}
      </button>
      <p v-if="errorMessage" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
        {{ errorMessage }}
      </p>
    </form>
  </section>
</template>
