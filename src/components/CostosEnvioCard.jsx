import { useEffect, useState } from 'react'
import {
  getCostosEnvio, createCostoEnvio, updateCostoEnvio, setCostoEnvioActivo, setCostoEnvioPredeterminado, deleteCostoEnvio,
} from '../api/costosEnvio'
import { useNotify } from '../context/NotifyContext'
import Icon from './Icon'

const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n ?? 0))

/** Monto escrito ("$50", "1,200.50") → número, o NaN si no es válido. */
const monto = (s) => {
  const t = String(s ?? '').replace(/[$,\s]/g, '')
  return t === '' ? NaN : Number(t)
}

/**
 * Datos de la tienda → Costos de envío a domicilio: la lista de costos (por zona) que se elige
 * al capturar un pedido a domicilio. El marcado con ● es el predeterminado: viene elegido en cada
 * pedido y es el que cobra la página web. Cada cambio se guarda al momento (no con "Guardar datos").
 */
export default function CostosEnvioCard() {
  const { notify, confirmDialog } = useNotify()
  const [costos, setCostos] = useState(null)
  const [nombre, setNombre] = useState('')
  const [costo, setCosto] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editando, setEditando] = useState(null) // { id, nombre, costo }

  const cargar = () => getCostosEnvio().then((r) => setCostos(r.data.data ?? [])).catch(() => setCostos([]))
  useEffect(() => { cargar() }, [])

  async function hacer(fn, ok) {
    setBusy(true)
    try {
      await fn()
      if (ok) notify(ok, 'success')
      await cargar()
      return true
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo guardar', 'error')
      return false
    } finally { setBusy(false) }
  }

  async function agregar() {
    const n = nombre.trim()
    const c = monto(costo)
    if (!n) return setError('Escribe el nombre, por ejemplo "Zona norte".')
    if (!Number.isFinite(c) || c < 0) return setError('Pon un costo válido, de $0 en adelante.')
    setError('')
    if (await hacer(() => createCostoEnvio({ nombre: n, costo: c }), `${n} se agregó`)) { setNombre(''); setCosto('') }
  }

  async function guardarEdicion() {
    const n = editando.nombre.trim()
    const c = monto(editando.costo)
    if (!n || !Number.isFinite(c) || c < 0) return notify('Revisa el nombre y el costo', 'error')
    if (await hacer(() => updateCostoEnvio(editando.id, { nombre: n, costo: c }), 'Costo de envío actualizado')) setEditando(null)
  }

  async function borrar(ce) {
    const ok = await confirmDialog(`¿Borrar "${ce.nombre}"? Ya no se podrá elegir en los pedidos. Los pedidos que ya lo tienen no cambian.`, { confirmText: 'Borrar' })
    if (ok) hacer(() => deleteCostoEnvio(ce.id), `${ce.nombre} se borró`)
  }

  const enter = (fn) => (e) => { if (e.key === 'Enter') { e.preventDefault(); fn() } }

  return (
    <section className="card space-y-3" aria-labelledby="costos-envio-h">
      <div>
        <h2 id="costos-envio-h" className="text-sm font-semibold text-gray-800">🛵 Costos de envío a domicilio</h2>
        <p className="text-xs text-gray-600 mt-1">
          Al capturar un pedido a domicilio se elige cuál aplica. El marcado con ● viene elegido y es el que cobra la página web.
          Cada cambio se guarda al momento.
        </p>
      </div>

      {costos === null ? <p className="text-sm text-gray-500">Cargando...</p> : (
        <ul className="space-y-2">
          {costos.length === 0 && (
            <li className="text-sm text-gray-600 bg-[#F7F6F2] rounded-lg px-3 py-2">
              Sin costos de envío: no se pueden capturar pedidos a domicilio. Agrega el primero abajo.
            </li>
          )}
          {costos.map((ce) => {
            const pred = !!ce.predeterminado
            const activo = ce.activo !== false
            if (editando?.id === ce.id) {
              return (
                <li key={ce.id} className="flex flex-wrap items-end gap-2 rounded-lg border border-purple-300 bg-purple-50 p-2">
                  <div className="flex-1 min-w-[140px]">
                    <label htmlFor={`ce-n-${ce.id}`} className="block text-xs text-gray-600 mb-1">Nombre</label>
                    <input id={`ce-n-${ce.id}`} className="input" maxLength={40} autoFocus value={editando.nombre}
                      onKeyDown={enter(guardarEdicion)} onChange={(e) => setEditando({ ...editando, nombre: e.target.value })} />
                  </div>
                  <div className="w-28">
                    <label htmlFor={`ce-c-${ce.id}`} className="block text-xs text-gray-600 mb-1">Costo</label>
                    <input id={`ce-c-${ce.id}`} className="input" inputMode="decimal" value={editando.costo}
                      onKeyDown={enter(guardarEdicion)} onChange={(e) => setEditando({ ...editando, costo: e.target.value })} />
                  </div>
                  <button type="button" className="btn-secondary" onClick={() => setEditando(null)}>Cancelar</button>
                  <button type="button" className="btn-primary" disabled={busy} onClick={guardarEdicion}>Guardar</button>
                </li>
              )
            }
            return (
              <li key={ce.id} className={`flex items-center gap-3 rounded-lg border border-[#E4E1DA] px-3 py-2 ${activo ? '' : 'opacity-60'}`}>
                <button type="button" role="radio" aria-checked={pred} disabled={busy || !activo || pred}
                  aria-label={`Usar ${ce.nombre} como predeterminado`} title={activo ? 'Hacerlo el predeterminado' : 'Actívalo primero'}
                  onClick={() => hacer(() => setCostoEnvioPredeterminado(ce.id), `${ce.nombre} es ahora el predeterminado`)}
                  className={`w-5 h-5 shrink-0 rounded-full border-2 grid place-items-center ${pred ? 'border-purple-600' : 'border-[#D9D5CC]'}`}>
                  {pred && <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                </button>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-gray-800 break-words">{ce.nombre}</span>
                  <span className="block text-[11px] text-gray-600">{pred ? 'Predeterminado' : activo ? 'Activo' : 'Desactivado: no se ofrece'}</span>
                </span>
                <span className="text-sm font-bold tabular-nums">{fmt(ce.costo)}</span>
                <span className="flex items-center shrink-0">
                  <button type="button" className="w-9 h-9 rounded-lg text-gray-700 hover:bg-[#F1EFEA] grid place-items-center"
                    aria-label={`Editar ${ce.nombre}`} title="Editar nombre y costo"
                    onClick={() => setEditando({ id: ce.id, nombre: ce.nombre, costo: String(ce.costo) })}>
                    <Icon name="editar" className="w-4 h-4" />
                  </button>
                  {!pred && (
                    <button type="button" disabled={busy}
                      className="h-9 px-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-[#F1EFEA]"
                      onClick={() => hacer(() => setCostoEnvioActivo(ce.id, !activo), activo ? `${ce.nombre} ya no se ofrece` : `${ce.nombre} se vuelve a ofrecer`)}>
                      {activo ? 'Desactivar' : 'Activar'}
                    </button>
                  )}
                  {(!pred || costos.length === 1) && (
                    <button type="button" disabled={busy} className="w-9 h-9 rounded-lg text-red-700 hover:bg-red-50 grid place-items-center"
                      aria-label={`Borrar ${ce.nombre}`} title="Borrar" onClick={() => borrar(ce)}>
                      <Icon name="borrar" className="w-4 h-4" />
                    </button>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-2 pt-1">
        <div className="flex-1 min-w-[140px]">
          <label htmlFor="ce-nuevo-nombre" className="block text-xs text-gray-600 mb-1">Nombre</label>
          <input id="ce-nuevo-nombre" className="input" maxLength={40} placeholder="Ej. Zona norte" value={nombre}
            onKeyDown={enter(agregar)} onChange={(e) => { setNombre(e.target.value); setError('') }} />
        </div>
        <div className="w-28">
          <label htmlFor="ce-nuevo-costo" className="block text-xs text-gray-600 mb-1">Costo</label>
          <input id="ce-nuevo-costo" className="input" inputMode="decimal" placeholder="$0.00" value={costo}
            onKeyDown={enter(agregar)} onChange={(e) => { setCosto(e.target.value); setError('') }} />
        </div>
        <button type="button" className="btn-primary" disabled={busy} onClick={agregar}>Agregar</button>
      </div>
      {error && <p className="text-red-600 text-xs" role="alert">{error}</p>}
    </section>
  )
}
