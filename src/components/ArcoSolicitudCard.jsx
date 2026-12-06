import { useState } from 'react'
import {
  ARCO_TYPE_LABELS, ARCO_STATUS_LABELS, ARCO_OUTCOME_LABELS, ARCO_CERRADAS, fmtFechaHora, fmtDia,
} from '../utils/arcoTypes'

/**
 * Una solicitud ARCO vista por su titular: estado, plazos, lo que se le pidió (con el formulario
 * para responder), la respuesta y lo que se hizo. La usan el seguimiento por enlace y "Mis
 * solicitudes ARCO" (personal y clientes de la página web). `onResponder(texto)` regresa una promesa.
 */
export default function ArcoSolicitudCard({ req, onResponder, enMarco = true }) {
  const status = ARCO_STATUS_LABELS[req.status] ?? { label: req.status, color: 'bg-gray-100 text-gray-700' }
  const [respuesta, setRespuesta] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function responder(e) {
    e.preventDefault()
    if (!respuesta.trim()) { setError('Escribe tu respuesta'); return }
    setEnviando(true)
    setError('')
    try {
      await onResponder(respuesta.trim())
      setRespuesta('')
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo enviar tu respuesta')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <article className={`space-y-3 ${enMarco ? 'rounded-2xl border border-[#E4E1DA] bg-white p-4 sm:p-5' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${status.color}`}>{status.label}</span>
        <span className="text-sm font-bold text-gray-900">{ARCO_TYPE_LABELS[req.type] ?? req.type}</span>
        <span className="text-xs text-gray-600 ml-auto">Folio #{req.id}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="text-gray-600">Enviada</dt><dd>{fmtFechaHora(req.createdAt)}</dd>
        {req.receivedAt && <><dt className="text-gray-600">Recibida</dt><dd>{fmtFechaHora(req.receivedAt)}</dd></>}
        {req.dueDate && !ARCO_CERRADAS.includes(req.status) && (
          <><dt className="text-gray-600">Te respondemos a más tardar</dt><dd>{fmtDia(req.dueDate)}{req.extended ? ' (plazo extendido)' : ''}</dd></>
        )}
        {req.clienteTienda && <><dt className="text-gray-600">Desde tu cuenta en</dt><dd>{req.clienteTienda}</dd></>}
      </dl>
      {req.details && <p className="text-sm text-gray-700 whitespace-pre-wrap bg-[#F7F6F2] rounded-xl px-3 py-2">{req.details}</p>}

      {req.status === 'PENDING_EMAIL' && (
        <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-3 py-2">Falta que confirmes tu correo con el enlace que te mandamos.</p>
      )}

      {req.status === 'INFO_REQUESTED' && (
        <form noValidate onSubmit={responder} className="rounded-xl bg-orange-50 border border-orange-200 px-3 py-3 space-y-2">
          <p className="text-sm text-orange-900"><strong>Necesitamos esto de tu parte:</strong> {req.infoRequest}</p>
          {req.infoDue && <p className="text-xs text-orange-800">Respóndenos antes del {fmtDia(req.infoDue)}; si no, la solicitud se cierra.</p>}
          {onResponder && (
            <>
              <label htmlFor={`arco-resp-${req.id}`} className="sr-only">Tu respuesta</label>
              <textarea id={`arco-resp-${req.id}`} className="input" rows={3} maxLength={2000} value={respuesta}
                onChange={(e) => { setRespuesta(e.target.value); setError('') }} placeholder="Escribe tu respuesta" />
              {error && <p className="text-red-600 text-xs">{error}</p>}
              <button type="submit" className="btn-primary" disabled={enviando}>{enviando ? 'Enviando...' : 'Enviar respuesta'}</button>
            </>
          )}
        </form>
      )}

      {req.infoResponse && req.status !== 'INFO_REQUESTED' && (
        <p className="text-sm text-gray-700"><span className="text-gray-600">Tu respuesta:</span> {req.infoResponse}</p>
      )}

      {req.outcome && (
        <div className="rounded-xl bg-[#F7F6F2] px-3 py-2 text-sm space-y-1">
          <p className="font-bold text-gray-900">Respuesta: {ARCO_OUTCOME_LABELS[req.outcome] ?? req.outcome}</p>
          {req.resolutionNotes && <p className="text-gray-700 whitespace-pre-wrap">{req.resolutionNotes}</p>}
          {req.legalBasis && <p className="text-gray-700 whitespace-pre-wrap"><span className="font-semibold">Motivo:</span> {req.legalBasis}</p>}
          <p className="text-xs text-gray-600">Respondida el {fmtFechaHora(req.resolvedAt)}</p>
        </div>
      )}

      {req.status === 'COMPLETED' && req.executionSummary && (
        <div className="rounded-xl bg-[#E7F3EC] px-3 py-2 text-sm">
          <p className="font-bold text-[#22603C]">Qué se hizo</p>
          <p className="text-[#22603C] whitespace-pre-wrap">{req.executionSummary}</p>
        </div>
      )}

      {req.status === 'NOT_FILED' && (
        <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-3 py-2">
          Se cerró porque no recibimos a tiempo la información que te pedimos. Si todavía te interesa, haz una nueva solicitud.
        </p>
      )}
    </article>
  )
}
