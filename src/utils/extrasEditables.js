import { useEffect, useRef, useSyncExternalStore } from 'react'
import {
  cambiarPrecioExtra as apiPrecio, agregarExtra as apiAgregar,
  editarOpcionVenta as apiEditarOpcion, quitarOpcionVenta as apiQuitarOpcion,
} from '../api/modificadores'
import { useAuth } from '../context/AuthContext'

/**
 * Grupos de Extras (ModificadorGrupo.esExtras): al tomar la orden se puede cambiar el precio de
 * un extra o agregar uno nuevo. Ambos se guardan en el servidor al momento; aquí se recuerdan en
 * esta sesión para que se vean de inmediato aunque el platillo venga de una lista cargada antes.
 */
const precios = new Map() // opcionId -> precioExtra
const nuevas = new Map() // grupoId -> [opción]
const nombres = new Map() // opcionId -> nombre (lo cambió el supervisor)
const quitadas = new Set() // opcionId que el supervisor quitó del platillo
const cambiosOpcion = new Set() // (cambio) => void
let version = 0
const oyentes = new Set()
const avisar = () => { version += 1; oyentes.forEach((fn) => fn()) }
const suscribir = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn) }

/** Vuelve a pintar el componente cuando cambia un precio o se agrega un extra. */
export function useExtrasEditables() {
  return useSyncExternalStore(suscribir, () => version)
}

/** Los grupos con los precios cambiados y los extras agregados en esta sesión. */
export function conAjustes(grupos) {
  return (grupos ?? []).map((g) => {
    const extra = (nuevas.get(g.id) ?? []).filter((n) => !(g.opciones ?? []).some((o) => o.id === n.id))
    return {
      ...g,
      opciones: [...(g.opciones ?? []), ...extra]
        .filter((o) => !quitadas.has(o.id))
        .map((o) => ({
          ...o,
          ...(precios.has(o.id) ? { precioExtra: precios.get(o.id) } : {}),
          ...(nombres.has(o.id) ? { nombre: nombres.get(o.id) } : {}),
        })),
    }
  })
}

/** Guarda el precio nuevo de un extra (sin confirmación). */
export async function guardarPrecioExtra(opcionId, precio) {
  const r = await apiPrecio(opcionId, precio)
  precios.set(opcionId, Number(r.data.data?.precioExtra ?? precio))
  avisar()
}

/** Agrega un extra al grupo y lo devuelve (para dejarlo elegido). */
export async function guardarNuevoExtra(grupoId, nombre, precio) {
  const r = await apiAgregar(grupoId, { nombre, precioExtra: precio })
  const op = r.data.data
  nuevas.set(grupoId, [...(nuevas.get(grupoId) ?? []).filter((o) => o.id !== op.id), op])
  precios.set(op.id, Number(op.precioExtra))
  avisar()
  return op
}

// ── Supervisor: editar o quitar cualquier opción del platillo al tomar la orden ──────────

/** ¿Este usuario puede editar o quitar opciones del platillo al tomar la orden? Admin, supervisor y super admin. */
export function usePuedeEditarOpciones() {
  const { user } = useAuth()
  return user?.role === 'ADMIN' || user?.role === 'SUPERVISOR' || user?.role === 'SUPER_ADMIN'
}

/**
 * Llama a `fn(cambio)` cada vez que el supervisor edita o quita una opción:
 * `{ tipo: 'editada' | 'quitada', id, antes: { nombre, precio }, nombre, precio }`.
 */
export function useAlCambiarOpcion(fn) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    const h = (c) => ref.current(c)
    cambiosOpcion.add(h)
    return () => cambiosOpcion.delete(h)
  }, [])
}

/** Guarda en el platillo el nombre y precio nuevos de una opción (sin confirmación) y avisa. */
export async function guardarOpcion(o, nombre, precio) {
  const r = await apiEditarOpcion(o.id, { nombre, precioExtra: precio })
  const op = r.data.data ?? {}
  const cambio = {
    tipo: 'editada', id: o.id,
    antes: { nombre: o.nombre, precio: Number(o.precioExtra || 0) },
    nombre: op.nombre ?? nombre, precio: Number(op.precioExtra ?? precio),
  }
  nombres.set(o.id, cambio.nombre)
  precios.set(o.id, cambio.precio)
  avisar()
  cambiosOpcion.forEach((fn) => fn(cambio))
}

/** Quita la opción del platillo (ya no se ofrece) y avisa. */
export async function quitarOpcion(o) {
  await apiQuitarOpcion(o.id)
  quitadas.add(o.id)
  avisar()
  cambiosOpcion.forEach((fn) => fn({ tipo: 'quitada', id: o.id, antes: { nombre: o.nombre, precio: Number(o.precioExtra || 0) } }))
}

/** La selección `{grupoId: [opcionId]}` sin la opción `id` (todas sus piezas). */
export function selSinOpcion(sel, id) {
  const out = {}
  Object.entries(sel ?? {}).forEach(([g, ids]) => { out[g] = ids.filter((x) => x !== id) })
  return out
}

/** "Jamón · Cebolla ×3" con una opción renombrada (`nuevo`) o quitada (`nuevo` = null). */
function resumenCon(resumen, viejo, nuevo) {
  if (!resumen) return resumen
  return resumen.split(' · ').flatMap((t) => {
    const m = t.match(/^(.*?)( ×\d+)?$/)
    if (m[1] !== viejo) return [t]
    return nuevo == null ? [] : [nuevo + (m[2] ?? '')]
  }).join(' · ')
}

/**
 * Líneas "por enviar" (o la última selección) con el cambio de una opción aplicado: el precio de
 * la línea se ajusta por cada pieza de esa opción, el resumen toma el nombre nuevo y, si se quitó,
 * sale de la línea. `claves` dice cómo se llaman los campos de la línea.
 */
export function conOpcionCambiada(lineas, cambio, { ids = 'opcionIds', precio = 'precio', resumen = 'resumen' } = {}) {
  const ajustar = (l) => {
    const n = (l?.[ids] ?? []).filter((x) => x === cambio.id).length
    if (!n) return l
    const delta = cambio.tipo === 'quitada' ? -cambio.antes.precio : cambio.precio - cambio.antes.precio
    return {
      ...l,
      [precio]: Math.round((Number(l[precio]) + delta * n) * 100) / 100,
      [resumen]: resumenCon(l[resumen], cambio.antes.nombre, cambio.tipo === 'quitada' ? null : cambio.nombre),
      ...(cambio.tipo === 'quitada' ? { [ids]: l[ids].filter((x) => x !== cambio.id) } : {}),
    }
  }
  return Array.isArray(lineas) ? lineas.map(ajustar) : ajustar(lineas)
}
