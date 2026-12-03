import { createContext, useContext, useRef, useState } from 'react'
import { useNotify } from '../context/NotifyContext'
import { guardarNuevoExtra, guardarPrecioExtra, guardarOpcion, quitarOpcion } from '../utils/extrasEditables'

const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)

/** Máximo de opciones del grupo de varias (null = sin límite; en los de una sola no aplica). */
const maxDe = (g) => (g.tipo !== 'UNICO' && g.maxSelecciones ? g.maxSelecciones : null)
/** La misma opción se puede pedir varias veces (Cebolla ×3). Solo en grupos de varias. */
export const puedeRepetir = (g) => g.tipo !== 'UNICO' && !!g.permiteRepetir
/** Ya se eligió el máximo (en piezas si se repiten): las demás quedan bloqueadas hasta quitar alguna. */
const lleno = (g, sel) => { const m = maxDe(g); return m != null && (sel[g.id] ?? []).length >= m }
/** Cuántas veces se eligió una opción. */
const vecesDe = (sel, g, id) => (sel[g.id] ?? []).filter((x) => x === id).length

/** "elige 1" / "elige hasta 2" / "puedes elegir varias" / "hasta 7 en total". */
export function reglaGrupo(g) {
  if (g.tipo === 'UNICO') return 'elige 1'
  const m = maxDe(g)
  if (puedeRepetir(g)) return m ? `hasta ${m} en total` : 'se pueden repetir'
  return m ? `elige hasta ${m}` : 'puedes elegir varias'
}

/**
 * Aplica un toque a la selección `{grupoId: [opcionId]}`. `accion`: 'toggle' (casilla),
 * 'mas' o 'menos' (opción repetible: cada pieza es un id más en la lista).
 * `fijarObligatoria`: en un grupo de una sola opción obligatorio, tocar la elegida no la quita.
 */
export function cambiarSel(sel, g, opId, accion = 'toggle', { fijarObligatoria = false } = {}) {
  const actual = sel[g.id] ?? []
  if (g.tipo === 'UNICO') {
    const quitar = actual.includes(opId) && !(fijarObligatoria && g.obligatorio)
    return { ...sel, [g.id]: quitar ? [] : [opId] }
  }
  if (accion === 'mas') return lleno(g, sel) ? sel : { ...sel, [g.id]: [...actual, opId] }
  if (accion === 'menos') {
    const i = actual.lastIndexOf(opId)
    return i < 0 ? sel : { ...sel, [g.id]: actual.filter((_, j) => j !== i) }
  }
  if (actual.includes(opId)) return { ...sel, [g.id]: actual.filter((x) => x !== opId) }
  return lleno(g, sel) ? sel : { ...sel, [g.id]: [...actual, opId] }
}

/** Opciones elegidas, una por pieza (Cebolla ×3 = 3 veces), con el nombre de su grupo. */
export function elegidasDe(grupos, sel) {
  return grupos.flatMap((g) => (sel[g.id] ?? [])
    .map((id) => g.opciones.find((o) => o.id === id))
    .filter(Boolean)
    .map((o) => ({ ...o, grupo: g.nombre })))
}

/** "Jamón · Cebolla ×3" a partir de las elegidas (con repetidas). */
export function resumenElegidas(elegidas) {
  const cuenta = new Map()
  elegidas.forEach((o) => cuenta.set(o.id, { nombre: o.nombre, n: (cuenta.get(o.id)?.n ?? 0) + 1 }))
  return [...cuenta.values()].map(({ nombre, n }) => (n > 1 ? `${nombre} ×${n}` : nombre)).join(' · ')
}

/**
 * Preselección de una línea ya guardada: la línea guarda nombres (grupo + opción), no ids, y una
 * fila por pieza; los extras libres no son del menú y se dejan fuera.
 */
export function selDesdeModificadores(grupos, mods) {
  const sel = {}
  grupos.forEach((g) => {
    sel[g.id] = g.opciones.flatMap((o) => {
      const n = (mods ?? []).filter((m) => !m.libre && m.grupoNombre === g.nombre && m.nombre === o.nombre).length
      return Array(n).fill(o.id)
    })
  })
  return sel
}

