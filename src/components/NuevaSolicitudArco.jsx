import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ARCO_STRONG_IDENTITY_TYPES } from '../utils/arcoTypes'
import { Campo, TiposArco } from '../pages/legal/ArcoRequest'
import ModalCloseButton from './ModalCloseButton'
import PasswordInput from './PasswordInput'
import { useEscapeKey } from '../hooks/useEscapeKey'

/**
 * Modal "Nueva solicitud ARCO" desde una cuenta ya iniciada (personal o cliente de la página
 * web): nombre y correo salen de la cuenta. Si el tipo expone o cambia datos, pide la contraseña
 * para confirmar que es la persona. `onEnviar(payload)` regresa una promesa.
 */
export default function NuevaSolicitudArco({ nombre, email, onEnviar, onClose }) {
  const [type, setType] = useState('')
  const [telefono, setTelefono] = useState('')
  const [details, setDetails] = useState('')
  const [representative, setRepresentative] = useState(false)
  const [representativeName, setRepresentativeName] = useState('')
  const [password, setPassword] = useState('')
  const [aceptaAviso, setAceptaAviso] = useState(false)
  const [errores, setErrores] = useState({})
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  useEscapeKey(onClose)

  const pideContrasena = ARCO_STRONG_IDENTITY_TYPES.includes(type)

  async function enviar(ev) {
    ev.preventDefault()
    const e = {}
    if (!type) e.type = 'Elige qué quieres hacer'
    if (telefono && telefono.length !== 10) e.telefono = 'El teléfono debe tener 10 dígitos'
    if (representative && !representativeName.trim()) e.representativeName = 'Escribe el nombre de la persona a la que representas'
    if (pideContrasena && !password) e.password = 'Escribe tu contraseña para confirmar que eres tú'
    if (!aceptaAviso) e.aceptaAviso = 'Debes aceptar el aviso de privacidad'
    setErrores(e)
    if (Object.keys(e).length > 0) return
    setEnviando(true)
    setError('')
    try {
      await onEnviar({
        type,
        requesterPhone: telefono || undefined,
        details: details.trim() || undefined,
        representative,
        representativeName: representative ? representativeName.trim() : undefined,
        password: pideContrasena ? password : undefined,
        acceptPrivacyNotice: true,
      })
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo enviar la solicitud')
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="nueva-arco-h">
      <form onSubmit={enviar} noValidate className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <ModalCloseButton onClick={onClose} />
        <div className="pr-10">
          <h2 id="nueva-arco-h" className="text-lg font-extrabold text-gray-900">Nueva solicitud ARCO</h2>
          <p className="text-xs text-gray-600 mt-1">A nombre de {nombre} ({email}).</p>
        </div>
        <fieldset>
          <legend className="block text-sm font-medium text-gray-700 mb-2">¿Qué quieres hacer?</legend>
          <TiposArco value={type} onChange={(v) => { setType(v); setErrores((x) => ({ ...x, type: '' })) }} name="nueva-arco-tipo" />
          {errores.type && <p className="text-red-600 text-xs mt-1">{errores.type}</p>}
        </fieldset>
        {type === 'CANCELLATION' && (
          <p className="rounded-xl bg-amber-50 text-amber-900 text-xs px-3 py-2">
            Se da de baja tu cuenta y se borran tus datos de contacto y direcciones. Tus pedidos ya cobrados se conservan por
            obligación fiscal.
          </p>
        )}
        <Campo id="nueva-arco-tel" label="Teléfono (opcional)" error={errores.telefono} ayuda="Con él encontramos los pedidos que hiciste por teléfono o en caja.">
          <input id="nueva-arco-tel" type="tel" inputMode="numeric" className="input" maxLength={10} value={telefono}
            onChange={(e) => setTelefono(e.target.value.replace(/\D/g, '').slice(0, 10))} />
        </Campo>
        <Campo id="nueva-arco-det" label="Cuéntanos más (opcional)">
          <textarea id="nueva-arco-det" className="input" rows={3} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)}
            placeholder="Ej. qué dato quieres corregir" />
        </Campo>
        <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="checkbox" className="mt-1" checked={representative} onChange={(e) => setRepresentative(e.target.checked)} />
          Hago esta solicitud a nombre de otra persona (soy su representante)
        </label>
        {representative && (
          <Campo id="nueva-arco-rep" label="Nombre de la persona a la que representas" error={errores.representativeName}>
            <input id="nueva-arco-rep" className="input" maxLength={150} value={representativeName} onChange={(e) => setRepresentativeName(e.target.value)} />
          </Campo>
        )}
        {pideContrasena && (
          <Campo id="nueva-arco-pw" label="Tu contraseña" error={errores.password} ayuda="Esta solicitud muestra o cambia tus datos: confirmamos que eres tú.">
            <PasswordInput id="nueva-arco-pw" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Campo>
        )}
        <div>
          <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" className="mt-1" checked={aceptaAviso} onChange={(e) => setAceptaAviso(e.target.checked)} />
            <span>Acepto el <Link to="/aviso-de-privacidad" target="_blank" className="text-purple-700 font-semibold hover:underline">aviso de privacidad</Link></span>
          </label>
          {errores.aceptaAviso && <p className="text-red-600 text-xs mt-1">{errores.aceptaAviso}</p>}
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 text-red-800 text-sm px-3 py-2">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={enviando}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={enviando}>{enviando ? 'Enviando...' : 'Enviar solicitud'}</button>
        </div>
      </form>
    </div>
  )
}
