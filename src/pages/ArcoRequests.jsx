import { useEffect, useState } from 'react'
import {
  getArcoRequests, createArcoRequestInPerson, verifyArcoIdentity, requestArcoInfo,
  extendArcoRequest, respondArcoRequest, executeArcoRequest, openArcoConstancia,
} from '../api/arco'
import { useNotify } from '../context/NotifyContext'
import { useEscapeKey } from '../hooks/useEscapeKey'
import {
  ARCO_TYPE_LABELS, ARCO_STATUS_LABELS, ARCO_CHANNEL_LABELS, ARCO_OUTCOME_LABELS, ARCO_IDENTITY_LABELS,
  ARCO_TYPE_GUIDANCE, ARCO_STRONG_IDENTITY_TYPES, ARCO_CERRADAS, fmtFechaHora, fmtDia,
} from '../utils/arcoTypes'
import { Campo, TiposArco } from './legal/ArcoRequest'
import ModalCloseButton from '../components/ModalCloseButton'

const FILTROS = [
  ['', 'Todas'], ['PENDING', 'Pendientes'], ['INFO_REQUESTED', 'Esperando información'], ['APPROVED', 'Por llevar a cabo'],
  ['PENDING_EMAIL', 'Sin confirmar correo'], ['COMPLETED', 'Completadas'], ['REJECTED', 'Improcedentes'], ['NOT_FILED', 'No presentadas'],
]

/** ¿Se vence en 3 días o menos (o ya se venció)? */
const porVencer = (d) => d && (new Date(`${d}T23:59:59`) - new Date()) / 86400000 <= 3

/**
 * "Solicitudes ARCO" (solo super administrador): todas las solicitudes de derechos ARCO de la
 * plataforma, con todo su ciclo: verificar identidad, pedir información, extender el plazo,
 * responder y llevar a cabo; además registrar una en persona. No depende de la tienda elegida.
 */
export default function ArcoRequests() {
  const { notify } = useNotify()
  const [filtro, setFiltro] = useState('')
  const [lista, setLista] = useState(null)
  const [abierta, setAbierta] = useState(null)
  const [enPersona, setEnPersona] = useState(false)

  const cargar = () => getArcoRequests(filtro).then((r) => setLista(r.data.data ?? [])).catch(() => { setLista([]); notify('No se pudieron cargar las solicitudes', 'error') })
  useEffect(() => { setLista(null); cargar() }, [filtro]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
        <h1 className="text-2xl font-extrabold text-gray-900">Solicitudes ARCO</h1>
        <button type="button" className="btn-primary" onClick={() => setEnPersona(true)}>+ Registrar en persona</button>
      </div>
      <p className="text-sm text-gray-600 mb-5">
        Solicitudes sobre datos personales (Acceso, Rectificación, Cancelación, Oposición, Revocación, Limitación) de clientes y
        personal de todos los restaurantes. Plazo legal: 20 días hábiles para responder y 15 para llevarla a cabo.
      </p>
      <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filtrar por estado">
        {FILTROS.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${filtro === v ? 'bg-gray-900 text-white' : 'bg-[#EFEDE7] text-gray-700 hover:bg-[#E4E1DA]'}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="card !p-0 overflow-hidden">
        {lista === null ? (
          <p className="p-10 text-center text-sm text-gray-500">Cargando...</p>
        ) : lista.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-600">Sin solicitudes.</p>
        ) : (
          <ul className="divide-y divide-[#E4E1DA]">
            {lista.map((req) => (
              <Fila key={req.id} req={req} abierta={abierta === req.id} onToggle={() => setAbierta(abierta === req.id ? null : req.id)}
                onCambio={() => cargar()} />
            ))}
          </ul>
        )}
      </div>
      {enPersona && <EnPersonaModal onClose={() => setEnPersona(false)} onCreada={() => { setEnPersona(false); cargar() }} />}
    </div>
  )
}

