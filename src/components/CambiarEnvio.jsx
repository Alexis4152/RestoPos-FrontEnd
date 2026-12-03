import { useEffect, useState } from 'react'
import { setEnvioOrden } from '../api/ordenes'
import { getCostosEnvio } from '../api/costosEnvio'
import { useNotify } from '../context/NotifyContext'
import Icon from './Icon'
import ModalCloseButton from './ModalCloseButton'

const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n ?? 0))

/** ¿Es la línea de envío y va gratis ($0)? */
export const esEnvioGratis = (item) => !!item?.cargoExtra && Number(item.subtotal) === 0

/**
 * ¿Se puede cambiar el envío de esta línea? Pedido a domicilio del punto de venta, abierto, con
 * el envío todavía fuera de cualquier cuenta (misma regla que OrdenService#cambiarEnvio).
 */
export function puedeCambiarEnvio(order, item) {
  return !!item?.cargoExtra && item.estado !== 'CANCELADO' && Number(item.cantidadFacturada ?? 0) === 0
    && ['DOMICILIO', 'PARA_LLEVAR'].includes(order?.tipoEntrega) && order?.origen !== 'WEB'
    && !['PAGADA', 'CANCELADA'].includes(order?.estado)
}

/**
 * Botón "Cambiar envío" de la línea de envío (a domicilio, o para llevar con envío): elige otro de los costos de envío de la tienda o
 * lo deja gratis. En la cuenta y en el ticket sale "Envío a domicilio (Zona norte)" o
 * "Envío a domicilio GRATIS". Queda en la auditoría.
 */
export default function CambiarEnvio({ order, item, onCambio }) {
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState(false)
  const [costos, setCostos] = useState(null)
  const gratisAhora = esEnvioGratis(item)
  const [sel, setSel] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setSel(gratisAhora ? 'gratis' : order.costoEnvioId ?? null)
    getCostosEnvio().then((r) => setCostos((r.data.data ?? []).filter((c) => c.activo !== false))).catch(() => setCostos([]))
  }, [abierto, gratisAhora, order.costoEnvioId])

  async function guardar() {
    if (sel == null) return
    setBusy(true)
    try {
      await setEnvioOrden(order.id, sel === 'gratis' ? { gratis: true } : { costoEnvioId: sel })
      notify(sel === 'gratis' ? 'Envío gratis' : 'Envío actualizado', 'success')
      setAbierto(false)
      onCambio?.()
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo cambiar el envío', 'error')
    } finally { setBusy(false) }
  }

  const opciones = [
    ...(costos ?? []).map((c) => ({ key: c.id, nombre: c.nombre, costo: c.costo, pred: !!c.predeterminado })),
    { key: 'gratis', nombre: 'Envío gratis', costo: 0 },
  ]

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} title="Cambiar el costo de envío o dejarlo gratis"
        className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-[13px] font-bold border border-[#D9D5CC] text-gray-700 hover:bg-[#F1EFEA]">
        <Icon name="entregas" className="w-4 h-4" />
        Cambiar envío
      </button>
      {abierto && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="cambiar-envio-h">
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <ModalCloseButton onClick={() => setAbierto(false)} />
            <h3 id="cambiar-envio-h" className="text-lg font-extrabold pr-10">Cambiar el costo de envío</h3>
            <p className="text-xs text-gray-600 mt-1">Ahora: {item.productoNombre} · {fmt(item.subtotal)}</p>
            {costos === null ? <p className="text-sm text-gray-500 mt-4">Cargando...</p> : (
              <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Costo de envío">
                {opciones.map((o) => (
                  <button key={o.key} type="button" aria-pressed={sel === o.key} onClick={() => setSel(o.key)}
                    className={`min-h-[52px] min-w-[110px] rounded-xl border-2 px-3 py-2 text-left ${sel === o.key ? 'border-purple-600 bg-purple-50' : 'border-[#E4E1DA] hover:bg-gray-50'}`}>
                    <span className="block text-sm font-bold">{o.nombre}</span>
                    <span className={`block text-xs tabular-nums ${o.key === 'gratis' ? 'text-green-700' : 'text-gray-600'}`}>
                      {fmt(o.costo)}{o.pred ? ' · predet.' : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-2 justify-end mt-5">
              <button type="button" className="btn-secondary" onClick={() => setAbierto(false)}>Cancelar</button>
              <button type="button" className="btn-primary" disabled={busy || sel == null} onClick={guardar}>{busy ? '...' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
