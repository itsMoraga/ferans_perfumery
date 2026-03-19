// composables/useClienteAuth.ts
// Maneja la sesión del cliente en el frontend.
// El token se persiste en una cookie (httpOnly=false para poder leerlo desde JS).

export interface ClienteUser {
  id: number
  nombre: string
  email: string | null
  telefono: string | null
  foto_perfil: string | null
  email_verificado: boolean
  ciudad?: string | null
  direccion?: string | null
}

const API = () => useRuntimeConfig().public.apiBase as string

export const useClienteAuth = () => {
  const token = useCookie<string | null>('ferans_cliente_token', {
    maxAge: 60 * 60 * 24 * 7, // 7 días
    sameSite: 'lax',
    secure: false, // true en producción con HTTPS
    httpOnly: false, // necesario para leerlo desde JS
  })

  const cliente = useState<ClienteUser | null>('clienteUser', () => null)
  const cargando = useState<boolean>('clienteAuthCargando', () => false)

  const isAuthenticated = computed(() => !!token.value && !!cliente.value)

  // ── Inicializar sesión al cargar la app ────────────────────────────────────
  const inicializar = async () => {
    if (!token.value) return
    if (cliente.value) return // ya cargado
    try {
      const data = await $fetch<ClienteUser>(`${API()}/cliente-auth/me`, {
        headers: { Authorization: `Bearer ${token.value}` },
      })
      cliente.value = data
    } catch {
      token.value = null
      cliente.value = null
    }
  }

  // ── Registro ───────────────────────────────────────────────────────────────
  const registrar = async (body: {
    nombre: string
    telefono: string
    email?: string
    password: string
    ciudad?: string
    direccion?: string
  }) => {
    cargando.value = true
    try {
      const data = await $fetch<{ token: string; cliente: ClienteUser; message: string }>(
        `${API()}/cliente-auth/register`,
        { method: 'POST', body }
      )
      token.value = data.token
      cliente.value = data.cliente
      return data
    } finally {
      cargando.value = false
    }
  }

  // ── Login con email + contraseña ───────────────────────────────────────────
  const login = async (email: string, password: string) => {
    cargando.value = true
    try {
      const data = await $fetch<{ token: string; cliente: ClienteUser }>(
        `${API()}/cliente-auth/login`,
        { method: 'POST', body: { email, password } }
      )
      token.value = data.token
      cliente.value = data.cliente
      return data
    } finally {
      cargando.value = false
    }
  }

  // ── Login con Google (redirige al backend) ─────────────────────────────────
  const loginConGoogle = () => {
    const backendUrl = useRuntimeConfig().public.apiBase.replace('/v1', '')
    window.location.href = `${backendUrl}/v1/cliente-auth/google`
  }

  // ── Guardar token desde Google callback (fragment #token=...) ────────────
  const guardarTokenGoogle = async (tokenValue: string) => {
    token.value = tokenValue
    await inicializar()
  }

  // ── Cerrar sesión ──────────────────────────────────────────────────────────
  const logout = () => {
    token.value = null
    cliente.value = null
    navigateTo('/cuenta/login', { replace: true })
  }

  // ── Reenviar verificación ──────────────────────────────────────────────────
  const reenviarVerificacion = async () => {
    // El backend envía el email de verificación al registrarse.
    // Aquí sólo informamos al usuario que revise su correo.
    return 'Por favor revisa tu correo electrónico para verificar tu cuenta.'
  }

  // ── Olvidé mi contraseña ───────────────────────────────────────────────────
  const olvideMiPassword = async (email: string) => {
    return $fetch(`${API()}/cliente-auth/forgot-password`, {
      method: 'POST',
      body: { email },
    })
  }

  // ── Restablecer contraseña ─────────────────────────────────────────────────
  const restablecerPassword = async (tokenReset: string, password: string) => {
    return $fetch(`${API()}/cliente-auth/reset-password?token=${tokenReset}`, {
      method: 'POST',
      body: { password },
    })
  }

  // ── Verificar email ────────────────────────────────────────────────────────
  const verificarEmail = async (token: string) => {
    return $fetch(`${API()}/cliente-auth/verify-email?token=${token}`)
  }

  // ── Fetch autenticado como cliente ─────────────────────────────────────────
  const authFetch = <T>(url: string, opts: Parameters<typeof $fetch>[1] = {}) => {
    return $fetch<T>(url, {
      ...opts,
      headers: {
        ...((opts as any).headers || {}),
        ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}),
      },
    })
  }

  // ── Actualizar perfil ──────────────────────────────────────────────────────
  const actualizarPerfil = async (body: Partial<ClienteUser & { password_actual?: string; password_nueva?: string }>) => {
    const data = await $fetch<ClienteUser>(`${API()}/clientes/me`, {
      method: 'PATCH',
      headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
      body,
    })
    cliente.value = data
    return data
  }

  return {
    token,
    cliente,
    cargando,
    isAuthenticated,
    inicializar,
    registrar,
    login,
    loginConGoogle,
    guardarTokenGoogle,
    logout,
    olvideMiPassword,
    restablecerPassword,
    verificarEmail,
    reenviarVerificacion,
    authFetch,
    actualizarPerfil,
  }
}