function Fila({ req, abierta, onToggle, onCambio }) {
  const st = ARCO_STATUS_LABELS[req.status]
  const plazo = req.status === 'APPROVED' ? req.executionDue : ['PENDING', 'INFO_REQUESTED'].includes(req.status) ? req.dueDate : null
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={abierta}
        className="w-full text-left px-5 py-4 hover:bg-[#F7F6F2] flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-xs text-gray-600 tabular-nums">#{req.id}</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${st.color}`}>{st.label}</span>
        <span className="text-sm font-bold text-gray-900">{ARCO_TYPE_LABELS[req.type]}</span>
        <span className="text-sm text-gray-800">{req.requesterName}</span>
        <span className="text-sm text-gray-600">{req.requesterEmail || '(sin correo)'}</span>
        <span className="text-[11px] font-semibold text-gray-600 border border-[#E4E1DA] rounded px-1.5 py-0.5">
          {ARCO_CHANNEL_LABELS[req.channel]}{req.clienteTienda ? ` · ${req.clienteTienda}` : ''}
        </span>
        <span className={`text-xs ml-auto ${plazo && porVencer(plazo) ? 'text-red-700 font-bold' : 'text-gray-600'}`}>
          {plazo ? `Vence ${fmtDia(plazo)}` : fmtFechaHora(req.createdAt)}
        </span>
      </button>
      {abierta && <Detalle req={req} onCambio={onCambio} />}
    </li>
  )
}

function Detalle({ req, onCambio }) {
  const guia = ARCO_TYPE_GUIDANCE[req.type]
  const cerrada = ARCO_CERRADAS.includes(req.status)
  const pideIdentidad = ARCO_STRONG_IDENTITY_TYPES.includes(req.type)
  return (
    <div className="px-5 pb-5 pt-1 bg-[#F7F6F2] space-y-3">
      <div className="rounded-xl bg-purple-50 border border-purple-100 px-4 py-3 text-sm space-y-1">
        <p className="text-purple-900"><strong>¿Qué es {ARCO_TYPE_LABELS[req.type]}?</strong> {guia.meaning}</p>
        <p className="text-purple-900"><strong>Cómo resolverla:</strong> {guia.howTo}</p>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-white border border-[#E4E1DA] rounded-xl px-3 py-2">
        <div><dt className="text-gray-600">Teléfono</dt><dd>{req.requesterPhone || '—'}</dd></div>
        <div><dt className="text-gray-600">Recibida</dt><dd>{fmtFechaHora(req.receivedAt)}</dd></div>
        <div><dt className="text-gray-600">Responder a más tardar</dt><dd>{fmtDia(req.dueDate)}{req.extended ? ' (extendido)' : ''}</dd></div>
        {req.executionDue && <div><dt className="text-gray-600">Llevar a cabo a más tardar</dt><dd>{fmtDia(req.executionDue)}</dd></div>}
        {req.createdByName && <div><dt className="text-gray-600">Registrada por</dt><dd>{req.createdByName}</dd></div>}
      </dl>
      {req.representative && <p className="text-sm text-gray-800"><strong>Actúa a nombre de:</strong> {req.representativeName}</p>}
      {req.details && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">Lo que escribió</p>
          <p className="text-sm text-gray-800 whitespace-pre-wrap">{req.details}</p>
        </div>
      )}
      {req.extensionReason && <p className="text-sm text-gray-700"><strong>Motivo de la extensión:</strong> {req.extensionReason}</p>}

      {req.identityVerifiedAt ? (
        <p className="text-sm text-gray-700 bg-white border border-[#E4E1DA] rounded-xl px-3 py-2">
          <strong>Identidad verificada</strong> ({ARCO_IDENTITY_LABELS[req.identityMethod] ?? req.identityMethod}), {fmtFechaHora(req.identityVerifiedAt)}.
          {req.identityNotes && <span className="block text-gray-600">{req.identityNotes}</span>}
        </p>
      ) : pideIdentidad && !cerrada && req.status !== 'PENDING_EMAIL' ? (
        <VerificarIdentidad id={req.id} onCambio={onCambio} />
      ) : null}

      {req.status === 'PENDING_EMAIL' && (
        <p className="text-sm text-gray-700 bg-white border border-[#E4E1DA] rounded-xl px-3 py-2">
          Falta que la persona confirme su correo. Si no lo hace en 3 días, la solicitud se descarta sola.
        </p>
      )}
      {req.status === 'INFO_REQUESTED' && (
        <p className="text-sm text-orange-900 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
          <strong>Se le pidió:</strong> {req.infoRequest}
          {req.infoDue && <span className="block text-xs text-orange-800">Debe responder antes del {fmtDia(req.infoDue)}.</span>}
        </p>
      )}
      {req.infoResponse && (
        <div className="bg-white border border-[#E4E1DA] rounded-xl px-3 py-2 text-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">Respondió</p>
          {req.infoRequest && <p className="text-xs text-gray-600 mb-1">A: {req.infoRequest}</p>}
          <p className="text-gray-800 whitespace-pre-wrap">{req.infoResponse}</p>
        </div>
      )}
      {req.outcome && (
        <div className="bg-white border border-[#E4E1DA] rounded-xl px-3 py-2 text-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">
            {ARCO_OUTCOME_LABELS[req.outcome]} · respondió {req.resolvedByName || '—'} · {fmtFechaHora(req.resolvedAt)}
          </p>
          <p className="text-gray-800 whitespace-pre-wrap">{req.resolutionNotes}</p>
          {req.legalBasis && <p className="text-gray-700 text-xs mt-1"><strong>Motivo:</strong> {req.legalBasis}</p>}
        </div>
      )}
      {req.executionSummary && (
        <div className="bg-[#E7F3EC] rounded-xl px-3 py-2 text-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-[#22603C] mb-1">
            Llevada a cabo por {req.executedByName || '—'} · {fmtFechaHora(req.executedAt)}
          </p>
          <p className="text-[#22603C] whitespace-pre-wrap">{req.executionSummary}</p>
        </div>
      )}

      <Acciones req={req} onCambio={onCambio} />
    </div>
  )
}

