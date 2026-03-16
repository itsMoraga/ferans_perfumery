interface LoginResponse {
  user: {
    id: string
    name: string
    email: string
    role: string
  }
  tokens: {
    access: { token: string }
    refresh: { token: string }
  }
}

interface ProductoAdmin {
  id: number
  nombre: string
  slug: string
  descripcion?: string | null
  descripcion_corta?: string | null
  precio: string | number
  genero: 'Hombre' | 'Mujer' | 'Unisex'
  imagen_principal?: string | null
  categoria_id: number
  categoria?: { nombre: string }
  destacado: boolean
  activo: boolean
  variantes?: Array<{ stock: number }>
}

export const useAdminAuth = () => {
  const config = useRuntimeConfig()
  const accessToken = useCookie<string | null>('ferans_admin_token', {
    default: () => null,
    sameSite: 'lax'
  })

  const adminUser = useState<{ name: string; email: string; role: string } | null>('ferans_admin_user', () => null)

  const isAuthenticated = computed(() => !!accessToken.value)

  const login = async (email: string, password: string) => {
    const data = await $fetch<LoginResponse>(`${config.public.apiBase}/auth/login`, {
      method: 'POST',
      body: { email, password }
    })

    accessToken.value = data.tokens.access.token
    adminUser.value = {
      name: data.user.name,
      email: data.user.email,
      role: data.user.role
    }
  }

  const logout = () => {
    accessToken.value = null
    adminUser.value = null
  }

  const authFetch = <T>(path: string, options?: Parameters<typeof $fetch<T>>[1]) => {
    if (!accessToken.value) {
      throw new Error('No hay sesion activa de admin')
    }

    return $fetch<T>(`${config.public.apiBase}${path}`, {
      ...options,
      headers: {
        ...(options?.headers || {}),
        Authorization: `Bearer ${accessToken.value}`
      }
    })
  }

  const createProduct = (payload: {
    nombre: string
    slug: string
    descripcion?: string
    descripcion_corta?: string
    precio: number
    genero: 'Hombre' | 'Mujer' | 'Unisex'
    imagen_principal?: string
    destacado?: boolean
    categoria_id: number
  }) => authFetch('/productos', { method: 'POST', body: payload })

  const updateProduct = (id: number, payload: Record<string, unknown>) => authFetch(`/productos/${id}`, { method: 'PATCH', body: payload })

  const deactivateProduct = (id: number) => authFetch(`/productos/${id}`, { method: 'DELETE' })

  const updateOrderPayment = (numero: string, payload: { estado_pago: 'Verificado' | 'Rechazado'; observacion?: string }) =>
    authFetch(`/pedidos/${numero}/pago`, { method: 'PATCH', body: payload })

  const listVariantesByProducto = (productoId: number) => authFetch<Array<{
    id: number
    etiqueta: string
    stock: number
    sku: string | null
    activo: boolean
  }>>(`/variantes/producto/${productoId}`)

  const createVariante = (payload: {
    producto_id: number
    etiqueta: string
    stock: number
    sku?: string
    precio_extra?: number
    activo?: boolean
  }) => authFetch('/variantes', { method: 'POST', body: payload })

  const updateVariante = (id: number, payload: Record<string, unknown>) => authFetch(`/variantes/${id}`, { method: 'PATCH', body: payload })

  const getMovimientosInventario = (params?: {
    tipo?: 'Entrada' | 'Salida' | 'Ajuste' | ''
    producto_id?: number | null
    fecha_desde?: string
    fecha_hasta?: string
    page?: number
    limit?: number
  }) => {
    const query = new URLSearchParams()
    if (params?.tipo) query.append('tipo', params.tipo)
    if (params?.producto_id) query.append('producto_id', String(params.producto_id))
    if (params?.fecha_desde) query.append('fecha_desde', params.fecha_desde)
    if (params?.fecha_hasta) query.append('fecha_hasta', params.fecha_hasta)
    if (params?.page) query.append('page', String(params.page))
    if (params?.limit) query.append('limit', String(params.limit))

    const suffix = query.toString() ? `?${query.toString()}` : ''
    return authFetch<{ results: Array<{
    id: number
    tipo: 'Entrada' | 'Salida' | 'Ajuste'
    cantidad: number
    stock_anterior: number
    stock_nuevo: number
    motivo: string
    referencia?: string | null
    createdAt: string
    producto?: { nombre: string }
    variante?: { etiqueta: string; sku?: string | null }
  }>; page: number; limit: number; totalPages: number; totalResults: number }>(`/inventario/movimientos${suffix}`)
  }

  return {
    accessToken,
    adminUser,
    isAuthenticated,
    login,
    logout,
    authFetch,
    createProduct,
    updateProduct,
    deactivateProduct,
    updateOrderPayment,
    listVariantesByProducto,
    createVariante,
    updateVariante,
    getMovimientosInventario
  }
}

export type { ProductoAdmin }
