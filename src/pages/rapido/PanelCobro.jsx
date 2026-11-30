import { useState } from 'react'
import { billetes } from '../../utils/billetes'

const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)
const r2 = (n) => Math.round(Number(n) * 100) / 100
const METODOS = [['CASH', 'Efectivo'], ['CARD', 'Tarjeta'], ['TRANSFER', 'Transferencia'], ['MIXTO', 'Mixto']]
const NOMBRE = { CASH: 'efectivo', CARD: 'tarjeta', TRANSFER: 'transferencia' }

const btnSel = (on) => (on ? 'border-2 border-purple-600 bg-purple-50 text-purple-800' : 'border border-[#D9D5CC] bg-white text-gray-700')

/**
 * Cobro de una cuenta en el modo rápido: propina (solo en el primer pago de la cuenta), método
 * (efectivo, tarjeta, transferencia o mixto: una parte en efectivo y el resto con tarjeta o
 * transferencia), billetes rápidos y cambio. La cuenta siempre se cobra completa.
 *
 * Props: `monto` (lo que falta de la cuenta, sin propina), `conPropina`, `topePropina` (%),
 * `etiqueta` (texto extra del botón, ej. " y liberar mesa"), `busy`, y `onCobrar(cobro)` con
 * `{ pagos: [{ metodo, monto, recibido?, referencia? }], propina, propinaPorcentaje?, propinaMonto?, total, cambio }`.
 */
