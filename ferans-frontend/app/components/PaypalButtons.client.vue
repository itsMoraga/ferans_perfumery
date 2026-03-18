<script setup lang="ts">
import { useFeransApi } from '~/composables/useFeransApi'

const props = defineProps<{ numeroPedido: string }>()
const emit = defineEmits<{
  success: [numeroPedido: string]
  error: [message: string]
}>()

const config = useRuntimeConfig()
const api = useFeransApi()

const sdkLoaded = ref(false)
const renderError = ref('')
const procesando = ref(false)

// Carga el JS SDK de PayPal dinámicamente una sola vez
const loadSdk = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if ((window as any).paypal) {
      resolve()
      return
    }

    const clientId = config.public.paypalClientId
    if (!clientId) {
      reject(new Error('PAYPAL_CLIENT_ID no configurado en el frontend'))
      return
    }

    const script = document.createElement('script')
    script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD&locale=es_HN&intent=capture`
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('No se pudo cargar el SDK de PayPal'))
    document.head.appendChild(script)
  })
}

// Renderiza los botones de PayPal en el contenedor
const renderButtons = async () => {
  const container = document.getElementById('paypal-btn-container')
  if (!container) return

  ;(window as any).paypal
    .Buttons({
      style: {
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'pay',
      },

      // Paso 1: crear la orden en nuestro backend
      createOrder: async () => {
        try {
          const { orderId } = await api.paypalCreateOrder(props.numeroPedido)
          return orderId
        } catch (err: any) {
          const msg = err?.data?.message || err?.message || 'Error al crear la orden PayPal'
          emit('error', msg)
          throw err
        }
      },

      // Paso 2: capturar el pago aprobado por el cliente
      onApprove: async (data: { orderID: string }) => {
        procesando.value = true
        try {
          await api.paypalCaptureOrder(data.orderID, props.numeroPedido)
          emit('success', props.numeroPedido)
        } catch (err: any) {
          const msg = err?.data?.message || err?.message || 'Error al capturar el pago'
          emit('error', msg)
        } finally {
          procesando.value = false
        }
      },

      onCancel: () => {
        emit('error', 'El pago fue cancelado. Puedes intentarlo nuevamente.')
      },

      onError: (err: Error) => {
        emit('error', err.message || 'Ocurrió un error en PayPal')
      },
    })
    .render('#paypal-btn-container')
}

onMounted(async () => {
  try {
    await loadSdk()
    sdkLoaded.value = true
    await nextTick()
    await renderButtons()
  } catch (err: any) {
    renderError.value = err.message || 'No se pudo inicializar PayPal'
  }
})
</script>

<template>
  <div class="mt-3">
    <p v-if="renderError" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      {{ renderError }}
    </p>

    <div v-else>
      <p v-if="!sdkLoaded" class="text-sm text-stone-500 animate-pulse">
        Cargando botones de pago PayPal...
      </p>

      <div id="paypal-btn-container" class="min-h-[50px]" />

      <p v-if="procesando" class="mt-2 text-sm text-stone-600 animate-pulse">
        Procesando pago, por favor espera...
      </p>
    </div>
  </div>
</template>