/** Botones de lo que se puede hacer según el estado; cada uno abre su formulario. */
function Acciones({ req, onCambio }) {
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState(null)
  const pend = req.status === 'PENDING'
  const verConstancia = () => openArcoConstancia(req.id).catch(() => notify('No se pudo abrir la constancia', 'error'))
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {pend && <button type="button" className="btn-primary text-sm" onClick={() => setAbierto('responder')}>Responder</button>}
        {req.status === 'APPROVED' && <button type="button" className="btn-primary text-sm" onClick={() => setAbierto('ejecutar')}>Llevar a cabo</button>}
        {pend && <button type="button" className="btn-secondary text-sm" onClick={() => setAbierto('info')}>Pedir información</button>}
        {['PENDING', 'INFO_REQUESTED', 'APPROVED'].includes(req.status) && !req.extended && req.dueDate && (
          <button type="button" className="btn-secondary text-sm" onClick={() => setAbierto('extender')}>Extender plazo (+20 días hábiles)</button>
        )}
        {(req.outcome || req.status === 'COMPLETED') && <button type="button" className="btn-secondary text-sm" onClick={verConstancia}>Ver constancia (PDF)</button>}
      </div>
      {abierto === 'responder' && <Responder req={req} onCerrar={() => setAbierto(null)} onCambio={onCambio} />}
      {abierto === 'ejecutar' && (
        <TextoYEnviar titulo="Llevar a cabo" etiqueta="Qué hiciste (queda en la constancia)" boton="Llevar a cabo y cerrar"
          ayuda={req.type === 'CANCELLATION' || req.type === 'ACCESS' ? 'El sistema agrega solo lo que hace automáticamente (ver la guía de arriba).' : null}
          confirmar="¿Llevar a cabo esta solicitud y cerrarla? No se puede deshacer."
          onCerrar={() => setAbierto(null)}
          onEnviar={(t) => executeArcoRequest(req.id, { summary: t }).then(() => { notify('Solicitud completada', 'success'); onCambio() })} />
      )}
      {abierto === 'info' && (
        <TextoYEnviar titulo="Pedir información" etiqueta="Qué necesitas que te confirme o envíe" boton="Enviar"
          ayuda="Le llega por correo; tiene 10 días hábiles para responder o la solicitud se cierra."
          onCerrar={() => setAbierto(null)}
          onEnviar={(t) => requestArcoInfo(req.id, { infoRequest: t }).then(() => { notify('Se le pidió información', 'success'); onCambio() })} />
      )}
      {abierto === 'extender' && (
        <TextoYEnviar titulo="Extender plazo" etiqueta="Motivo de la extensión" boton="Extender" corto
          ayuda="Solo se puede extender una vez."
          onCerrar={() => setAbierto(null)}
          onEnviar={(t) => extendArcoRequest(req.id, { reason: t }).then(() => { notify('Plazo extendido', 'success'); onCambio() })} />
      )}
    </div>
  )
}

