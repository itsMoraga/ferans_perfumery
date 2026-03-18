export interface ApiCategory {
  id: number
  nombre: string
  slug: string
}

export interface ApiResena {
  id: number
  autor: string
  calificacion: number
  comentario: string | null
  createdAt: string
}

export interface ApiPedidoHistorial {
  id: number
  numero: string
  estado: string
  estado_pago: string
  metodo_pago: string
  subtotal: string | number
  costo_envio: string | number
  descuento: string | number
  total: string | number
  createdAt: string
  detalles: Array<{
    id: number
    cantidad: number
    precio_unitario: string | number
    subtotal: string | number
    producto: { id: number; nombre: string; slug: string; imagen_principal: string | null }
  }>
}

export interface ApiProduct {
  id: number
  nombre: string
  slug: string
  descripcion: string | null
  descripcion_corta: string | null
  precio: string | number
  genero: 'Hombre' | 'Mujer' | 'Unisex'
  imagen_principal: string | null
  destacado: boolean
  categoria?: ApiCategory
  variantes?: Array<{
    id: number
    etiqueta: string
    stock: number
  }>
}

export interface ApiOrderTracking {
  numero: string
  estado: 'Pendiente' | 'Confirmado' | 'Preparando' | 'Enviado' | 'Entregado' | 'Cancelado'
  estado_pago: 'Pendiente' | 'Verificado' | 'Rechazado'
  metodo_pago: 'Transferencia' | 'Contra entrega' | 'WhatsApp' | 'PayPal'
  total: string | number
  createdAt: string
  numero_guia: string | null
  empresa_envio: string | null
}

interface ProductListResponse {
  results: ApiProduct[]
  page: number
  totalPages: number
  totalResults: number
}

export const useFeransApi = () => {
  const config = useRuntimeConfig()

  const apiFetch = <T>(path: string, options?: Parameters<typeof $fetch<T>>[1]) => {
    return $fetch<T>(`${config.public.apiBase}${path}`, options)
  }

  const getProducts = async (params?: Record<string, string | number | boolean>) => {
    const query = new URLSearchParams()

    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== '' && value !== undefined && value !== null && value !== false) {
          query.set(key, String(value))
        }
      }
    }

    const suffix = query.toString() ? `?${query}` : ''
    return apiFetch<ProductListResponse>(`/productos${suffix}`)
  }

  const getCategories = async () => apiFetch<ApiCategory[]>('/categorias')

  const getProductBySlug = async (slug: string) => apiFetch<ApiProduct>(`/productos/${slug}`)

  const createOrder = async (payload: {
    cliente: { nombre: string; telefono: string; email?: string; direccion?: string; ciudad?: string }
    items: Array<{ producto_id: number; cantidad: number; variante_id?: number | null }>
    metodo_pago: 'Transferencia' | 'Contra entrega' | 'WhatsApp' | 'PayPal'
    direccion_entrega?: string
    notas?: string
    codigo_cupon?: string
  }) => {
    return apiFetch<{ numero: string; total: number | string }>('/pedidos', {
      method: 'POST',
      body: payload
    })
  }

  const validarCupon = async (codigo: string) =>
    apiFetch<{ codigo: string; tipo: 'porcentaje' | 'monto_fijo'; valor: number }>('/cupones/validar', {
      method: 'POST',
      body: { codigo },
    })

  const trackOrder = async (numero: string) => apiFetch<ApiOrderTracking>(`/pedidos/${numero}/seguimiento`)

  const getResenas = async (producto_id: number) =>
    apiFetch<ApiResena[]>(`/resenas?producto_id=${producto_id}`)

  const crearResena = async (payload: {
    producto_id: number
    autor: string
    calificacion: number
    comentario?: string
  }) => apiFetch<{ message: string; id: number }>('/resenas', { method: 'POST', body: payload })

  const getHistorialCliente = async (telefono: string) =>
    apiFetch<{
      cliente: { nombre: string; telefono: string; email: string | null; ciudad: string | null }
      pedidos: ApiPedidoHistorial[]
    }>('/clientes/historial', { method: 'POST', body: { telefono } })

  const despacharPedido = async (numero: string, payload: { numero_guia: string; empresa_envio?: string }) =>
    apiFetch<ApiOrderTracking>(`/pedidos/${numero}/despachar`, { method: 'PATCH', body: payload })

  const uploadPaymentProof = async (numero: string, file: File) => {
    const formData = new FormData()
    formData.append('comprobante', file)

    return apiFetch<{ url: string; pedidoNumero: string }>(`/pedidos/${numero}/comprobante`, {
      method: 'POST',
      body: formData
    })
  }

  const paypalCreateOrder = async (numeroPedido: string) => {
    return apiFetch<{ orderId: string }>(`/pagos/paypal/create-order/${numeroPedido}`, {
      method: 'POST'
    })
  }

  const paypalCaptureOrder = async (orderId: string, numeroPedido: string) => {
    return apiFetch<{ status: string; estado_pago: string; pedido: string }>(
      `/pagos/paypal/capture-order/${orderId}`,
      { method: 'POST', body: { numeroPedido } }
    )
  }

  return {
    getProducts,
    getCategories,
    getProductBySlug,
    createOrder,
    validarCupon,
    trackOrder,
    getResenas,
    crearResena,
    getHistorialCliente,
    despacharPedido,
    uploadPaymentProof,
    paypalCreateOrder,
    paypalCaptureOrder
  }
}
