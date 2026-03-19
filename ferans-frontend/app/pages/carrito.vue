<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const api = useFeransApi()
const router = useRouter()

// Cupón
const codigoCupon = ref('')
const cupon = ref<{ codigo: string; tipo: 'porcentaje' | 'monto_fijo'; valor: number } | null>(null)
const cuponError = ref('')
const validandoCupon = ref(false)

const descuento = computed(() => {
  if (!cupon.value) return 0
  if (cupon.value.tipo === 'porcentaje') {
    return Math.round(cart.subtotal * cupon.value.valor / 100 * 100) / 100
  }
  return Math.min(cupon.value.valor, cart.subtotal)
})

const aplicarCupon = async () => {
  if (!codigoCupon.value.trim()) return
  validandoCupon.value = true
  cuponError.value = ''
  cupon.value = null
  try {
    cupon.value = await api.validarCupon(codigoCupon.value.trim())
  } catch (e: unknown) {
    cuponError.value = e instanceof Error ? e.message : 'Cupón inválido'
  } finally {
    validandoCupon.value = false
  }
}

const quitarCupon = () => {
  cupon.value = null
  codigoCupon.value = ''
  cuponError.value = ''
}

const shipping = computed(() => (cart.subtotal >= 1500 ? 0 : 90))
const total = computed(() => cart.subtotal + shipping.value - descuento.value)

const irACheckout = () => {
  if (cupon.value) {
    sessionStorage.setItem('ferans_cupon', JSON.stringify(cupon.value))
  } else {
    sessionStorage.removeItem('ferans_cupon')
  }
  router.push('/checkout')
}
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <h1 class="text-3xl font-black mb-8">Mi carrito</h1>

    <!-- Carrito vacío -->
    <div v-if="cart.items.length === 0" class="text-center py-20">
      <p class="text-5xl mb-4">🛒</p>
      <p class="text-xl font-bold mb-2">Tu carrito está vacío</p>
      <p class="text-base-content/60 mb-6">¡Descubre nuestras fragancias!</p>
      <NuxtLink to="/catalogo" class="btn btn-primary">Explorar catálogo</NuxtLink>
    </div>

    <template v-else>
      <div class="grid gap-6 lg:grid-cols-[1fr_360px]">
        <!-- Items -->
        <div class="space-y-3">
          <div v-for="item in cart.items" :key="item.id"
            class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-4 flex flex-row items-center gap-4">
              <img :src="item.image" :alt="item.name"
                class="w-20 h-20 object-cover rounded-xl border border-base-300 shrink-0" />
              <div class="flex-1 min-w-0">
                <p class="font-bold truncate">{{ item.name }}</p>
                <p class="text-sm text-base-content/60 mt-0.5">
                  L {{ item.price.toLocaleString('es-HN') }} c/u
                </p>
                <div class="flex items-center gap-2 mt-2">
                  <button class="btn btn-xs btn-ghost border border-base-300"
                    @click="cart.decrementItem(item.id)">−</button>
                  <span class="text-sm font-bold w-6 text-center">{{ item.quantity }}</span>
                  <button class="btn btn-xs btn-ghost border border-base-300"
                    :disabled="item.stock > 0 && item.quantity >= item.stock"
                    @click="cart.incrementItem(item.id)">+</button>
                </div>
              </div>
              <div class="text-right shrink-0">
                <p class="font-black">L {{ (item.price * item.quantity).toLocaleString('es-HN') }}</p>
                <button class="btn btn-xs btn-ghost text-error mt-2"
                  @click="cart.removeItem(item.id)">Quitar</button>
              </div>
            </div>
          </div>

          <button class="btn btn-ghost btn-sm text-error mt-2" @click="cart.clearCart()">
            Vaciar carrito
          </button>
        </div>

        <!-- Resumen -->
        <div class="space-y-4">
          <!-- Cupón -->
          <div class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-4">
              <p class="font-bold text-sm mb-3">Código de descuento</p>
              <div v-if="!cupon" class="flex gap-2">
                <input v-model="codigoCupon" type="text" placeholder="FERANS10"
                  class="input input-bordered input-sm flex-1"
                  @keyup.enter="aplicarCupon" />
                <button class="btn btn-primary btn-sm" :disabled="validandoCupon" @click="aplicarCupon">
                  <span v-if="validandoCupon" class="loading loading-spinner loading-xs"></span>
                  <span v-else>Aplicar</span>
                </button>
              </div>
              <div v-else class="flex items-center justify-between">
                <div>
                  <p class="text-sm font-bold text-success">✓ {{ cupon.codigo }}</p>
                  <p class="text-xs text-base-content/60">
                    {{ cupon.tipo === 'porcentaje' ? cupon.valor + '% de descuento' : 'L ' + cupon.valor + ' de descuento' }}
                  </p>
                </div>
                <button class="btn btn-xs btn-ghost text-error" @click="quitarCupon">Quitar</button>
              </div>
              <p v-if="cuponError" class="text-xs text-error mt-2">{{ cuponError }}</p>
            </div>
          </div>

          <!-- Totales -->
          <div class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-4 space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-base-content/70">Subtotal</span>
                <span class="font-medium">L {{ cart.subtotal.toLocaleString('es-HN') }}</span>
              </div>
              <div v-if="descuento > 0" class="flex justify-between text-success">
                <span>Descuento</span>
                <span>− L {{ descuento.toLocaleString('es-HN') }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70">Envío</span>
                <span v-if="shipping === 0" class="text-success font-medium">Gratis</span>
                <span v-else class="font-medium">L {{ shipping.toLocaleString('es-HN') }}</span>
              </div>
              <div v-if="shipping > 0" class="text-xs text-base-content/50">
                Envío gratis en pedidos mayores a L 1,500
              </div>
              <div class="divider my-1"></div>
              <div class="flex justify-between text-lg font-black">
                <span>Total</span>
                <span>L {{ total.toLocaleString('es-HN') }}</span>
              </div>
            </div>
          </div>

          <button class="btn btn-primary w-full btn-lg" @click="irACheckout">
            Continuar al pago →
          </button>
          <NuxtLink to="/catalogo" class="btn btn-ghost w-full">
            ← Seguir comprando
          </NuxtLink>
        </div>
      </div>
    </template>
  </div>
</template>