function VerificarIdentidad({ id, onCambio }) {
  const { notify } = useNotify()
  const [metodo, setMetodo] = useState('IN_PERSON')
  const [notas, setNotas] = useState('')
  const [guardando, setGuardando] = useState(false)
  async function guardar() {
    if (!notas.trim()) { notify('Explica cómo verificaste su identidad', 'error'); return }
    setGuardando(true)
    try {
      await verifyArcoIdentity(id, { method: metodo, notes: notas.trim() })
      notify('Identidad verificada', 'success')
      onCambio()
    } catch (err) {
      notify(err.response?.data?.message || 'No se pudo guardar', 'error')
    } finally { setGuardando(false) }
  }
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-3 space-y-2">
      <p className="text-sm font-bold text-amber-900">Verifica la identidad de la persona antes de responder</p>
      <div className="flex flex-wrap gap-2">
        <label htmlFor={`metodo-${id}`} className="sr-only">Cómo la verificaste</label>
        <select id={`metodo-${id}`} className="input !w-auto" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
          <option value="IN_PERSON">En persona</option>
          <option value="PHONE">Por teléfono</option>
          <option value="OTHER">Otro medio</option>
        </select>
        <label htmlFor={`notas-${id}`} className="sr-only">Detalle</label>
        <input id={`notas-${id}`} className="input flex-1 min-w-[200px]" maxLength={500} placeholder="Ej. mostró su INE en el restaurante"
          value={notas} onChange={(e) => setNotas(e.target.value)} />
      </div>
      <button type="button" className="btn-primary text-sm" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando...' : 'Marcar como verificada'}</button>
    </div>
  )
}

