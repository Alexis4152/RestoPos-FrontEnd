import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createArcoRequest } from '../../api/arco'
import { ARCO_TYPES } from '../../utils/arcoTypes'
import LegalShell from '../../components/LegalShell'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const link = 'text-purple-700 font-semibold hover:underline'

/**
 * Formulario público de derechos ARCO (`/arco`), sin sesión. La solicitud queda pendiente hasta
 * que la persona entra al link que le llega al correo (así nadie la levanta a nombre de un correo
 * ajeno); de ahí en adelante le da seguimiento en `ArcoTracking`. Con `cancelacion` es la página
 * "Eliminar mi cuenta" (`/eliminar-cuenta`): el mismo formulario, ya con el tipo Cancelación.
 */
export default function ArcoRequest({ cancelacion = false }) {
  const [form, setForm] = useState({
    requesterName: '', requesterEmail: '', requesterPhone: '', type: cancelacion ? 'CANCELLATION' : '', details: '',
    representative: false, representativeName: '',
  })
  const [aceptaAviso, setAceptaAviso] = useState(false)
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [enviada, setEnviada] = useState(false)
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrores((e) => ({ ...e, [k]: '' })) }

  function validar() {
    const e = {}
    if (!form.requesterName.trim()) e.requesterName = 'Tu nombre es obligatorio'
    if (!form.requesterEmail.trim()) e.requesterEmail = 'Tu correo es obligatorio'
    else if (!EMAIL_RE.test(form.requesterEmail.trim())) e.requesterEmail = 'Correo inválido'
    if (form.requesterPhone && form.requesterPhone.length !== 10) e.requesterPhone = 'El teléfono debe tener 10 dígitos'
    if (!form.type) e.type = 'Elige qué quieres hacer'
    if (form.representative && !form.representativeName.trim()) e.representativeName = 'Escribe el nombre de la persona a la que representas'
    if (!aceptaAviso) e.aceptaAviso = 'Debes aceptar el aviso de privacidad'
    return e
  }

  async function enviar(ev) {
    ev.preventDefault()
    const e = validar()
    setErrores(e)
    if (Object.keys(e).length > 0) return
    setError('')
    setEnviando(true)
    try {
      await createArcoRequest({
        requesterName: form.requesterName.trim(),
        requesterEmail: form.requesterEmail.trim(),
        requesterPhone: form.requesterPhone || undefined,
        type: form.type,
        details: form.details.trim() || undefined,
        representative: form.representative,
        representativeName: form.representative ? form.representativeName.trim() : undefined,
        acceptPrivacyNotice: aceptaAviso,
      })
      setEnviada(true)
    } catch (err) {
      setError(err.response?.status === 429 ? 'Demasiados intentos; espera unos minutos.'
        : err.response?.data?.message || 'No se pudo enviar tu solicitud. Intenta de nuevo más tarde.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <LegalShell ancho="max-w-lg"
      titulo={cancelacion ? 'Eliminar mi cuenta' : 'Derechos ARCO'}
      subtitulo={cancelacion
        ? 'Pide que demos de baja tu cuenta y eliminemos tus datos personales (derecho de Cancelación).'
        : 'Acceso, Rectificación, Cancelación, Oposición, Revocación o Limitación sobre tus datos personales.'}>
      {enviada ? (
        <div role="status" className="rounded-xl bg-[#E7F3EC] text-[#22603C] text-sm px-4 py-4">
          Te mandamos un correo a <strong>{form.requesterEmail.trim()}</strong>. Ábrelo y entra al enlace para confirmar tu
          solicitud: hasta entonces empieza a correr el plazo de respuesta. Desde ese mismo enlace le das seguimiento.
          Si no lo ves, revisa tu carpeta de correo no deseado.
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          {cancelacion && (
            <div className="rounded-xl bg-amber-50 text-amber-900 text-sm px-4 py-3">
              Se da de baja tu cuenta de cliente en todos los restaurantes donde te registraste con ese correo y se borran tus
              datos de contacto y direcciones. Tus pedidos ya cobrados se conservan (sin tus datos de cuenta) por obligación
              fiscal. Si eres personal de un restaurante, se desactiva tu acceso.
            </div>
          )}
          <Campo id="arco-nombre" label="Tu nombre" error={errores.requesterName}>
            <input id="arco-nombre" className="input" autoComplete="name" maxLength={150} value={form.requesterName} onChange={(e) => set('requesterName', e.target.value)} />
          </Campo>
          <Campo id="arco-correo" label="Tu correo" error={errores.requesterEmail}
            ayuda="El de tu cuenta, o el que diste al pedir o reservar. Te mandaremos un enlace para confirmarlo.">
            <input id="arco-correo" type="email" className="input" autoComplete="email" maxLength={150} value={form.requesterEmail} onChange={(e) => set('requesterEmail', e.target.value)} />
          </Campo>
          <Campo id="arco-tel" label="Teléfono (opcional)" error={errores.requesterPhone}
            ayuda="Con él encontramos los pedidos que hiciste por teléfono o en caja.">
            <input id="arco-tel" type="tel" inputMode="numeric" className="input" maxLength={10} value={form.requesterPhone}
              onChange={(e) => set('requesterPhone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
          </Campo>
          {!cancelacion && (
            <fieldset>
              <legend className="block text-sm font-medium text-gray-700 mb-2">¿Qué quieres hacer?</legend>
              <TiposArco value={form.type} onChange={(v) => set('type', v)} />
              {errores.type && <p className="text-red-600 text-xs mt-1">{errores.type}</p>}
            </fieldset>
          )}
          <Campo id="arco-detalle" label="Cuéntanos más (opcional)">
            <textarea id="arco-detalle" className="input" rows={3} maxLength={2000} value={form.details} onChange={(e) => set('details', e.target.value)}
              placeholder="Ej. en qué restaurante pediste o qué dato quieres corregir" />
          </Campo>
          <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" className="mt-1" checked={form.representative} onChange={(e) => set('representative', e.target.checked)} />
            Hago esta solicitud a nombre de otra persona (soy su representante)
          </label>
          {form.representative && (
            <Campo id="arco-rep" label="Nombre de la persona a la que representas" error={errores.representativeName}>
              <input id="arco-rep" className="input" maxLength={150} value={form.representativeName} onChange={(e) => set('representativeName', e.target.value)} />
            </Campo>
          )}
          <div>
            <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" className="mt-1" checked={aceptaAviso} onChange={(e) => { setAceptaAviso(e.target.checked); setErrores((x) => ({ ...x, aceptaAviso: '' })) }} />
              <span>Acepto el <Link to="/aviso-de-privacidad" target="_blank" className={link}>aviso de privacidad</Link></span>
            </label>
            {errores.aceptaAviso && <p className="text-red-600 text-xs mt-1">{errores.aceptaAviso}</p>}
          </div>
          {error && <p role="alert" className="rounded-xl bg-red-50 text-red-800 text-sm px-4 py-3">{error}</p>}
          <button type="submit" disabled={enviando}
            className={`w-full min-h-[48px] rounded-xl font-bold text-white disabled:opacity-50 ${cancelacion ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'}`}>
            {enviando ? 'Enviando...' : cancelacion ? 'Pedir que eliminen mi cuenta' : 'Enviar solicitud'}
          </button>
          {cancelacion && (
            <p className="text-center text-xs text-gray-600">
              ¿Buscas otro tipo de solicitud? <Link to="/arco" className={link}>Ve al formulario de derechos ARCO</Link>
            </p>
          )}
        </form>
      )}
    </LegalShell>
  )
}

/** Campo con etiqueta, ayuda y error. */
export function Campo({ id, label, ayuda, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {ayuda && <p className="text-xs text-gray-600 mt-1">{ayuda}</p>}
      {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
    </div>
  )
}

/** Los 6 tipos de solicitud como opciones grandes con su explicación. */
export function TiposArco({ value, onChange, name = 'arco-tipo' }) {
  return (
    <div className="space-y-2">
      {ARCO_TYPES.map(([v, label, hint]) => (
        <label key={v} className={`flex items-start gap-3 rounded-xl border-2 px-3 py-2.5 cursor-pointer transition-colors ${
          value === v ? 'border-purple-500 bg-purple-50' : 'border-[#E4E1DA] hover:bg-gray-50'}`}>
          <input type="radio" name={name} value={v} className="mt-1" checked={value === v} onChange={() => onChange(v)} />
          <span>
            <span className="block text-sm font-semibold text-gray-900">{label}</span>
            <span className="block text-xs text-gray-600">{hint}</span>
          </span>
        </label>
      ))}
    </div>
  )
}