export default function PanelCobro({ monto, conPropina = true, topePropina = 50, etiqueta = '', busy = false, onCobrar }) {
  const [metodo, setMetodo] = useState('CASH')
  const [segundo, setSegundo] = useState('CARD') // pago mixto: con qué se paga el resto
  const [efectivoMixto, setEfectivoMixto] = useState('')
  // propinaModo: 'NONE' | '10' | '15' | 'MONTO' | 'PORCENTAJE'
  const [propinaModo, setPropinaModo] = useState('NONE')
  const [propinaValor, setPropinaValor] = useState('')
  const [recibido, setRecibido] = useState(null) // null = exacto
  const [otroMonto, setOtroMonto] = useState('')
  const [referencia, setReferencia] = useState('')

  const subtotal = r2(monto)
  const propinaTipo = propinaModo === '10' || propinaModo === '15' ? 'PORCENTAJE' : propinaModo
  const propinaNum = propinaModo === '10' || propinaModo === '15' ? Number(propinaModo)
    : propinaValor === '' ? null : Number(propinaValor)
  const propinaMaxMonto = Math.floor(subtotal * topePropina) / 100
  const propinaExcede = propinaNum != null && !Number.isNaN(propinaNum)
    && (propinaTipo === 'PORCENTAJE' ? propinaNum > topePropina : propinaNum > propinaMaxMonto)
  const propinaNegativa = propinaNum != null && propinaNum < 0
  const propinaInvalida = conPropina && (propinaExcede || propinaNegativa || (propinaNum != null && Number.isNaN(propinaNum)))
  // Misma fórmula que el backend (PagoService): porcentaje sobre el subtotal, redondeado a centavos.
  const propina = !conPropina || propinaTipo === 'NONE' || propinaNum == null || propinaInvalida ? 0
    : propinaTipo === 'PORCENTAJE' ? Math.round(subtotal * propinaNum) / 100 : r2(propinaNum)
  const total = r2(subtotal + propina)

  // Pago mixto: cuánto en efectivo; el resto va con tarjeta o transferencia.
  const mixto = metodo === 'MIXTO'
  const efectivoNum = Number(efectivoMixto)
  const errorMixto = !mixto ? ''
    : efectivoMixto.trim() === '' ? 'Escribe cuánto paga en efectivo'
      : !Number.isFinite(efectivoNum) || efectivoNum <= 0 ? 'El efectivo debe ser mayor a $0'
        : r2(efectivoNum) >= total ? `El efectivo debe ser menor al total (${fmt(total)}); si paga todo en efectivo, elige Efectivo`
          : ''
  const efectivo = metodo === 'CASH' ? total : mixto && !errorMixto ? r2(efectivoNum) : 0
  const resto = mixto && !errorMixto ? r2(total - efectivo) : 0
  const usaEfectivo = metodo === 'CASH' || (mixto && !errorMixto)
  const recibidoNum = recibido === 'otro' ? Number(otroMonto) || 0 : recibido ?? efectivo
  const cambio = usaEfectivo ? r2(recibidoNum - efectivo) : 0
  const faltaEfectivo = usaEfectivo && recibidoNum < efectivo - 0.001
  const necesitaRef = metodo === 'TRANSFER' || (mixto && segundo === 'TRANSFER')
  const faltaRef = necesitaRef && !referencia.trim()
  const listo = total > 0 && !busy && !propinaInvalida && !errorMixto && !faltaEfectivo && !faltaRef

  function cobrar() {
    if (!listo) return
    const ref = referencia.trim() || undefined
    const pagos = mixto
      ? [{ metodo: 'CASH', monto: efectivo, recibido: recibidoNum }, { metodo: segundo, monto: resto, referencia: segundo === 'TRANSFER' ? ref : undefined }]
      : [{ metodo, monto: total, recibido: metodo === 'CASH' ? recibidoNum : undefined, referencia: metodo === 'TRANSFER' ? ref : undefined }]
    onCobrar({
      pagos, propina, total, cambio,
      propinaPorcentaje: propina > 0 && propinaTipo === 'PORCENTAJE' ? propinaNum : undefined,
      propinaMonto: propina > 0 && propinaTipo === 'MONTO' ? propina : undefined,
    })
  }

  const cambiarMetodo = (k) => { setMetodo(k); setRecibido(null); setOtroMonto('') }

  return (
    <div className="space-y-3">
      {conPropina ? (
        <div className="border border-[#ECE9E2] rounded-xl p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-gray-600 font-semibold">Propina (opcional)</span>
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Tipo de propina">
              {[['NONE', 'Sin propina'], ['10', '10%'], ['15', '15%'], ['MONTO', '$'], ['PORCENTAJE', 'Otro %']]
                .filter(([v]) => !(v === '10' || v === '15') || Number(v) <= topePropina).map(([v, label]) => (
                <button key={v} type="button" role="radio" aria-checked={propinaModo === v}
                  onClick={() => { setPropinaModo(v); setPropinaValor(''); setRecibido(null) }}
                  className={`min-h-[36px] min-w-[44px] px-3 rounded-lg text-[13px] font-bold border ${propinaModo === v ? 'bg-purple-600 border-purple-600 text-white' : 'border-[#D9D5CC] bg-white text-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {(propinaModo === 'MONTO' || propinaModo === 'PORCENTAJE') && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="propina-valor" className="sr-only">{propinaTipo === 'PORCENTAJE' ? 'Porcentaje de propina' : 'Monto de propina'}</label>
              <input id="propina-valor" className="input !w-28" type="number" min="0" step="0.01" inputMode="decimal" autoFocus
                placeholder={propinaTipo === 'PORCENTAJE' ? 'Ej. 10' : 'Ej. 20.00'}
                value={propinaValor} onChange={(e) => { setPropinaValor(e.target.value); setRecibido(null) }} />
              {propinaExcede ? (
                <p className="text-xs text-red-600">{propinaTipo === 'PORCENTAJE' ? `La propina no puede pasar del ${topePropina}%` : `La propina no puede pasar del ${topePropina}% de la cuenta (${fmt(propinaMaxMonto)})`}</p>
              ) : propinaNegativa ? (
                <p className="text-xs text-red-600">La propina no puede ser negativa</p>
              ) : null}
            </div>
          )}
          {propina > 0 && <p className="text-xs text-gray-600">Propina: <span className="font-bold text-gray-800">{fmt(propina)}</span></p>}
        </div>
      ) : (
        <p className="text-xs text-gray-600">Esta cuenta ya tiene un pago: aquí se cobra lo que falta (la propina solo va en el primer pago).</p>
      )}

      <div className="border-t border-[#ECE9E2] pt-2.5 flex justify-between items-baseline">
        <span className="font-extrabold">{conPropina ? 'Total' : 'Falta por pagar'}</span>
        <span className="text-2xl font-extrabold">{fmt(total)}</span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {METODOS.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={metodo === k} onClick={() => cambiarMetodo(k)}
            className={`min-h-[48px] rounded-xl text-[13px] sm:text-sm font-bold ${btnSel(metodo === k)}`}>
            {label}
          </button>
        ))}
      </div>

      {mixto && (
        <div className="rounded-xl bg-purple-50 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <label htmlFor="efectivo-mixto" className="text-sm font-semibold text-gray-700 shrink-0">Paga en efectivo $</label>
            <input id="efectivo-mixto" type="text" inputMode="decimal" className="input" placeholder="Ej. 100" autoFocus
              value={efectivoMixto} onChange={(e) => { setEfectivoMixto(e.target.value); setRecibido(null) }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5" role="radiogroup" aria-label="El resto se paga con">
              {[['CARD', 'Tarjeta'], ['TRANSFER', 'Transferencia']].map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={segundo === k} onClick={() => setSegundo(k)}
                  className={`min-h-[36px] px-3 rounded-lg text-[13px] font-bold border ${segundo === k ? 'bg-purple-600 border-purple-600 text-white' : 'border-[#D9D5CC] bg-white text-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
            <span className="text-sm font-extrabold text-gray-800">{errorMixto ? '' : `El resto: ${fmt(resto)}`}</span>
          </div>
          {errorMixto && <p className="text-xs text-red-600" role="alert">{errorMixto}</p>}
        </div>
      )}

      {usaEfectivo && (
        <>
          {mixto && <p className="text-sm font-semibold text-gray-600">¿Con cuánto paga la parte en efectivo?</p>}
          <div className="grid grid-cols-4 gap-2">
            <button type="button" aria-pressed={recibido === null} onClick={() => setRecibido(null)}
              className={`min-h-[44px] rounded-xl text-sm font-extrabold ${recibido === null ? 'border-2 border-gray-900' : 'border border-[#D9D5CC]'} bg-white`}>Exacto</button>
            {billetes(efectivo).map((b) => (
              <button key={b} type="button" aria-pressed={recibido === b} onClick={() => setRecibido(b)}
                className={`min-h-[44px] rounded-xl text-sm font-extrabold ${recibido === b ? 'border-2 border-gray-900' : 'border border-[#D9D5CC]'} bg-white`}>
                {fmt(b).replace('.00', '')}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="otro-monto" className="text-sm font-semibold text-gray-600 shrink-0">Otro monto</label>
            <input id="otro-monto" type="number" min={0} inputMode="decimal" className="input no-spinner" placeholder="Ej. 1000"
              value={recibido === 'otro' ? otroMonto : ''} onChange={(e) => { setRecibido('otro'); setOtroMonto(e.target.value) }} />
          </div>
          <div className="border-t border-[#ECE9E2] pt-2.5 flex justify-between items-baseline" aria-live="polite">
            {faltaEfectivo
              ? <><span className="font-extrabold text-red-700">Falta</span><span className="text-2xl font-extrabold text-red-700">{fmt(efectivo - recibidoNum)}</span></>
              : <><span className="font-extrabold text-[#22603C]">Cambio</span><span className="text-2xl font-extrabold text-[#22603C]">{fmt(cambio)}</span></>}
          </div>
        </>
      )}

      {necesitaRef && (
        <div>
          <label htmlFor="ref-transfer" className="text-sm font-semibold text-gray-600">Referencia o folio de la transferencia (obligatoria)</label>
          <input id="ref-transfer" className="input" maxLength={100} value={referencia} onChange={(e) => setReferencia(e.target.value)} />
          <p className="text-xs text-gray-600 mt-1">Queda por verificar hasta que un administrador confirme que llegó al banco.</p>
        </div>
      )}

      <button type="button" disabled={!listo} onClick={cobrar}
        className="w-full min-h-[56px] rounded-2xl bg-gray-900 text-white text-base font-extrabold disabled:opacity-50 disabled:cursor-not-allowed">
        {busy ? 'Cobrando…'
          : mixto && !errorMixto ? `Cobrar ${fmt(total)} · efectivo ${fmt(efectivo)} + ${NOMBRE[segundo]} ${fmt(resto)}${etiqueta}`
            : `Cobrar ${fmt(total)}${etiqueta}`}
      </button>
    </div>
  )
}
