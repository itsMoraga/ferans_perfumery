<script setup lang="ts">
const route = useRoute()
const numeroPedido = computed(() => route.query.pedido as string || '')
const estadoPago = computed(() => route.query.pago as string || '')

const titulo = computed(() => {
  if (estadoPago.value === 'ok') return '¡Pago recibido!'
  if (estadoPago.value === 'cancelado') return 'Pago cancelado'
  return 'Estado de tu pedido'
})

const mensaje = computed(() => {
  if (estadoPago.value === 'ok')
    return 'Tu pago fue procesado correctamente. Recibirás confirmación pronto.'
  if (estadoPago.value === 'cancelado')
    return 'Cancelaste el pago. Puedes volver a intentarlo desde tu pedido.'
  if (estadoPago.value === 'pendiente')
    return 'Tu pago está pendiente de confirmación. Te notificaremos cuando se acredite.'
  if (estadoPago.value === 'error')
    return 'Hubo un problema con tu pago. Puedes intentarlo nuevamente o elegir otro método.'
  return 'Puedes seguir el estado de tu pedido en cualquier momento.'
})

const colorClass = computed(() => {
  if (estadoPago.value === 'ok') return 'border-emerald-200 bg-emerald-50 text-emerald-800'
  if (estadoPago.value === 'cancelado' || estadoPago.value === 'error')
    return 'border-rose-200 bg-rose-50 text-rose-800'
  return 'border-amber-200 bg-amber-50 text-amber-800'
})
</script>

<template>
  <section class="flex min-h-[60vh] items-center justify-center">
    <div class="card-surface w-full max-w-md p-8 text-center space-y-5">
      <!-- icono -->
      <div
        class="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl"
        :class="{
          'bg-emerald-100': estadoPago === 'ok',
          'bg-rose-100': estadoPago === 'cancelado' || estadoPago === 'error',
          'bg-amber-100': estadoPago === 'pendiente' || !estadoPago
        }"
      >
        <span v-if="estadoPago === 'ok'">✓</span>
        <span v-else-if="estadoPago === 'cancelado' || estadoPago === 'error'">✕</span>
        <span v-else>⏳</span>
      </div>

      <h1 class="text-2xl font-black text-stone-900">{{ titulo }}</h1>

      <p :class="['rounded-xl border p-4 text-sm font-medium', colorClass]">
        {{ mensaje }}
      </p>

      <div v-if="numeroPedido" class="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700">
        Pedido: <strong class="font-black text-stone-900">{{ numeroPedido }}</strong>
      </div>

      <div class="flex flex-col gap-3 pt-2">
        <NuxtLink
          v-if="numeroPedido"
          :to="`/seguimiento?numero=${numeroPedido}`"
          class="button-brand w-full text-center"
        >
          Ver seguimiento del pedido
        </NuxtLink>
        <NuxtLink to="/catalogo" class="button-soft w-full text-center">
          Seguir comprando
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
