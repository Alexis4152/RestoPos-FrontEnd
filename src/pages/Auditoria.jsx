import { useEffect, useMemo, useState } from 'react'
import { getAuditLog, getAuditOptions } from '../api/auditoria'
import { useAuth } from '../context/AuthContext'
import Pagination from '../components/Pagination'

/** Código de acción → [área, texto]. Lo que no esté aquí se muestra con su código legible. */
const ACCIONES = {
  // Órdenes
  EDITAR_ITEM_ORDEN: ['Órdenes', 'Editó una línea'], PRECIO_ITEM_ORDEN: ['Órdenes', 'Cambió el precio en una línea'],
  DESCUENTO_ITEM: ['Órdenes', 'Descuento a un platillo'], CANCELAR_ITEM_ORDEN: ['Órdenes', 'Canceló un platillo'],
  CANCELAR_ORDEN: ['Órdenes', 'Canceló una orden'], MOVER_MESA: ['Órdenes', 'Movió de mesa'], UNIR_MESA: ['Órdenes', 'Unió mesas'],
  SEPARAR_MESA: ['Órdenes', 'Separó mesas'], MESA_TEMPORAL: ['Órdenes', 'Mesa temporal'], VINCULAR_CLIENTE_ORDEN: ['Órdenes', 'Ligó un cliente'],
  LLEGO_RESERVACION: ['Órdenes', 'Llegó una reservación'], ACEPTAR_PEDIDO_WEB: ['Órdenes', 'Aceptó un pedido web'],
  ENTREGAR_AL_COBRAR: ['Órdenes', 'Marcó entregado al cobrar'],
  // Cuentas y pagos
  CANCELAR_CUENTA: ['Cuentas y pagos', 'Canceló una cuenta'], CANCELAR_PAGO: ['Cuentas y pagos', 'Canceló un pago'],
  DEVOLVER_PAGO: ['Cuentas y pagos', 'Devolvió dinero'], VERIFICAR_TRANSFERENCIA: ['Cuentas y pagos', 'Verificó una transferencia'],
  CORREGIR_METODO_PAGO: ['Cuentas y pagos', 'Corrigió el método de pago'],
  // Caja
  ABRIR_CORTE: ['Caja', 'Abrió su corte'], CERRAR_CORTE: ['Caja', 'Cerró su corte'], CORTE_FIN_DE_DIA: ['Caja', 'Corte de fin de día'], REENVIAR_FIN_DE_DIA: ['Caja', 'Reenvió el reporte de fin de día'],
  FORZAR_CIERRE_CORTE: ['Caja', 'Forzó el cierre de un corte'], RESOLVER_DIFERENCIA_CORTE: ['Caja', 'Resolvió una diferencia de corte'],
  MOVIMIENTO_EFECTIVO: ['Caja', 'Entrada o salida de efectivo'], MOVIMIENTO_EFECTIVO_CAJA_CERRADA: ['Caja', 'Movimiento en caja cerrada'],
  CAJA_CREADA: ['Caja', 'Creó una caja'], CAJA_EDITADA: ['Caja', 'Editó una caja'], CAJA_DIA_REABIERTO: ['Caja', 'Reabrió el día de una caja'],
  RESOLVER_ENTREGA_CAJA: ['Caja', 'Resolvió una entrega de caja'], DESTINATARIOS_REPORTE_CAJA: ['Caja', 'Cambió quién recibe el reporte de caja'],
  // Catálogo
  PRODUCTO_CREADO: ['Catálogo', 'Creó un platillo o producto'], PRODUCTO_EDITADO: ['Catálogo', 'Editó un platillo o producto'],
  PRODUCTO_ELIMINADO: ['Catálogo', 'Eliminó un platillo o producto'], DISPONIBILIDAD_PRODUCTO: ['Catálogo', 'Cambió la disponibilidad'],
  CATEGORIA_CREADA: ['Catálogo', 'Creó una categoría'], CATEGORIA_EDITADA: ['Catálogo', 'Editó una categoría'], CATEGORIA_ELIMINADA: ['Catálogo', 'Eliminó una categoría'],
  GRUPO_MODIFICADORES_CREADO: ['Catálogo', 'Creó un grupo de modificadores'], GRUPO_MODIFICADORES_EDITADO: ['Catálogo', 'Editó un grupo de modificadores'],
  GRUPO_MODIFICADORES_ELIMINADO: ['Catálogo', 'Eliminó un grupo de modificadores'],
  PRECIO_PLATILLO_VENTA: ['Catálogo', 'Cambió el precio al tomar la orden'], PRECIO_EXTRA: ['Catálogo', 'Cambió el precio de un extra'],
  NUEVO_EXTRA: ['Catálogo', 'Agregó un extra'], OPCION_EDITADA_VENTA: ['Catálogo', 'Editó una opción al tomar la orden'],
  OPCION_QUITADA_VENTA: ['Catálogo', 'Quitó una opción al tomar la orden'],
  MENU_CREADO: ['Catálogo', 'Creó un menú'], MENU_EDITADO: ['Catálogo', 'Editó un menú'], MENU_ELIMINADO: ['Catálogo', 'Eliminó un menú'],
  MENU_HOY: ['Catálogo', 'Puso el menú de hoy'], MENU_HOY_QUITADO: ['Catálogo', 'Quitó el menú de hoy'],
  // Inventario
  AJUSTE_STOCK: ['Inventario', 'Ajustó existencias'], CARGA_MASIVA_PRODUCTOS: ['Inventario', 'Carga masiva de productos'],
  // Usuarios y permisos
  USUARIO_CREADO: ['Usuarios y permisos', 'Dio de alta un usuario'], USUARIO_EDITADO: ['Usuarios y permisos', 'Editó un usuario'],
  USUARIO_DADO_DE_BAJA: ['Usuarios y permisos', 'Dio de baja un usuario'], CAMBIO_CONTRASENA: ['Usuarios y permisos', 'Cambió su contraseña'],
  ROL_PERMISOS: ['Usuarios y permisos', 'Cambió los permisos de un rol'], ROL_PERMISOS_CASCADA: ['Usuarios y permisos', 'Permisos quitados en cascada'],
  // Entregas
  TOMAR_ENTREGA: ['Entregas', 'Tomó un pedido'], EN_CAMINO_ENTREGA: ['Entregas', 'Salió a entregar'], SOLTAR_ENTREGA: ['Entregas', 'Soltó un pedido'],
  ENTREGAR_PEDIDO: ['Entregas', 'Entregó un pedido'], RECIBIR_DINERO_ENVIO: ['Entregas', 'Recibió el dinero de un envío'],
  CAMBIO_ENVIO: ['Entregas', 'Cambió el costo de envío de un pedido'], ENVIO_GRATIS: ['Entregas', 'Dejó un envío gratis'],
  COBRAR_ENVIO: ['Entregas', 'Volvió a cobrar un envío'],
  COSTO_ENVIO_CREADO: ['Entregas', 'Agregó un costo de envío'], COSTO_ENVIO_EDITADO: ['Entregas', 'Editó un costo de envío'],
  COSTO_ENVIO_ACTIVADO: ['Entregas', 'Activó un costo de envío'], COSTO_ENVIO_DESACTIVADO: ['Entregas', 'Desactivó un costo de envío'],
  COSTO_ENVIO_PREDETERMINADO: ['Entregas', 'Cambió el costo de envío predeterminado'], COSTO_ENVIO_ELIMINADO: ['Entregas', 'Borró un costo de envío'],
  // Plataforma
  ELIMINAR_TIENDA: ['Plataforma', 'Eliminó una tienda'],
}
const AREAS = ['Órdenes', 'Cuentas y pagos', 'Caja', 'Catálogo', 'Inventario', 'Usuarios y permisos', 'Entregas', 'Plataforma', 'Otras']
const legible = (code) => code.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
const infoAccion = (code) => ACCIONES[code] ?? ['Otras', legible(code)]

