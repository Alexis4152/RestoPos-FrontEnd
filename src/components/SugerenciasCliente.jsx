import { useEffect, useState } from 'react'
import { getClientesSugeridos } from '../api/ordenes'

/**
 * Clientes que coinciden con lo que se escribe en el nombre o el teléfono: uno por persona, con
 * sus datos más recientes (sin historial). Se pinta debajo del campo (el padre debe ser `relative`).
 * Elegir uno llama a `onElegir(cliente)` con nombre, teléfono y su última dirección.
 *
 * @param q        texto escrito
 * @param activo   true mientras ese campo es el que se está escribiendo
 */
export default function SugerenciasCliente({ q, activo, onElegir, onCerrar }) {
  const [lista, setLista] = useState([])
  const texto = (q ?? '').trim()

  useEffect(() => {
    if (!activo || texto.length < 3) { setLista([]); return undefined }
    let vigente = true
    const t = setTimeout(() => {
      getClientesSugeridos(texto)
        .then((r) => { if (vigente) setLista(r.data.data ?? []) })
        .catch(() => { if (vigente) setLista([]) })
    }, 250)
    return () => { vigente = false; clearTimeout(t) }
  }, [texto, activo])

  if (!activo || lista.length === 0) return null
  return (
    <ul className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
      {lista.map((c, i) => (
        <li key={c.id ? `d${c.id}` : `c${c.clienteId}-${i}`}>
          {/* onMouseDown: se elige antes de que el campo pierda el foco y se cierre la lista. */}
          <button type="button" className="w-full px-3 py-2 text-left hover:bg-[#F7F6F2] focus:bg-[#F7F6F2] focus:outline-none"
            onMouseDown={(e) => { e.preventDefault(); onElegir(c) }}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onCerrar?.() } }}>
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <span className="truncate">{c.nombre}</span>
              {c.clienteId && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">Registrado</span>}
              {/* En la línea del nombre para que no lo corte una dirección larga. */}
              {c.pedidos > 0 && (
                <span className="ml-auto shrink-0 text-[11px] font-normal text-gray-600">
                  {c.pedidos} {c.pedidos === 1 ? 'pedido' : 'pedidos'}
                </span>
              )}
            </span>
            <span className="block truncate text-xs text-gray-600">
              {[c.telefono, c.direccion].filter(Boolean).join(' · ') || 'Sin teléfono ni dirección'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
