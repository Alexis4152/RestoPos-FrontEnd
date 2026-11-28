import { useState } from 'react'
import { deleteTiendaDefinitivo } from '../api/tiendas'
import { useNotify } from '../context/NotifyContext'
import { useEscapeKey } from '../hooks/useEscapeKey'
import ModalCloseButton from './ModalCloseButton'

/**
 * Eliminación DEFINITIVA de una tienda (solo super admin, tienda ya desactivada): borra sus usuarios,
 * ventas, cortes, platillos, mesas y todo lo demás. Para confirmar hay que escribir su nombre exacto.
 */
export default function EliminarTiendaModal({ tienda, onClose, onEliminada }) {
  const { notify } = useNotify()
  const [texto, setTexto] = useState('')
  const [borrando, setBorrando] = useState(false)
  useEscapeKey(() => { if (!borrando) onClose() }, true)
  const coincide = texto.trim() === tienda.name.trim()

  async function eliminar() {
    if (!coincide) return
    setBorrando(true)
    try {
      await deleteTiendaDefinitivo(tienda.id, texto.trim())
      notify(`"${tienda.name}" se eliminó definitivamente`, 'success')
      onEliminada()
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo eliminar la tienda', 'error')
      setBorrando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="eliminar-tienda-titulo" className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <ModalCloseButton onClick={() => !borrando && onClose()} />
        <div className="pr-10">
          <h3 id="eliminar-tienda-titulo" className="text-lg font-extrabold text-red-700">Eliminar tienda definitivamente</h3>
          <p className="text-sm text-gray-700 mt-2">
            Se borran <b>para siempre</b> todos los datos de <b>{tienda.name}</b>: usuarios, ventas, cuentas, pagos, cortes de caja,
            platillos, mesas, reservaciones, clientes y su configuración. <b>No se puede deshacer.</b>
          </p>
          <p className="text-xs text-gray-600 mt-2">Si solo quieres que no entren, déjala desactivada.</p>
        </div>
        <div>
          <label htmlFor="confirmar-tienda" className="block text-sm font-semibold text-gray-800 mb-1">
            Escribe <span className="font-mono bg-[#F1EFEA] px-1.5 py-0.5 rounded">{tienda.name}</span> para confirmar
          </label>
          <input id="confirmar-tienda" className="input" autoFocus autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" className="btn-secondary" disabled={borrando} onClick={onClose}>Cancelar</button>
          <button type="button" disabled={!coincide || borrando} onClick={eliminar}
            className="min-h-[40px] px-4 rounded-xl bg-red-700 text-white font-bold hover:bg-red-800 disabled:opacity-40">
            {borrando ? 'Eliminando…' : 'Eliminar definitivamente'}
          </button>
        </div>
      </div>
    </div>
  )
}
