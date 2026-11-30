import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { setProductPrecio } from '../api/products'
import { useAuth } from '../context/AuthContext'
import { useNotify } from '../context/NotifyContext'

const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)

/**
 * Precio del platillo editable al tomar la orden (admin, supervisor y super admin). Se guarda en el catálogo al
 * momento, sin confirmación (igual que el precio de un extra). Aquí se recuerda en esta sesión
 * para que se vea de inmediato aunque el platillo venga de una lista cargada antes, y se avisa
 * para que lo que está "por enviar" de ese platillo tome el precio nuevo.
 */
const precios = new Map() // productoId -> precio
let version = 0
const oyentes = new Set()
const cambios = new Set() // (productoId, precio) => void
const avisar = () => { version += 1; oyentes.forEach((fn) => fn()) }
const suscribir = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn) }

/** Vuelve a pintar el componente cuando cambia el precio de un platillo. */
export function usePreciosPlatillo() {
  return useSyncExternalStore(suscribir, () => version)
}

/** Precio actual de un platillo (el cambiado en esta sesión, o el del catálogo). */
export function precioDe(p) {
  if (!p) return 0
  return precios.has(p.id) ? precios.get(p.id) : Number(p.price ?? 0)
}

/** ¿Este usuario puede cambiar precios al tomar la orden? Admin, supervisor y super admin. */
export function usePuedeCambiarPrecio() {
  const { user } = useAuth()
  return user?.role === 'ADMIN' || user?.role === 'SUPERVISOR' || user?.role === 'SUPER_ADMIN'
}

/** Llama a `fn(productoId, precio)` cada vez que se cambia el precio de un platillo. */
export function useAlCambiarPrecio(fn) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    const h = (id, precio) => ref.current(id, precio)
    cambios.add(h)
    return () => cambios.delete(h)
  }, [])
}

/** Guarda el precio nuevo del platillo en el catálogo (sin confirmación) y avisa. */
export async function guardarPrecioPlatillo(productoId, precio) {
  const r = await setProductPrecio(productoId, precio)
  const n = Number(r.data.data?.price ?? precio)
  precios.set(productoId, n)
  avisar()
  cambios.forEach((fn) => fn(productoId, n))
  return n
}

/**
 * Líneas "por enviar" con el precio nuevo del platillo: a cada línea de ese platillo se le
 * cambia la parte del platillo (`precioBase`); sus extras y el consumo local se quedan igual.
 */
export function conPrecioNuevo(lineas, productoId, precio) {
  return lineas.map((l) => (l.productoId === productoId && l.precioBase != null
    ? { ...l, precio: Math.round((l.precio - l.precioBase + precio) * 100) / 100, precioBase: precio }
    : l))
}

/** Valida lo escrito: un número mayor a $0 y hasta $99,999.99. Devuelve el número o un mensaje. */
export function validarPrecio(texto) {
  const limpio = String(texto ?? '').replace(/[$,\s]/g, '')
  if (limpio === '') return { error: 'Escribe el precio del platillo' }
  if (!/^\d+(\.\d{0,2})?$/.test(limpio) && !/^\.\d{1,2}$/.test(limpio)) return { error: 'Escribe solo el número, con hasta 2 decimales' }
  const n = Number(limpio)
  if (!(n > 0)) return { error: 'El precio debe ser mayor a $0' }
  if (n > 99999.99) return { error: 'El precio es demasiado alto (máximo $99,999.99)' }
  return { n: Math.round(n * 100) / 100 }
}

/**
 * Precio del platillo: texto normal para todos; para el supervisor, un botón "$120 ✎" que se
 * vuelve un campo para escribir el precio nuevo (Enter o salir del campo guarda, Esc cancela).
 * Validación propia (no la del navegador). `onGuardar(n)` hace el guardado y puede fallar.
 */
export function PrecioPlatillo({ precio, nombre, onGuardar, className = '', disabled = false, titulo }) {
  const puede = usePuedeCambiarPrecio()
  const { notify } = useNotify()
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cancelado = useRef(false)

  if (!puede || !onGuardar) return <span className={className}>{fmt(precio)}</span>

  async function guardar() {
    if (cancelado.current) { cancelado.current = false; setEditando(false); setError(''); return }
    const v = validarPrecio(valor)
    if (v.error) { setError(v.error); return }
    if (Math.round(v.n * 100) === Math.round(Number(precio) * 100)) { setEditando(false); setError(''); return }
    setGuardando(true)
    try {
      await onGuardar(v.n)
      setEditando(false)
      setError('')
      notify(`${nombre}: precio cambiado a ${fmt(v.n)}`, 'success')
    } catch (err) {
      setError(err.response?.data?.message ?? 'No se pudo guardar el precio')
    } finally { setGuardando(false) }
  }

  if (editando) {
    return (
      <span className="inline-flex flex-col items-start gap-0.5" onClick={(e) => e.stopPropagation()}>
        <span className="inline-flex items-center gap-1">
          <span className="text-sm font-bold text-gray-600">$</span>
          {/* type="text": la validación es propia, no la del navegador. */}
          <input type="text" inputMode="decimal" autoFocus disabled={guardando} aria-label={`Precio de ${nombre}`}
            aria-invalid={!!error} className={`input !w-28 py-1 text-sm ${error ? '!border-red-500' : ''}`}
            value={valor} onChange={(e) => { setValor(e.target.value); setError('') }} onBlur={guardar}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
              if (e.key === 'Escape') { e.stopPropagation(); cancelado.current = true; e.currentTarget.blur() }
            }} />
        </span>
        {error && <span role="alert" className="text-xs font-semibold text-red-600">{error}</span>}
      </span>
    )
  }
  return (
    <button type="button" disabled={disabled} aria-label={`Cambiar precio de ${nombre}`}
      title={titulo ?? 'Cambiar el precio (se guarda para este platillo)'}
      onClick={(e) => { e.stopPropagation(); setValor(String(Number(precio))); setError(''); setEditando(true) }}
      className={`inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg border border-dashed border-[#D9D5CC] hover:bg-white whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${className}`}>
      {fmt(precio)} <span aria-hidden="true">✎</span>
    </button>
  )
}
