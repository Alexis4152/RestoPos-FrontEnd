import { useEffect, useState } from 'react'
import { getModificadorGrupos } from '../../api/modificadores'
import { updateOrderItem, cancelOrderItem, addOrderItem } from '../../api/ordenes'
import { useNotify } from '../../context/NotifyContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { gruposActivos } from './OpcionesSheet'
import { GruposModificadoresAbiertos, cambiarSel, selDesdeModificadores } from '../../components/GruposModificadores'
import { conAjustes, useExtrasEditables, usePuedeEditarOpciones, useAlCambiarOpcion, selSinOpcion } from '../../utils/extrasEditables'
import { BotonLocal, useConsumoLocal } from '../../utils/consumoLocal'
import { PrecioPlatillo, guardarPrecioPlatillo, usePuedeCambiarPrecio } from '../../utils/precioPlatillo'

import ModalCloseButton from '../../components/ModalCloseButton'
const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)
const ENTREGADO = ['ENTREGADO_MESERO', 'ENTREGADO']
const AVISO_COCINA = { PREPARANDO: 'Cocina ya lo está preparando', LISTO: 'Cocina ya lo terminó' }

/**
 * Modo rápido · editar algo ya enviado a cocina: persona, cantidad, opciones, nota, o quitarlo.
 * El sistema no frena por el estado de cocina (si ya lo están preparando, es cosa de que el
 * mesero les avise; aquí solo se le recuerda). Lo único que se respeta:
 *  - lo ya cobrado (la cantidad no baja de lo facturado ni se cambian sus opciones);
 *  - lo ya entregado no se re-prepara en la misma línea: se puede bajar o quitar, y "+1" lo
 *    manda como pieza nueva para que a cocina sí le aparezca.
 */
