import { useState, useEffect } from 'react'
import { useNavigate, Link, Navigate, useLocation } from 'react-router-dom'
import { getPublicMaintenanceWindow } from '../api/maintenance'
import MaintenanceScreen from '../components/MaintenanceScreen'
import MaintenanceNotice from '../components/login/MaintenanceNotice'
import useLoginTheme from '../components/login/useLoginTheme'
import { useAuth } from '../context/AuthContext'
import { applyDefaultBrand } from '../utils/theme'
import { landingPath, esSoloRepartidor } from '../config/sections'
import PasswordInput from '../components/PasswordInput'
import AuthLayout, { AuthAviso, authInput, authBoton } from '../components/AuthLayout'

/** Cada cuánto se revisa de nuevo la ventana de mantenimiento si alguien se queda en el login. */
const MAINTENANCE_POLL_MS = 60000

/**
 * Pantalla de login. Es la puerta de entrada a la app: no hay sesión ni tienda todavía,
 * por lo que siempre se muestra con el color de marca azul fijo "Nexora" (nunca el color
 * personalizado de ninguna tienda, ya que aún no se sabe a qué tienda pertenece el usuario).
 *
 * Sirve a todos los roles por igual (`SUPER_ADMIN`, `ADMIN`, `MESERO`): tras
 * autenticarse, `AuthContext` decide a dónde redirigir y qué color de marca aplicar según
 * el usuario y su tienda.
 */
export default function Login() {
  const { login, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  // Tema del mes (o sin adornos): el aviso de mantenimiento programado toma su color.
  const theme = useLoginTheme()
  const [form, setForm] = useState({ email: '', password: '' })
  // Aviso de por qué se cerró la sesión (ej. tienda desactivada), una sola vez.
  const [error, setError] = useState(() => {
    try {
      const aviso = sessionStorage.getItem('pos_login_aviso') || ''
      sessionStorage.removeItem('pos_login_aviso')
      return aviso
    } catch { return '' }
  })
  const [loading, setLoading] = useState(false)
  // Ventana de mantenimiento en curso o próxima (ver pages/Maintenance.jsx; es de plataforma).
  const [maintenanceWindow, setMaintenanceWindow] = useState(null)
  // Acceso del SUPER_ADMIN durante una ventana en curso: /login?admin muestra el formulario (el
  // backend igual rechaza a cualquier otro rol, ver MaintenanceWindowService).
  const adminMode = new URLSearchParams(useLocation().search).has('admin')
  const maintenanceActive = maintenanceWindow?.phase === 'ACTIVE'
  const showMaintenanceScreen = maintenanceActive && !adminMode

  // Se revisa al entrar y cada minuto: así el aviso aparece y la pantalla de mantenimiento se
  // quita sola cuando termina la ventana. `?? null`: el backend omite `data` cuando es null.
  useEffect(() => {
    let cancelled = false
    const load = () => getPublicMaintenanceWindow()
      .then((r) => { if (!cancelled) setMaintenanceWindow(r.data.data ?? null) })
      .catch(() => {})
    load()
    const interval = setInterval(load, MAINTENANCE_POLL_MS)
    return () => { cancelled = true; clearInterval(interval) }
  }, [])

  // El login siempre es azul Nexora fijo, sin importar el color que haya quedado
  // aplicado de una sesión anterior con una tienda con color propio.
  // (Si ya hay sesión no se toca: se va a redirigir a su pantalla, con el color de su tienda.)
  useEffect(() => {
    if (!user) applyDefaultBrand()
  }, [])

  /**
   * Envía las credenciales al backend vía `AuthContext.login`. Si la autenticación
   * es exitosa, `AuthContext` guarda el usuario/token y aplica el color de marca que
   * corresponda (Nexora o el de la tienda del usuario); aquí solo se navega a la raíz.
   */
  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.email.trim() || !form.password) { setError('Escribe tu correo y tu contraseña'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setError('Escribe un correo válido, por ejemplo tu@correo.com'); return }
    setLoading(true)
    try {
      const u = await login(form.email.trim(), form.password)
      // El repartidor no usa el punto de venta: se va directo a la página web de su tienda
      // (su sesión ya sirve ahí); si la tienda no la tiene activa, PrivateRoute le avisa.
      // replace: el login NO queda en el historial, así que "atrás" no regresa a él.
      if (esSoloRepartidor(u) && u.webSlug && !u.mustChangePassword && !u.mustAcceptLegalTerms) { window.location.replace(`/sitio/${u.webSlug}`); return }
      navigate(landingPath(u), { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  // Con sesión ya iniciada no tiene caso mostrar el login (ej. llegaste con "atrás", un
  // marcador o escribiendo /login): se manda directo a su pantalla de inicio.
  if (!authLoading && user) {
    if (esSoloRepartidor(user) && user.webSlug && !user.mustChangePassword && !user.mustAcceptLegalTerms) { window.location.replace(`/sitio/${user.webSlug}`); return null }
    return <Navigate to={user.mustChangePassword ? '/change-password' : user.mustAcceptLegalTerms ? '/accept-legal-terms' : landingPath(user)} replace />
  }

  if (showMaintenanceScreen) {
    return (
      <AuthLayout antetitulo={false}>
        <MaintenanceScreen endAt={maintenanceWindow.endAt} />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout titulo="Inicia sesión" subtitulo="Entra con tu correo y contraseña.">
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {/* Solo el aviso de una ventana próxima. En curso, quien ve este formulario es el super
            admin con su enlace (/login?admin): a él no se le muestra leyenda. */}
        {maintenanceWindow && !maintenanceActive && (
          <MaintenanceNotice maintenance={maintenanceWindow} active={false} theme={theme} />
        )}
        {error && <AuthAviso>{error}</AuthAviso>}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-sm font-bold text-gray-900">Correo electrónico</label>
          <input id="login-email" type="email" autoComplete="username" className={authInput} placeholder="tu@correo.com"
            value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setError('') }} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="login-pass" className="block text-sm font-bold text-gray-900">Contraseña</label>
            <Link to="/forgot-password" className="text-[13px] font-bold text-[#155dea] hover:underline">¿La olvidaste?</Link>
          </div>
          <PasswordInput id="login-pass" autoComplete="current-password" className={authInput} placeholder="Tu contraseña"
            value={form.password} onChange={(e) => { setForm({ ...form, password: e.target.value }); setError('') }} />
        </div>

        <button type="submit" className={authBoton} disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </AuthLayout>
  )
}
