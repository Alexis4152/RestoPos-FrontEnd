import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getComandasPendientes, tomarComanda, liberarComanda } from '../api/comandas'
import { isPrintStation, getKitchenPrinterName, getAnchoPapel, getAnchoPapelCocina, sendRaw } from '../utils/printer'
import { useLiveRefresh } from '../utils/liveEvents'

// Las comandas llegan al momento por el aviso en tiempo real ("comanda", ver liveEvents.js); esta
// revisión es solo un respaldo por si el aviso se pierde (conexión caída sin que se note).
const RESPALDO_MS = 30000

// Estado compartido de la estación ({ activa, error, impresas }): PrintStation lo actualiza y
// EstadoEstacion lo muestra donde se cobra — así no hace falta una pastilla flotante encima
// del menú (tapaba el perfil y "Cerrar sesión").
let estado = { activa: false, error: '', impresas: 0 }
const oyentes = new Set()
function publicar(patch) {
  estado = { ...estado, ...patch }
  oyentes.forEach((fn) => fn())
}
const suscribir = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn) }
const leer = () => estado

/**
 * Estación de impresión de comandas. Corre en segundo plano (montada en Layout, sin nada
 * visible) SOLO en la computadora marcada como estación (Configuración → Impresoras),
 * normalmente la de caja con QZ Tray: en cuanto el servidor avisa que hay una comanda nueva
 * (en tiempo real; además revisa cada 30 s por si un aviso se pierde), toma cada una (el backend garantiza que dos estaciones nunca impriman la misma) y la
 * imprime — en la impresora de cocina si la tienda tiene "Enviar a cocina", o en la de tickets
 * si no. Si falla, la devuelve a la cola para reintentar. Su estado se ve en EstadoEstacion.
 */
export default function PrintStation() {
  const { user } = useAuth()
  const [activa, setActiva] = useState(isPrintStation())
  const ocupado = useRef(false)
  // Si llega un aviso mientras se está imprimiendo, se vuelve a revisar al terminar.
  const otraVez = useRef(false)
  const revisarRef = useRef(() => {})

  useEffect(() => {
    const onCambio = () => setActiva(isPrintStation())
    window.addEventListener('pos-print-station', onCambio)
    return () => window.removeEventListener('pos-print-station', onCambio)
  }, [])

  const tiendaId = user?.tienda?.id
  useEffect(() => {
    const corriendo = activa && !!tiendaId
    publicar({ activa: corriendo, ...(corriendo ? {} : { error: '' }) })
    if (!corriendo) return undefined
    let vivo = true

    async function revisar() {
      if (!vivo) return
      if (ocupado.current) { otraVez.current = true; return }
      ocupado.current = true
      otraVez.current = false
      try {
        const r = await getComandasPendientes()
        for (const c of r.data.data ?? []) {
          if (!vivo) break
          // La comanda se arma al ancho del papel de la impresora donde va a salir.
          const t = await tomarComanda(c.id, c.destino === 'COCINA' ? getAnchoPapelCocina() : getAnchoPapel())
          const job = t.data.data
          if (!job?.hex) continue // otra estación ya la tomó
          const impresora = job.destino === 'COCINA' ? (getKitchenPrinterName() || undefined) : undefined
          try {
            await sendRaw(job.hex, impresora)
            publicar({ impresas: estado.impresas + 1, error: '' })
          } catch (err) {
            await liberarComanda(c.id).catch(() => {})
            publicar({ error: err.message || 'No se pudo imprimir la comanda' })
            break
          }
        }
      } catch (err) {
        if (err.response?.status !== 401) publicar({ error: err.response?.data?.message ?? err.message ?? 'Sin conexión con el servidor' })
      } finally {
        ocupado.current = false
        if (otraVez.current && vivo) revisar()
      }
    }

    revisarRef.current = revisar
    revisar()
    const t = setInterval(revisar, RESPALDO_MS)
    return () => { vivo = false; revisarRef.current = () => {}; clearInterval(t) }
  }, [activa, tiendaId])

  // Comanda nueva en la tienda (o reconexión del aviso en vivo): a imprimir al momento.
  useLiveRefresh(() => revisarRef.current(), { filtro: (e) => e.name === 'comanda', activo: activa && !!tiendaId })

  return null
}

/**
 * Estado de la estación de impresión, para la zona donde se genera la cuenta o se cobra. Solo
 * aparece en la computadora que ES la estación, y solo para cajero, admin y supervisor (quien
 * pasa `visible`). En rojo si la impresora falló, con enlace a Configuración → Impresoras.
 */
export function EstadoEstacion({ visible = true, className = '' }) {
  const { activa, error, impresas } = useSyncExternalStore(suscribir, leer)
  const { isSuperAdmin } = useAuth()
  if (!visible || !activa) return null
  // Configuración → Impresoras es solo del super admin: para los demás, el aviso no es enlace.
  const Contenedor = isSuperAdmin ? Link : 'div'
  return (
    <Contenedor {...(isSuperAdmin ? { to: '/impresoras' } : {})} title={error || 'Esta computadora imprime las comandas de los meseros'}
      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold border ${
        error ? 'bg-red-50 border-red-200 text-red-800' : 'bg-[#F7F6F2] border-[#E4E1DA] text-gray-600'} ${className}`}>
      <span aria-hidden="true">🖨️</span>
      <span className="min-w-0 break-words">
        {error ? <><b>Comandas:</b> {error}</> : <>Estación de impresión activa{impresas ? ` · ${impresas} impresa${impresas === 1 ? '' : 's'}` : ''}</>}
      </span>
    </Contenedor>
  )
}