/** Modificadores de una línea agrupados: una fila por pieza → { ..., cantidad }. */
export function agruparMods(mods) {
  const out = new Map()
  ;(mods ?? []).forEach((m) => {
    const k = [m.grupoNombre, m.nombre, Number(m.precioExtra || 0), !!m.libre].join('|')
    const prev = out.get(k)
    out.set(k, prev ? { ...prev, cantidad: prev.cantidad + 1 } : { ...m, cantidad: 1 })
  })
  return [...out.values()]
}

/**
 * Texto de los modificadores de una línea: "Jamón · Cebolla ×3 · Aguacate (libre)".
 * `conGrupo` antepone el grupo, `conPrecio` agrega el costo, `marcarLibre` (default sí) marca los
 * extras libres — cocina no lo necesita.
 */
export function textoMods(mods, { conGrupo = false, conPrecio = false, marcarLibre = true } = {}) {
  return agruparMods(mods).map((m) => {
    const total = Number(m.precioExtra || 0) * m.cantidad
    return `${conGrupo && !m.libre ? `${m.grupoNombre} ` : ''}${m.nombre}${m.cantidad > 1 ? ` ×${m.cantidad}` : ''}`
      + `${marcarLibre && m.libre ? ' (libre)' : ''}${conPrecio && total > 0 ? ` (+${fmt(total)})` : ''}`
  }).join(' · ')
}

/** Botones − n + de una opción repetible. */
function Contador({ g, o, sel, onToggle, disabled, grande = false }) {
  const n = vecesDe(sel, g, o.id)
  const tope = lleno(g, sel)
  const btn = `${grande ? 'w-11 h-11 text-xl' : 'w-9 h-9 text-lg'} rounded-full font-extrabold flex items-center justify-center disabled:opacity-40`
  return (
    <span className="flex items-center gap-2 shrink-0">
      <button type="button" aria-label={`Quitar una ${o.nombre}`} disabled={disabled || n === 0}
        onClick={() => onToggle(g, o.id, 'menos')} className={`${btn} border border-[#D9D5CC] bg-white text-gray-700`}>−</button>
      <span className="w-6 text-center font-extrabold" aria-live="polite">{n}</span>
      <button type="button" aria-label={`Agregar una ${o.nombre}`} disabled={disabled || tope}
        title={tope ? `Máximo ${maxDe(g)} en total: quita una para agregar otra` : undefined}
        onClick={() => onToggle(g, o.id, 'mas')} className={`${btn} bg-purple-600 text-white`}>+</button>
    </span>
  )
}

