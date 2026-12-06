import { Link } from 'react-router-dom'

/**
 * Enlaces legales y de privacidad (de la plataforma, iguales para todos los restaurantes): van en
 * el login, en la página web de cada restaurante y en las propias páginas legales. `compacto`
 * quita el copyright (cuando la pantalla ya tiene el suyo).
 */
export default function PublicFooter({ compacto = false, className = '' }) {
  const link = 'text-gray-600 hover:text-gray-900 hover:underline'
  return (
    <footer className={`px-4 py-6 text-center text-xs text-gray-500 ${className}`}>
      <nav aria-label="Legal y privacidad" className="flex flex-wrap justify-center gap-x-5 gap-y-1.5">
        <Link to="/terminos" className={link}>Términos y condiciones</Link>
        <Link to="/aviso-de-privacidad" className={link}>Aviso de privacidad</Link>
        <Link to="/privacidad" className={link}>Tus datos (derechos ARCO)</Link>
        <Link to="/eliminar-cuenta" className={link}>Eliminar mi cuenta</Link>
      </nav>
      {!compacto && <p className="mt-2">© {new Date().getFullYear()} Nexora Systems. Todos los derechos reservados.</p>}
    </footer>
  )
}
