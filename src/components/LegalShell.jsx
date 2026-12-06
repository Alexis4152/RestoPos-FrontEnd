import { useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import PublicFooter from './PublicFooter'

/**
 * Marco de las páginas legales y de privacidad (términos, aviso, derechos ARCO...): son de la
 * plataforma (Nexora Systems), no de un restaurante, y se abren sin sesión desde el login, desde
 * la página web de cualquier restaurante o desde el correo. `ancho` es el ancho máximo de la tarjeta.
 */
export default function LegalShell({ titulo, subtitulo, ancho = 'max-w-2xl', children }) {
  const navigate = useNavigate()
  // Si llegó desde otra pantalla regresa a ella; si abrió el link directo (correo, pestaña nueva), al inicio.
  const volver = () => (window.history.length > 1 ? navigate(-1) : navigate('/'))
  return (
    <div className="min-h-screen bg-[#F4F3EF] flex flex-col items-center px-4 pt-8">
      <main className={`bg-white rounded-2xl shadow-sm border border-[#E4E1DA] w-full ${ancho} p-6 sm:p-10`}>
        <header className="text-center mb-8">
          <img src={logo} alt="Nexora Systems" className="w-14 h-14 rounded-xl object-cover mx-auto mb-3" />
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">{titulo}</h1>
          {subtitulo && <p className="text-sm text-gray-600 mt-1.5 max-w-md mx-auto">{subtitulo}</p>}
        </header>
        {children}
        <div className="text-center mt-8">
          <button type="button" onClick={volver} className="text-sm font-semibold text-gray-600 hover:text-gray-900">← Volver</button>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}

/** Una sección de un texto legal. */
export function Seccion({ titulo, children }) {
  return (
    <section>
      <h2 className="text-base font-bold text-gray-900 mb-1.5">{titulo}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

/** Fecha de la última actualización de los textos legales (cámbiala al modificarlos). */
export const ULTIMA_ACTUALIZACION = '5 de diciembre de 2026'