export default function EditarLineaSheet({ ordenId, item, comensales, onCerrar, onGuardado }) {
  const { notify, confirmDialog } = useNotify()
  const entregado = ENTREGADO.includes(item.estado)
  const facturada = Number(item.cantidadFacturada || 0)
  const [grupos, setGrupos] = useState([])
  const [sel, setSel] = useState({})
  const [modsTocados, setModsTocados] = useState(false)
  const [cantidad, setCantidad] = useState(Number(item.cantidad))
  const [persona, setPersona] = useState(item.comensal?.id ?? null)
  const [nota, setNota] = useState(item.observaciones ?? '')
  useExtrasEditables()
  const consumo = useConsumoLocal(null)
  const teniaLocal = Number(item.consumoLocal ?? 0) > 0
  const [local, setLocal] = useState(teniaLocal)
  const puedeLocal = consumo.aplica(item.producto) || teniaLocal
  const montoLocal = teniaLocal ? Number(item.consumoLocal) : consumo.monto
  const [busy, setBusy] = useState(false)
  // Supervisor: precio nuevo del platillo en esta línea (también se guarda en el catálogo).
  const puedePrecio = usePuedeCambiarPrecio() && !!item.producto?.id
  const [precio, setPrecio] = useState(null)
  useEscapeKey(onCerrar)

  useEffect(() => {
    if (!item.producto?.id) return
    getModificadorGrupos(item.producto.id).then((r) => {
      const gs = gruposActivos({ modificadorGrupos: r.data.data ?? [] })
      // La línea guarda nombres (grupo + opción), no ids: se preseleccionan por nombre.
      setGrupos(gs)
      setSel(selDesdeModificadores(gs, item.modificadores))
    }).catch(() => {})
  }, [item])

  const puedeOpciones = !entregado && facturada === 0
  // Supervisor: ✎ cambia la opción en el platillo y en esta línea; 🗑 la quita solo de la línea.
  const puedeGestionOpciones = usePuedeEditarOpciones()
  useAlCambiarOpcion((c) => {
    if (!Object.values(sel).flat().includes(c.id)) return
    setModsTocados(true)
    if (c.tipo === 'quitada') setSel((s) => selSinOpcion(s, c.id))
  })
  function tocar(g, opId, accion) {
    if (!puedeOpciones) return
    setModsTocados(true)
    setSel((s) => cambiarSel(s, g, opId, accion, { fijarObligatoria: true }))
  }
  const faltan = modsTocados ? grupos.filter((g) => g.obligatorio && (sel[g.id] ?? []).length === 0) : []
  const minimo = Math.max(1, facturada)
  const maximo = entregado ? Number(item.cantidad) : 99

  async function guardar() {
    setBusy(true)
    try {
      await updateOrderItem(ordenId, item.id, {
        comensalId: persona,
        cantidad,
        observaciones: entregado ? item.observaciones : (nota.trim() || null),
        modificadorOpcionIds: modsTocados ? Object.values(sel).flat() : undefined,
        consumoLocal: local !== teniaLocal ? local : undefined,
        precioUnitario: precio ?? undefined,
        motivo: 'Cambio desde modo rápido',
      })
      notify('Cambio guardado', 'success')
      onGuardado()
    } catch (err) { notify(err.response?.data?.message ?? 'No se pudo guardar', 'error') }
    finally { setBusy(false) }
  }

  async function quitar() {
    if (!(await confirmDialog(`¿Quitar ${item.productoNombre} del pedido?`, { confirmText: 'Quitar' }))) return
    setBusy(true)
    try {
      await cancelOrderItem(ordenId, item.id, 'Quitado desde modo rápido')
      notify(`${item.productoNombre} quitado`, 'success')
      onGuardado()
    } catch (err) { notify(err.response?.data?.message ?? 'No se pudo quitar', 'error') }
    finally { setBusy(false) }
  }

  async function otraPieza() {
    setBusy(true)
    try {
      const ids = grupos.flatMap((g) => sel[g.id] ?? [])
      await addOrderItem(ordenId, {
        productoId: item.producto.id, comensalId: item.comensal?.id ?? null, cantidad: 1,
        observaciones: item.observaciones || undefined, modificadorOpcionIds: ids.length ? ids : undefined,
        consumoLocal: local,
      })
      notify('Otra pieza enviada a cocina', 'success')
      onGuardado()
    } catch (err) { notify(err.response?.data?.message ?? 'No se pudo agregar', 'error') }
    finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center">
      <div role="dialog" aria-modal="true" aria-labelledby="editar-titulo"
        className="relative bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto px-4 pt-3 pb-5 space-y-4">
        <ModalCloseButton onClick={onCerrar} />
        <span aria-hidden="true" className="block mx-auto w-11 h-1.5 rounded-full bg-[#D9D5CC] sm:hidden" />
        <div className="flex items-baseline justify-between gap-3 pr-10">
          <h2 id="editar-titulo" className="text-xl font-extrabold">{item.productoNombre}</h2>
          <span className="text-base font-extrabold">{fmt(item.subtotal)}</span>
        </div>
        {AVISO_COCINA[item.estado] && (
          <p className="-mt-2 rounded-xl bg-[#FBF0DC] px-3 py-2 text-sm text-[#6B4100]"><b>{AVISO_COCINA[item.estado]}.</b> Si cambias algo, avísales.</p>
        )}
        {entregado && (
          <p className="-mt-2 rounded-xl bg-[#F1EFEA] px-3 py-2 text-sm text-gray-700">Ya se entregó: puedes bajar la cantidad, quitarlo o cambiarlo de persona. Para otra igual usa “+1 otra pieza”.</p>
        )}

        <div className="space-y-1.5">
          <p className="text-sm font-extrabold">¿Para quién?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={persona === null} onClick={() => setPersona(null)} className={`chip ${persona === null ? 'chip-on' : ''}`}>Para la mesa</button>
            {comensales.map((c) => (
              <button key={c.id} type="button" aria-pressed={persona === c.id} onClick={() => setPersona(c.id)}
                className={`chip min-w-[44px] justify-center ${persona === c.id ? 'chip-on' : ''}`}>{c.nombre || c.numero}</button>
            ))}
          </div>
        </div>

        <GruposModificadoresAbiertos grupos={conAjustes(grupos)} sel={sel} onToggle={tocar} disabled={!puedeOpciones} editable
          gestion={puedeGestionOpciones ? 'linea' : null} />
        {puedeLocal && <BotonLocal on={local} monto={montoLocal} grande disabled={facturada > 0} onClick={() => setLocal((v) => !v)} />}
        {puedePrecio && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-extrabold">Precio del platillo</span>
            <PrecioPlatillo precio={precio ?? Number(item.precioUnitario)} nombre={item.productoNombre} className="text-sm font-bold"
              disabled={facturada > 0} titulo={facturada > 0 ? 'Ya se incluyó en una cuenta: no se puede cambiar el precio' : undefined}
              onGuardar={async (n) => { await guardarPrecioPlatillo(item.producto.id, n); setPrecio(n) }} />
            {precio != null && <span className="text-xs text-gray-600">Se aplica al guardar los cambios</span>}
          </div>
        )}

        {!entregado && (
          <div>
            <label htmlFor="editar-nota" className="text-sm font-extrabold">Nota para cocina</label>
            <input id="editar-nota" className="input mt-1" maxLength={200} placeholder="Ej. sin cebolla" value={nota} onChange={(e) => setNota(e.target.value)} />
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <div className="flex items-center rounded-2xl border border-[#D9D5CC]">
            <button type="button" aria-label="Quitar uno" disabled={cantidad <= minimo} onClick={() => setCantidad((c) => Math.max(minimo, c - 1))}
              className="w-12 h-[52px] text-2xl font-extrabold disabled:opacity-40">−</button>
            <span className="min-w-[28px] text-center text-lg font-extrabold" aria-live="polite">{cantidad}</span>
            <button type="button" aria-label="Agregar uno" disabled={cantidad >= maximo} onClick={() => setCantidad((c) => Math.min(maximo, c + 1))}
              className="w-12 h-[52px] text-2xl font-extrabold disabled:opacity-40">+</button>
          </div>
          <button type="button" disabled={busy || faltan.length > 0} onClick={guardar}
            className="flex-1 min-h-[54px] rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-base font-extrabold disabled:opacity-50">
            {faltan.length > 0 ? `Elige ${faltan.map((g) => g.nombre.toLowerCase()).join(' y ')}` : 'Guardar cambios'}
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-1">
          {entregado && item.producto?.id && (
            <button type="button" disabled={busy} onClick={otraPieza} className="min-h-[40px] text-sm font-bold text-purple-700 hover:underline disabled:opacity-50">+1 otra pieza (a cocina)</button>
          )}
          <button type="button" disabled={busy || facturada > 0} onClick={quitar}
            className="min-h-[40px] text-sm font-bold text-red-700 hover:underline disabled:opacity-50"
            title={facturada > 0 ? 'Ya se incluyó en una cuenta' : undefined}>
            Quitar del pedido
          </button>
        </div>
      </div>
    </div>
  )
}