const fechaHora = (s) => new Date(s).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

/** Valor guardado (JSON) → lista legible "clave: valor". */
function Valor({ texto }) {
  if (texto == null || texto === '') return <span className="text-gray-400">—</span>
  let v
  try { v = JSON.parse(texto) } catch { return <span className="break-words">{texto}</span> }
  if (v == null || typeof v !== 'object') return <span className="break-words">{String(v)}</span>
  const entradas = Object.entries(v).filter(([, x]) => x !== null && x !== '' && !(Array.isArray(x) && x.length === 0))
  if (!entradas.length) return <span className="text-gray-400">—</span>
  return (
    <dl className="space-y-0.5">
      {entradas.map(([k, x]) => (
        <div key={k} className="flex gap-2 text-xs">
          <dt className="font-bold text-gray-600 shrink-0">{legible(k)}:</dt>
          <dd className="break-words min-w-0">{Array.isArray(x) ? x.join(', ') : typeof x === 'object' ? JSON.stringify(x) : String(x)}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Auditoría (Configuración): la bitácora de lo importante que pasa en la tienda — órdenes,
 * cuentas y pagos, caja, catálogo, inventario, usuarios y permisos, entregas. Solo la ven el
 * supervisor y el super admin, siempre de la tienda que tienen elegida.
 */
export default function Auditoria() {
  const { user } = useAuth()
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', usuarioId: '', accion: '', q: '' })
  const [q, setQ] = useState('') // texto con espera, para no consultar a cada tecla
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [datos, setDatos] = useState({ content: [], totalElements: 0, totalPages: 0 })
  const [opciones, setOpciones] = useState({ acciones: [], usuarios: [] })
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState(null)

  useEffect(() => {
    getAuditOptions().then((r) => setOpciones(r.data.data ?? { acciones: [], usuarios: [] })).catch(() => {})
  }, [user?.tienda?.id])

  useEffect(() => {
    const t = setTimeout(() => { setFiltros((f) => (f.q === q ? f : { ...f, q })); setPage(0) }, 350)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) { setError('La fecha "desde" no puede ser después de "hasta"'); return }
    setError('')
    setCargando(true)
    const params = { page, size }
    Object.entries(filtros).forEach(([k, v]) => { if (v !== '') params[k] = v })
    getAuditLog(params)
      .then((r) => setDatos(r.data.data ?? { content: [], totalElements: 0, totalPages: 0 }))
      .catch((err) => setError(err.response?.data?.message ?? 'No se pudo cargar la auditoría'))
      .finally(() => setCargando(false))
  }, [filtros, page, size, user?.tienda?.id])

  const poner = (k, v) => { setFiltros((f) => ({ ...f, [k]: v })); setPage(0) }
  const limpiar = () => { setFiltros({ desde: '', hasta: '', usuarioId: '', accion: '', q: '' }); setQ(''); setPage(0) }
  const hayFiltros = Object.values(filtros).some((v) => v !== '') || q !== ''

  // Acciones agrupadas por área para el selector.
  const porArea = useMemo(() => {
    const m = new Map(AREAS.map((a) => [a, []]))
    opciones.acciones.forEach((code) => { const [area, label] = infoAccion(code); (m.get(area) ?? m.get('Otras')).push([code, label]) })
    return [...m.entries()].filter(([, xs]) => xs.length).map(([a, xs]) => [a, xs.sort((x, y) => x[1].localeCompare(y[1]))])
  }, [opciones.acciones])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-gray-900">Auditoría</h1>
        <p className="text-sm text-gray-600 mt-0.5">
          Lo importante que pasa en <b>{user?.tienda?.name ?? 'la tienda'}</b>: quién lo hizo, cuándo, qué había antes y qué quedó.
        </p>
      </div>

      <section className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-[150px_150px_1fr_1.3fr_1.3fr_auto] items-end">
        <label className="text-xs font-bold text-gray-600">Desde
          <input type="date" className="input mt-1" value={filtros.desde} onChange={(e) => poner('desde', e.target.value)} />
        </label>
        <label className="text-xs font-bold text-gray-600">Hasta
          <input type="date" className="input mt-1" value={filtros.hasta} onChange={(e) => poner('hasta', e.target.value)} />
        </label>
        <label className="text-xs font-bold text-gray-600">Usuario
          <select className="input mt-1" value={filtros.usuarioId} onChange={(e) => poner('usuarioId', e.target.value)}>
            <option value="">Todos</option>
            {opciones.usuarios.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold text-gray-600">Acción
          <select className="input mt-1" value={filtros.accion} onChange={(e) => poner('accion', e.target.value)}>
            <option value="">Todas</option>
            {porArea.map(([area, xs]) => (
              <optgroup key={area} label={area}>
                {xs.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-xs font-bold text-gray-600">Buscar
          <input type="search" className="input mt-1" placeholder="Platillo, motivo, monto, usuario…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={!hayFiltros} onClick={limpiar}>Limpiar</button>
      </section>

      {error && <p className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3" role="alert">{error}</p>}

      <section className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Fecha', 'Usuario', 'Acción', 'Detalle', ''].map((h) => <th key={h} className="text-left px-4 py-3 font-medium text-gray-600">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {datos.content.map((a) => {
                const [area, label] = infoAccion(a.accion)
                const abiertoEste = abierto === a.id
                const tieneDetalle = a.valorAnterior || a.valorNuevo
                return [
                  <tr key={a.id} className="align-top">
                    <td className="px-4 py-3 whitespace-nowrap text-gray-700">{fechaHora(a.createdAt)}</td>
                    <td className="px-4 py-3 text-gray-900">{a.usuario?.name ?? 'Sistema'}</td>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-gray-900">{label}</span>
                      <span className="text-xs text-gray-500">{area}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 max-w-[360px]">
                      <span className="break-words">{a.motivo || `${a.entidad}${a.entidadId ? ` #${a.entidadId}` : ''}`}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {tieneDetalle && (
                        <button type="button" aria-expanded={abiertoEste}
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-purple-50 ${abiertoEste ? 'text-purple-700 bg-purple-50' : 'text-gray-500 hover:text-purple-700'}`}
                          title={abiertoEste ? 'Ocultar cambios' : 'Ver cambios'} aria-label={abiertoEste ? 'Ocultar cambios' : 'Ver cambios'}
                          onClick={() => setAbierto(abiertoEste ? null : a.id)}>
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                            {abiertoEste ? (
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                            ) : (
                              <>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              </>
                            )}
                          </svg>
                        </button>
                      )}
                    </td>
                  </tr>,
                  abiertoEste && (
                    <tr key={`${a.id}-d`} className="bg-gray-50">
                      <td colSpan={5} className="px-4 py-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="min-w-0"><p className="text-xs font-extrabold text-gray-600 mb-1">Antes</p><Valor texto={a.valorAnterior} /></div>
                          <div className="min-w-0"><p className="text-xs font-extrabold text-gray-600 mb-1">Después</p><Valor texto={a.valorNuevo} /></div>
                        </div>
                      </td>
                    </tr>
                  ),
                ]
              })}
              {!cargando && datos.content.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">{hayFiltros ? 'Nada con esos filtros.' : 'Todavía no hay movimientos registrados.'}</td></tr>
              )}
              {cargando && datos.content.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">Cargando…</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} size={size} totalElements={datos.totalElements} totalPages={datos.totalPages}
          count={datos.content.length} onPageChange={setPage} onSizeChange={(n) => { setSize(n); setPage(0) }} />
      </section>
    </div>
  )
}
