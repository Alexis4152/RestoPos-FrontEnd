import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { acceptLegalTerms } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import AuthLayout, { AuthAviso, authBoton, authLink } from '../components/AuthLayout'
import { landingPath, esSoloRepartidor } from '../config/sections'

const link = 'text-purple-700 font-bold hover:underline'

/**
 * Pantalla obligatoria "Antes de continuar": la ve el personal que todavía no acepta los Términos
 * y el Aviso de privacidad (`user.mustAcceptLegalTerms`; PrivateRoute lo trae aquí). Solo pasa la
 * primera vez: los usuarios de antes quedaron como ya aceptados (migration_arco_legal.sql).
 */
export default function AcceptLegalTerms() {
  const { user, logout, clearMustAcceptLegalTerms } = useAuth()
  const navigate = useNavigate()
  const [terminos, setTerminos] = useState(false)
  const [aviso, setAviso] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function aceptar(e) {
    e.preventDefault()
    if (!terminos || !aviso) { setError('Marca las dos casillas para continuar'); return }
    setLoading(true)
    setError('')
    try {
      await acceptLegalTerms()
      const u = clearMustAcceptLegalTerms()
      // El repartidor trabaja desde la página web de su tienda.
      if (esSoloRepartidor(u) && u.webSlug && !u.mustChangePassword) { window.location.replace(`/sitio/${u.webSlug}`); return }
      navigate(u.mustChangePassword ? '/change-password' : landingPath(u), { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo registrar tu aceptación')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout titulo="Antes de continuar" subtitulo={`${user?.name ? `Hola ${user.name}, para` : 'Para'} usar el sistema necesitamos que confirmes lo siguiente.`}>
      <form noValidate onSubmit={aceptar} className="space-y-4">
        <label className="flex items-start gap-3 text-[15px] text-gray-800 cursor-pointer">
          <input type="checkbox" className="mt-1 w-4 h-4" checked={terminos} onChange={(e) => { setTerminos(e.target.checked); setError('') }} />
          <span>He leído y acepto los <Link to="/terminos" target="_blank" className={link}>Términos y condiciones</Link></span>
        </label>
        <label className="flex items-start gap-3 text-[15px] text-gray-800 cursor-pointer">
          <input type="checkbox" className="mt-1 w-4 h-4" checked={aviso} onChange={(e) => { setAviso(e.target.checked); setError('') }} />
          <span>He leído el <Link to="/aviso-de-privacidad" target="_blank" className={link}>Aviso de privacidad</Link></span>
        </label>
        {error && <AuthAviso>{error}</AuthAviso>}
        <button type="submit" className={authBoton} disabled={loading}>{loading ? 'Guardando...' : 'Aceptar y continuar'}</button>
        <button type="button" className={authLink} onClick={() => logout().then(() => navigate('/login', { replace: true }))}>Cerrar sesión</button>
      </form>
    </AuthLayout>
  )
}
