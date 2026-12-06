import { Link } from 'react-router-dom'
import LegalShell from '../../components/LegalShell'

const OPCIONES = [
  {
    to: '/arco', titulo: 'Ejerce tus derechos', accion: 'Hacer una solicitud',
    texto: 'Pide saber qué datos tenemos de ti, corregirlos, eliminarlos, oponerte a un uso, retirar tu consentimiento o limitar su uso.',
  },
  {
    to: '/eliminar-cuenta', titulo: 'Eliminar tu información', accion: 'Eliminar mi cuenta',
    texto: 'Si ya no quieres que conservemos tus datos, pide que se dé de baja tu cuenta y se borren tus datos de contacto.',
  },
  {
    to: '/aviso-de-privacidad', titulo: 'Aviso de privacidad', accion: 'Leer el aviso completo',
    texto: 'Qué datos tratamos, para qué los usamos, quién los ve y cuánto tiempo los conservamos.',
  },
  {
    to: '/terminos', titulo: 'Términos y condiciones', accion: 'Ver los términos',
    texto: 'Reglas de uso de la página web de pedidos de los restaurantes y del sistema.',
  },
]

/** "Cómo cuidamos tu privacidad" (`/privacidad`): la entrada a todo lo de privacidad, en lenguaje sencillo. */
export default function PrivacyHub() {
  return (
    <LegalShell titulo="Cómo cuidamos tu privacidad" subtitulo="Tus datos personales son tuyos. Aquí puedes ver qué hacemos con ellos y pedirnos lo que necesites.">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {OPCIONES.map((o) => (
          <Link key={o.to} to={o.to}
            className="block rounded-xl border-2 border-[#E4E1DA] hover:border-purple-400 hover:bg-purple-50/50 p-5 transition-colors">
            <p className="font-bold text-gray-900">{o.titulo}</p>
            <p className="text-sm text-gray-600 mt-1">{o.texto}</p>
            <p className="text-sm font-semibold text-purple-700 mt-3">{o.accion} →</p>
          </Link>
        ))}
      </div>
      <p className="text-xs text-gray-600 mt-6 text-center">
        ¿Tienes cuenta en la página web de un restaurante? También puedes hacer tus solicitudes desde ahí, en "Mis solicitudes ARCO".
      </p>
    </LegalShell>
  )
}