/** Fila de una opción repetible: nombre, precio, − n + y lo que suma. */
function FilaRepetible({ g, o, sel, onToggle, nota, disabled, grande }) {
  const n = vecesDe(sel, g, o.id)
  const extra = nota?.(g, o)
  return (
    // Nombre y precio en renglones separados: en un panel angosto (con ✎ 🗑 a un lado) el precio
    // en el mismo renglón no cabía y se encimaba con el botón −.
    <div className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${n > 0 ? 'border-purple-600 bg-purple-50' : 'border-[#E4E1DA]'}`}>
      <span className="flex-1 min-w-0 text-sm font-semibold text-gray-800 break-words">
        <span className="block">{o.nombre}</span>
        {Number(o.precioExtra) > 0 && <span className="block text-xs text-gray-600">+{fmt(o.precioExtra)}</span>}
        {extra && <span className="block text-[11px] font-semibold text-gray-600">{extra}</span>}
      </span>
      <Contador g={g} o={o} sel={sel} onToggle={onToggle} disabled={disabled} grande={grande} />
      {n > 0 && Number(o.precioExtra) > 0 && (
        <span className="shrink-0 text-right text-sm font-bold text-gray-700">{fmt(n * Number(o.precioExtra))}</span>
      )}
    </div>
  )
}

/** Precio de un extra; en un grupo de Extras se toca para cambiarlo y se guarda al salir (sin confirmar). */
function PrecioExtra({ o, editable }) {
  const { notify } = useNotify()
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const cancelado = useRef(false)
  const precio = Number(o.precioExtra || 0)
  if (!editable) return precio > 0 ? <span className="text-sm font-semibold text-gray-600">+{fmt(precio)}</span> : null

  async function guardar() {
    setEditando(false)
    if (cancelado.current) { cancelado.current = false; return }
    const n = valor === '' ? NaN : Number(valor)
    if (!Number.isFinite(n) || n < 0 || n > 9999) { notify('Pon un precio válido, de $0 a $9,999', 'error'); return }
    if (Math.round(n * 100) === Math.round(precio * 100)) return
    try {
      await guardarPrecioExtra(o.id, Math.round(n * 100) / 100)
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo guardar el precio', 'error')
    }
  }

  if (editando) {
    return (
      <input type="number" inputMode="decimal" autoFocus className="input !w-24 py-1 text-sm" aria-label={`Precio de ${o.nombre}`}
        value={valor} onChange={(e) => setValor(e.target.value)} onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
          if (e.key === 'Escape') { e.stopPropagation(); cancelado.current = true; e.currentTarget.blur() }
        }} />
    )
  }
  return (
    <button type="button" title="Cambiar el precio (se guarda para este platillo)" aria-label={`Cambiar precio de ${o.nombre}`}
      onClick={() => { setValor(String(precio)); setEditando(true) }}
      className="min-h-[36px] px-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-white border border-dashed border-[#D9D5CC] whitespace-nowrap">
      {precio > 0 ? `+${fmt(precio)}` : '$0'} ✎
    </button>
  )
}

/** Opción de un grupo de Extras: elegirla (casilla o − n +) y su precio editable. */
function FilaExtra({ g, o, sel, onToggle, disabled, grande }) {
  const repite = puedeRepetir(g)
  const on = (sel[g.id] ?? []).includes(o.id)
  const bloqueada = !on && lleno(g, sel)
  return (
    <div className={`flex items-center gap-2 rounded-lg border px-3 py-1 ${on ? 'border-purple-600 bg-purple-50' : 'border-[#E4E1DA]'}`}>
      {repite ? (
        <span className="flex-1 min-w-0 text-sm font-semibold text-gray-800">{o.nombre}</span>
      ) : (
        <button type="button" aria-pressed={on} disabled={disabled || bloqueada} onClick={() => onToggle(g, o.id, 'toggle')}
          title={bloqueada ? `Máximo ${maxDe(g)}: quita una para elegir otra` : undefined}
          className="flex-1 min-w-0 min-h-[40px] flex items-center gap-3 text-left disabled:opacity-60">
          <span aria-hidden="true" className={`w-5 h-5 shrink-0 flex items-center justify-center text-xs font-bold ${g.tipo === 'UNICO' ? 'rounded-full' : 'rounded'} ${on ? 'bg-purple-600 text-white' : 'border border-gray-400'}`}>{on ? '✓' : ''}</span>
          <span className="text-sm font-semibold text-gray-800">{o.nombre}</span>
        </button>
      )}
      <PrecioExtra o={o} editable={!disabled} />
      {repite && <Contador g={g} o={o} sel={sel} onToggle={onToggle} disabled={disabled} grande={grande} />}
    </div>
  )
}

/** "+ Agregar extra": nombre y precio; se guarda en el grupo del platillo y queda elegido. */
function AgregarExtra({ g, sel, onToggle }) {
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [precio, setPrecio] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  function cerrar() { setAbierto(false); setNombre(''); setPrecio(''); setError('') }
  async function agregar() {
    const n = nombre.trim()
    const p = precio === '' ? NaN : Number(precio)
    if (!n) { setError('Escribe el nombre del extra'); return }
    if (n.length > 100) { setError('Máximo 100 caracteres'); return }
    if (!Number.isFinite(p) || p < 0 || p > 9999) { setError('Pon el precio, de $0 a $9,999'); return }
    setGuardando(true)
    try {
      const op = await guardarNuevoExtra(g.id, n, Math.round(p * 100) / 100)
      if (!lleno(g, sel)) onToggle(g, op.id, puedeRepetir(g) ? 'mas' : 'toggle')
      notify(`${op.nombre} agregado a ${g.nombre}`, 'success')
      cerrar()
    } catch (err) {
      setError(err.response?.data?.message ?? 'No se pudo agregar el extra')
    } finally {
      setGuardando(false)
    }
  }

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)}
        className="min-h-[40px] px-3.5 rounded-full text-[13px] font-bold border border-dashed border-[#A8A398] bg-white text-gray-700">
        + Agregar extra
      </button>
    )
  }
  return (
    <div className="rounded-xl border border-[#E4E1DA] bg-[#F7F6F2] p-3 space-y-3">
      <p className="text-sm font-extrabold text-gray-900">Agregar extra a {g.nombre.toLowerCase()}</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 min-w-0">
          <label htmlFor={`extra-nombre-${g.id}`} className="block text-xs font-medium text-gray-600 mb-1">Nombre</label>
          <input id={`extra-nombre-${g.id}`} className="input" maxLength={100} autoFocus placeholder="Ej. Aguacate"
            value={nombre} onChange={(e) => { setNombre(e.target.value); setError('') }} />
        </div>
        <div className="sm:w-32">
          <label htmlFor={`extra-precio-${g.id}`} className="block text-xs font-medium text-gray-600 mb-1">Precio</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">$</span>
            <input id={`extra-precio-${g.id}`} className="input !pl-7" type="number" inputMode="decimal" placeholder="0.00"
              value={precio} onChange={(e) => { setPrecio(e.target.value); setError('') }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar() } }} />
          </div>
        </div>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={cerrar}>Cancelar</button>
        <button type="button" className="btn-primary" disabled={guardando} onClick={agregar}>{guardando ? 'Guardando…' : 'Agregar extra'}</button>
      </div>
    </div>
  )
}

// ── Supervisor: editar (nombre y precio) o quitar opciones al tomar la orden ────────────
// `gestion`: 'catalogo' (al elegir el platillo: ✎ y 🗑 cambian el platillo en el catálogo) o
// 'linea' (al editar una línea: ✎ también cambia el catálogo, 🗑 solo la quita de esa línea).
const GestionCtx = createContext(null)

function GestionProvider({ gestion, sel, onToggle, children }) {
  const [editando, setEditando] = useState(null) // opcionId que se está editando
  if (!gestion) return children
  return <GestionCtx.Provider value={{ modo: gestion, editando, setEditando, sel, onToggle }}>{children}</GestionCtx.Provider>
}

/** Formulario en línea: nombre y precio de la opción. Enter o ✓ guarda; Esc o ✕ cancela. */
function EditorOpcion({ g, o, inline }) {
  const ctx = useContext(GestionCtx)
  const { notify } = useNotify()
  const [nombre, setNombre] = useState(o.nombre)
  const [precio, setPrecio] = useState(String(Number(o.precioExtra || 0)))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cerrar = () => ctx.setEditando(null)

  async function guardar() {
    const n = nombre.trim()
    if (!n) { setError('Escribe el nombre de la opción'); return }
    if (n.length > 100) { setError('El nombre no puede tener más de 100 caracteres'); return }
    const t = precio.trim().replace(/^\$/, '').replace(/,/g, '')
    if (t === '') { setError('Escribe el precio (puede ser $0)'); return }
    const p = Number(t)
    if (!Number.isFinite(p)) { setError('El precio debe ser un número'); return }
    if (p < 0) { setError('El precio no puede ser negativo'); return }
    if (p > 99999.99) { setError('El precio es demasiado alto (máximo $99,999.99)'); return }
    if (g.opciones.some((x) => x.id !== o.id && x.nombre.trim().toLowerCase() === n.toLowerCase())) {
      setError(`"${n}" ya está en ${g.nombre}`); return
    }
    const nuevo = Math.round(p * 100) / 100
    if (n === o.nombre && Math.round(nuevo * 100) === Math.round(Number(o.precioExtra || 0) * 100)) { cerrar(); return }
    setGuardando(true)
    try {
      await guardarOpcion(o, n, nuevo)
      notify(`${n}: guardado en el platillo`, 'success')
      cerrar()
    } catch (err) {
      setError(err.response?.data?.message ?? 'No se pudo guardar la opción')
    } finally {
      setGuardando(false)
    }
  }
  const teclas = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); guardar() }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar() }
  }

  return (
    <div className={`rounded-lg border-2 border-purple-600 bg-purple-50 p-2 space-y-1 ${inline ? 'basis-full w-full' : ''}`}>
      <div className="flex items-center gap-2">
        <label htmlFor={`op-nombre-${o.id}`} className="sr-only">Nombre de la opción</label>
        <input id={`op-nombre-${o.id}`} className="input flex-1 min-w-0 py-1 text-sm" autoFocus value={nombre}
          onChange={(e) => { setNombre(e.target.value); setError('') }} onKeyDown={teclas} />
        <label htmlFor={`op-precio-${o.id}`} className="sr-only">Precio extra de la opción</label>
        <div className="relative shrink-0">
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-gray-500 pointer-events-none">+$</span>
          <input id={`op-precio-${o.id}`} className="input !w-24 !pl-7 py-1 text-sm" type="text" inputMode="decimal" value={precio}
            onChange={(e) => { setPrecio(e.target.value); setError('') }} onKeyDown={teclas} />
        </div>
        <button type="button" aria-label="Guardar opción" title="Guardar (Enter)" disabled={guardando} onClick={guardar}
          className="w-9 h-9 shrink-0 rounded-lg bg-purple-600 text-white font-extrabold disabled:opacity-50">✓</button>
        <button type="button" aria-label="Cancelar" title="Cancelar (Esc)" onClick={cerrar}
          className="w-9 h-9 shrink-0 rounded-lg border border-[#D9D5CC] bg-white text-gray-700 font-extrabold">✕</button>
      </div>
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
    </div>
  )
}

/** ✎ (editar en el platillo) y 🗑 (quitar del platillo, o de la línea en modo 'linea'). */
function AccionesOpcion({ g, o, grande }) {
  const ctx = useContext(GestionCtx)
  const { notify, confirmDialog } = useNotify()
  if (!ctx) return null
  const enLinea = ctx.modo === 'linea'
  const elegida = (ctx.sel[g.id] ?? []).includes(o.id)
  // En la línea: solo se quita lo elegido, y nunca la única de un grupo obligatorio de una opción.
  const puedeQuitar = enLinea ? elegida && !(g.tipo === 'UNICO' && g.obligatorio) : true

  async function quitar() {
    if (enLinea) {
      if (puedeRepetir(g)) for (let i = vecesDe(ctx.sel, g, o.id); i > 0; i -= 1) ctx.onToggle(g, o.id, 'menos')
      else ctx.onToggle(g, o.id, 'toggle')
      return
    }
    if (g.obligatorio && g.opciones.length <= 1) {
      notify(`${g.nombre} es obligatorio: debe quedar al menos una opción`, 'error')
      return
    }
    const ok = await confirmDialog(`¿Quitar "${o.nombre}" de ${g.nombre}? Ya no aparecerá al pedir este platillo. Lo ya pedido no cambia.`, { confirmText: 'Quitar' })
    if (!ok) return
    try {
      await quitarOpcion(o)
      notify(`${o.nombre} se quitó del platillo`, 'success')
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo quitar la opción', 'error')
    }
  }

  const btn = `${grande ? 'w-11 h-11' : 'w-9 h-9'} shrink-0 rounded-lg flex items-center justify-center text-sm hover:bg-white border border-transparent hover:border-[#D9D5CC]`
  return (
    <span className="flex items-center shrink-0">
      <button type="button" className={`${btn} text-gray-700`} title="Editar nombre y precio (se guarda en el platillo)"
        aria-label={`Editar ${o.nombre}`} onClick={() => ctx.setEditando(o.id)}>✎</button>
      {puedeQuitar && (
        <button type="button" className={`${btn} text-red-700`} onClick={quitar}
          title={enLinea ? 'Quitar de esta línea' : 'Quitar del platillo'}
          aria-label={enLinea ? `Quitar ${o.nombre} de esta línea` : `Quitar ${o.nombre} del platillo`}>🗑</button>
      )}
    </span>
  )
}

/** Una opción con sus acciones de supervisor; mientras se edita, el formulario en su lugar. */
function OpcionConGestion({ g, o, grande, inline, children }) {
  const ctx = useContext(GestionCtx)
  if (!ctx) return children
  if (ctx.editando === o.id) return <EditorOpcion g={g} o={o} inline={inline} />
  if (inline) return <span className="inline-flex items-center gap-0.5">{children}<AccionesOpcion g={g} o={o} grande={grande} /></span>
  return (
    <div className="flex items-center gap-1">
      <div className="flex-1 min-w-0">{children}</div>
      <AccionesOpcion g={g} o={o} grande={grande} />
    </div>
  )
}

/** Opciones de un grupo de Extras en la toma de orden: precio editable y "+ Agregar extra". */
function OpcionesExtras({ g, sel, onToggle, disabled, grande }) {
  return (
    <div className="space-y-1.5">
      {g.opciones.map((o) => (
        <OpcionConGestion key={o.id} g={g} o={o} grande={grande}>
          <FilaExtra g={g} o={o} sel={sel} onToggle={onToggle} disabled={disabled} grande={grande} />
        </OpcionConGestion>
      ))}
      {!disabled && <AgregarExtra g={g} sel={sel} onToggle={onToggle} />}
    </div>
  )
}

/**
 * Grupos de modificadores en acordeón — el mismo comportamiento en la página web, el punto
 * de venta detallado. El modo rápido usa GruposModificadoresAbiertos (todo a la vista):
 *  - todos empiezan cerrados; el encabezado dice lo elegido o "Elige una opción";
 *  - tocar un grupo lo abre y cierra el que estuviera abierto (solo uno a la vez);
 *  - en un grupo de una sola opción, al elegir se cierra solo; los de varias se quedan
 *    abiertos hasta tocar otro grupo (o el mismo encabezado);
 *  - en un grupo que permite repetir, cada opción lleva − n + (Cebolla ×3).
 *
 * Props: `grupos` [{id, nombre, tipo: 'UNICO'|'MULTIPLE', obligatorio, maxSelecciones, permiteRepetir, opciones: [{id, nombre, precioExtra}]}],
 * `sel` {grupoId: [opcionId]} (un id repetido = otra pieza), `onToggle(grupo, opcionId, accion)`
 * (accion: 'toggle' | 'mas' | 'menos'; quien lo usa aplica `cambiarSel`), `nota(grupo, opcion)`
 * texto chico opcional junto a la opción (ej. "lo más pedido"), `disabled` (solo lectura),
 * `editable` (punto de venta: en los grupos de Extras el precio se cambia y se agregan extras),
 * `gestion` (solo supervisor: 'catalogo' o 'linea', ver GestionCtx).
 */
export default function GruposModificadores({ grupos, sel, onToggle, nota, disabled = false, editable = false, gestion = null }) {
  return (
    <GestionProvider gestion={disabled ? null : gestion} sel={sel} onToggle={onToggle}>
      <Acordeon grupos={grupos} sel={sel} onToggle={onToggle} nota={nota} disabled={disabled} editable={editable} />
    </GestionProvider>
  )
}

function Acordeon({ grupos, sel, onToggle, nota, disabled, editable }) {
  const [abierto, setAbierto] = useState(null)

  function elegir(g, opId) {
    if (disabled) return
    const yaEstaba = (sel[g.id] ?? []).includes(opId)
    if (!yaEstaba && lleno(g, sel)) return
    onToggle(g, opId, 'toggle')
    if (g.tipo === 'UNICO' && !yaEstaba) setAbierto(null)
  }

  return (
    <div className="space-y-2">
      {grupos.map((g) => {
        const elegidas = elegidasDe([g], sel)
        const falta = g.obligatorio && elegidas.length === 0
        const open = abierto === g.id
        const panelId = `grupo-${g.id}-opciones`
        const repite = puedeRepetir(g)
        return (
          <div key={g.id} className={`rounded-xl border ${open ? 'border-purple-300' : falta ? 'border-red-200' : 'border-[#E4E1DA]'} bg-white overflow-hidden`}>
            <button type="button" aria-expanded={open} aria-controls={panelId}
              onClick={() => setAbierto(open ? null : g.id)}
              className="w-full min-h-[48px] flex items-center gap-2 px-3 py-2 text-left hover:bg-[#F7F6F2]">
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-extrabold text-gray-900">
                  {g.nombre}
                  <span className="ml-1.5 text-xs font-semibold text-gray-600">
                    {g.obligatorio ? 'Obligatorio' : 'Opcional'}{g.tipo !== 'UNICO' ? ` · ${reglaGrupo(g)}` : ''}
                  </span>
                </span>
                <span className={`block text-xs truncate ${elegidas.length ? 'font-bold text-purple-700' : falta ? 'font-semibold text-red-700' : 'text-gray-600'}`}>
                  {elegidas.length ? resumenElegidas(elegidas) : falta ? 'Elige una opción' : 'Sin elegir'}
                  {repite && maxDe(g) ? ` (${elegidas.length} de ${maxDe(g)})` : ''}
                </span>
              </span>
              <svg aria-hidden="true" viewBox="0 0 24 24" className={`w-5 h-5 shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            {open && (
              <div id={panelId} className="px-3 pb-3 pt-1 space-y-1.5 border-t border-[#ECE9E2]">
                {editable && g.esExtras ? <OpcionesExtras g={g} sel={sel} onToggle={onToggle} disabled={disabled} /> : g.opciones.map((o) => {
                  if (repite) return <OpcionConGestion key={o.id} g={g} o={o}><FilaRepetible g={g} o={o} sel={sel} onToggle={onToggle} nota={nota} disabled={disabled} /></OpcionConGestion>
                  const on = (sel[g.id] ?? []).includes(o.id)
                  const extra = nota?.(g, o)
                  const bloqueada = !on && lleno(g, sel)
                  return (
                    <OpcionConGestion key={o.id} g={g} o={o}>
                    <button type="button" aria-pressed={on} disabled={disabled || bloqueada} onClick={() => elegir(g, o.id)}
                      title={bloqueada ? `Máximo ${maxDe(g)}: quita una para elegir otra` : undefined}
                      className={`w-full min-h-[44px] flex items-center gap-3 rounded-lg border px-3 py-2 text-left disabled:opacity-60 ${on ? 'border-purple-600 bg-purple-50' : 'border-[#E4E1DA] hover:border-gray-400'}`}>
                      <span aria-hidden="true" className={`w-5 h-5 shrink-0 flex items-center justify-center text-xs font-bold ${g.tipo === 'UNICO' ? 'rounded-full' : 'rounded'} ${on ? 'bg-purple-600 text-white' : 'border border-gray-400'}`}>{on ? '✓' : ''}</span>
                      <span className="flex-1 text-sm font-semibold text-gray-800">
                        {o.nombre}
                        {extra && <span className="ml-1.5 text-[11px] font-semibold text-gray-600">{extra}</span>}
                      </span>
                      {Number(o.precioExtra) > 0 && <span className="text-sm font-semibold text-gray-600">+{fmt(o.precioExtra)}</span>}
                    </button>
                    </OpcionConGestion>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/**
 * Variante del modo rápido: TODOS los grupos a la vista de una vez (sin acordeón), con las
 * opciones como botones grandes de un toque — el mesero elige sin abrir ni cerrar nada.
 * Mismas props que GruposModificadores.
 */
export function GruposModificadoresAbiertos({ grupos, sel, onToggle, nota, disabled = false, editable = false, gestion = null }) {
  return (
    <GestionProvider gestion={disabled ? null : gestion} sel={sel} onToggle={onToggle}>
    <div className="space-y-4">
      {grupos.map((g) => {
        const piezas = (sel[g.id] ?? []).length
        const falta = g.obligatorio && piezas === 0
        const repite = puedeRepetir(g)
        return (
          <fieldset key={g.id} className="space-y-1.5" disabled={disabled}>
            <legend className="text-sm font-extrabold">
              {g.nombre}{' '}
              <span className={`font-semibold ${falta ? 'text-red-700' : 'text-gray-600'}`}>
                · {reglaGrupo(g)}{g.obligatorio ? '' : ' (opcional)'}
                {repite && maxDe(g)
                  ? <span className="ml-1 text-purple-700">· llevas {piezas} de {maxDe(g)}</span>
                  : lleno(g, sel) && <span className="ml-1 text-purple-700">· listo</span>}
              </span>
            </legend>
            {editable && g.esExtras ? (
              <OpcionesExtras g={g} sel={sel} onToggle={onToggle} disabled={disabled} grande />
            ) : repite ? (
              <div className="space-y-1.5">
                {g.opciones.map((o) => (
                  <OpcionConGestion key={o.id} g={g} o={o} grande>
                    <FilaRepetible g={g} o={o} sel={sel} onToggle={onToggle} nota={nota} disabled={disabled} grande />
                  </OpcionConGestion>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {g.opciones.map((o) => {
                  const on = (sel[g.id] ?? []).includes(o.id)
                  const extra = nota?.(g, o)
                  const bloqueada = !on && lleno(g, sel)
                  return (
                    <OpcionConGestion key={o.id} g={g} o={o} grande inline>
                    <button type="button" aria-pressed={on} disabled={bloqueada} onClick={() => onToggle(g, o.id, 'toggle')}
                      title={bloqueada ? `Máximo ${maxDe(g)}: quita una para elegir otra` : undefined}
                      className={`min-h-[44px] px-4 rounded-full text-sm font-bold border disabled:opacity-50 ${on ? 'border-2 border-purple-600 bg-purple-50 text-purple-800' : 'border-[#D9D5CC] bg-white text-gray-700'}`}>
                      {o.nombre}{Number(o.precioExtra) > 0 ? ` +${fmt(o.precioExtra)}` : ''}
                      {extra && <span className="ml-1.5 text-[11px] font-semibold text-gray-600">{extra}</span>}
                    </button>
                    </OpcionConGestion>
                  )
                })}
              </div>
            )}
          </fieldset>
        )
      })}
    </div>
    </GestionProvider>
  )
}