function Responder({ req, onCerrar, onCambio }) {
  const { notify, confirmDialog } = useNotify()
  const [outcome, setOutcome] = useState('PROCEDENTE')
  const [motivo, setMotivo] = useState('')
  const [notas, setNotas] = useState('')
  const [guardando, setGuardando] = useState(false)
  const faltaIdentidad = ARCO_STRONG_IDENTITY_TYPES.includes(req.type) && !req.identityVerifiedAt
  async function guardar() {
    if (!notas.trim()) { notify('Escribe tu respuesta; queda en la constancia', 'error'); return }
    if (outcome !== 'PROCEDENTE' && !motivo.trim()) { notify('Explica el motivo o fundamento', 'error'); return }
    if (!(await confirmDialog(`¿Responder como "${ARCO_OUTCOME_LABELS[outcome]}"? Se le manda por correo y no se puede deshacer.`,
      { confirmText: 'Responder', danger: outcome === 'IMPROCEDENTE' }))) return
    setGuardando(true)
    try {
      await respondArcoRequest(req.id, { outcome, legalBasis: motivo.trim() || undefined, notes: notas.trim() })
      notify('Solicitud respondida', 'success')
      onCambio()
    } catch (err) {
      notify(err.response?.data?.message || 'No se pudo responder', 'error')
    } finally { setGuardando(false) }
  }
  return (
    <div className="bg-white border border-[#E4E1DA] rounded-xl px-4 py-3 space-y-3">
      <p className="text-sm font-bold text-gray-900">Responder</p>
      {faltaIdentidad && <p className="text-sm text-amber-900 bg-amber-50 rounded-lg px-3 py-2">Primero verifica su identidad (arriba).</p>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Resultado">
        {Object.entries(ARCO_OUTCOME_LABELS).map(([v, l]) => (
          <button key={v} type="button" aria-pressed={outcome === v} onClick={() => setOutcome(v)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold border-2 ${outcome === v
              ? (v === 'IMPROCEDENTE' ? 'border-red-600 bg-red-50 text-red-800' : 'border-green-700 bg-green-50 text-green-800')
              : 'border-[#E4E1DA] text-gray-700 hover:bg-gray-50'}`}>
            {l}
          </button>
        ))}
      </div>
      {outcome !== 'PROCEDENTE' && (
        <Campo id={`motivo-${req.id}`} label="Motivo o fundamento (obligatorio)">
          <textarea id={`motivo-${req.id}`} className="input" rows={2} maxLength={2000} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </Campo>
      )}
      <Campo id={`notas-resp-${req.id}`} label="Respuesta para la persona (queda en la constancia)">
        <textarea id={`notas-resp-${req.id}`} className="input" rows={3} maxLength={2000} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Campo>
      <div className="flex gap-2">
        <button type="button" className="btn-primary" disabled={guardando || faltaIdentidad} onClick={guardar}>{guardando ? 'Guardando...' : 'Guardar respuesta'}</button>
        <button type="button" className="btn-secondary" onClick={onCerrar}>Cancelar</button>
      </div>
    </div>
  )
}

/** Formulario de un solo texto (pedir información, extender, llevar a cabo). */
function TextoYEnviar({ titulo, etiqueta, ayuda, boton, confirmar, corto, onEnviar, onCerrar }) {
  const { notify, confirmDialog } = useNotify()
  const [texto, setTexto] = useState('')
  const [guardando, setGuardando] = useState(false)
  const id = `txt-${titulo.replace(/\s/g, '')}`
  async function enviar() {
    if (!texto.trim()) { notify(`Escribe: ${etiqueta.toLowerCase()}`, 'error'); return }
    if (confirmar && !(await confirmDialog(confirmar, { confirmText: boton, danger: false }))) return
    setGuardando(true)
    try {
      await onEnviar(texto.trim())
    } catch (err) {
      notify(err.response?.data?.message || 'No se pudo guardar', 'error')
      setGuardando(false)
    }
  }
  return (
    <div className="bg-white border border-[#E4E1DA] rounded-xl px-4 py-3 space-y-2">
      <p className="text-sm font-bold text-gray-900">{titulo}</p>
      <Campo id={id} label={etiqueta} ayuda={ayuda}>
        {corto
          ? <input id={id} className="input" maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} />
          : <textarea id={id} className="input" rows={3} maxLength={2000} value={texto} onChange={(e) => setTexto(e.target.value)} />}
      </Campo>
      <div className="flex gap-2">
        <button type="button" className="btn-primary" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando...' : boton}</button>
        <button type="button" className="btn-secondary" onClick={onCerrar}>Cancelar</button>
      </div>
    </div>
  )
}

/** Registrar una solicitud de alguien que verificaste en persona (con o sin cuenta). */
function EnPersonaModal({ onClose, onCreada }) {
  const { notify } = useNotify()
  const [f, setF] = useState({ requesterName: '', requesterEmail: '', requesterPhone: '', type: '', details: '', representative: false, representativeName: '', identityNotes: '' })
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  useEscapeKey(onClose)
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setErrores((e) => ({ ...e, [k]: '' })) }

  async function guardar(ev) {
    ev.preventDefault()
    const e = {}
    if (!f.requesterName.trim()) e.requesterName = 'El nombre es obligatorio'
    if (!f.type) e.type = 'Elige qué quiere hacer'
    if (f.requesterPhone && f.requesterPhone.length !== 10) e.requesterPhone = 'El teléfono debe tener 10 dígitos'
    if (f.representative && !f.representativeName.trim()) e.representativeName = 'Escribe a quién representa'
    if (!f.identityNotes.trim()) e.identityNotes = 'Explica cómo verificaste su identidad'
    setErrores(e)
    if (Object.keys(e).length > 0) return
    setGuardando(true)
    try {
      await createArcoRequestInPerson({
        requesterName: f.requesterName.trim(),
        requesterEmail: f.requesterEmail.trim() || undefined,
        requesterPhone: f.requesterPhone || undefined,
        type: f.type,
        details: f.details.trim() || undefined,
        representative: f.representative,
        representativeName: f.representative ? f.representativeName.trim() : undefined,
        identityNotes: f.identityNotes.trim(),
      })
      notify('Solicitud registrada', 'success')
      onCreada()
    } catch (err) {
      notify(err.response?.data?.message || 'No se pudo registrar', 'error')
      setGuardando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="arco-persona-h">
      <form onSubmit={guardar} noValidate className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <ModalCloseButton onClick={onClose} />
        <div className="pr-10">
          <h2 id="arco-persona-h" className="text-lg font-extrabold text-gray-900">Registrar solicitud en persona</h2>
          <p className="text-xs text-gray-600 mt-1">Para alguien cuya identidad verificaste en persona, tenga o no cuenta.</p>
        </div>
        <Campo id="ap-nombre" label="Nombre" error={errores.requesterName}>
          <input id="ap-nombre" className="input" maxLength={150} value={f.requesterName} onChange={(e) => set('requesterName', e.target.value)} />
        </Campo>
        <Campo id="ap-correo" label="Correo (opcional)" ayuda="Con él se buscan sus cuentas y le llegan las respuestas.">
          <input id="ap-correo" type="email" className="input" maxLength={150} value={f.requesterEmail} onChange={(e) => set('requesterEmail', e.target.value)} />
        </Campo>
        <Campo id="ap-tel" label="Teléfono (opcional)" error={errores.requesterPhone} ayuda="Con él se buscan sus pedidos en caja.">
          <input id="ap-tel" type="tel" inputMode="numeric" className="input" maxLength={10} value={f.requesterPhone}
            onChange={(e) => set('requesterPhone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
        </Campo>
        <fieldset>
          <legend className="block text-sm font-medium text-gray-700 mb-2">¿Qué quiere hacer?</legend>
          <TiposArco value={f.type} onChange={(v) => set('type', v)} name="ap-tipo" />
          {errores.type && <p className="text-red-600 text-xs mt-1">{errores.type}</p>}
        </fieldset>
        <Campo id="ap-det" label="Detalle (opcional)">
          <textarea id="ap-det" className="input" rows={2} maxLength={2000} value={f.details} onChange={(e) => set('details', e.target.value)} />
        </Campo>
        <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="checkbox" className="mt-1" checked={f.representative} onChange={(e) => set('representative', e.target.checked)} />
          Actúa a nombre de otra persona
        </label>
        {f.representative && (
          <Campo id="ap-rep" label="A quién representa" error={errores.representativeName}>
            <input id="ap-rep" className="input" maxLength={150} value={f.representativeName} onChange={(e) => set('representativeName', e.target.value)} />
          </Campo>
        )}
        <Campo id="ap-ident" label="Cómo verificaste su identidad" error={errores.identityNotes}>
          <input id="ap-ident" className="input" maxLength={500} placeholder="Ej. mostró su INE" value={f.identityNotes} onChange={(e) => set('identityNotes', e.target.value)} />
        </Campo>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={guardando}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={guardando}>{guardando ? 'Guardando...' : 'Registrar'}</button>
        </div>
      </form>
    </div>
  )
}
