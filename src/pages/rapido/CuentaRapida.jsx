import { useRef, useState } from 'react'
import { numOrden } from '../../utils/numeroOrden'
import { Link } from 'react-router-dom'
import { createAccount, cancelAccount } from '../../api/cuentas'
import { createPayment, createPaymentMixto, nuevaLlavePago } from '../../api/pagos'
import { deliverAllItems } from '../../api/ordenes'
import { cobroAnticipado } from '../../utils/tipoPedido'
import { abrirCajon, imprimirRecibo } from '../../utils/printer'
import BotonesRecibo from '../../components/BotonesRecibo'
import PanelCobro from './PanelCobro'
import { puedeImprimirCuenta, quienImprimeTexto } from '../../utils/imprimeCuenta'
import { EstadoEstacion } from '../../components/PrintStation'
import { useNotify } from '../../context/NotifyContext'
import { useVolver } from '../../utils/navegacion'
import { useAuth } from '../../context/AuthContext'

const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)
const r2 = (n) => Math.round(Number(n) * 100) / 100
const EN_COCINA = ['PENDIENTE', 'PREPARANDO', 'LISTO', 'ENTREGADO_MESERO']



/** Pantalla final tras cobrar (la muestra OrdenRapida aunque la orden ya esté cerrada). */
export function CobroExitoso({ cobro }) {
  const { notify } = useNotify()
  const volver = useVolver()
  const destino = cobro.lugar ? '/takeaway' : '/tables'
  const [entregando, setEntregando] = useState(false)

  async function yaSeEntrego() {
    setEntregando(true)
    try {
      await deliverAllItems(cobro.ordenId)
      volver(destino)
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo marcar como entregado', 'error')
      setEntregando(false)
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white border border-[#E4E1DA] rounded-2xl p-6 text-center space-y-3">
      <p className="text-sm font-bold text-[#22603C]">
        Cobrado · {cobro.lugar ?? `${/^mesa\b/i.test(String(cobro.mesa)) ? cobro.mesa : `Mesa ${cobro.mesa}`}${cobro.porEntregar ? '' : ' liberada'}`}
      </p>
      <p className="text-3xl font-extrabold">{fmt(cobro.total)}</p>
      {cobro.cambio > 0 && <p className="text-2xl font-extrabold">Cambio: {fmt(cobro.cambio)}</p>}
      {cobro.porEntregar && <p className="text-sm text-gray-700">Falta entregar: cocina lo sigue viendo y la orden se cierra al entregarlo.</p>}
      {/* Los recibos de cada cuenta cobrada (por comensal o personalizada pueden ser varias). */}
      {(cobro.cuentaIds ?? [cobro.cuentaId]).length > 1 && (
        <div className="space-y-2 text-left">
          {(cobro.cuentaIds ?? []).map((id) => (
            <div key={id} className="space-y-1">
              <p className="text-xs font-bold text-gray-600">Cuenta C-{id}</p>
              <BotonesRecibo cuentaId={id} />
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2 justify-center pt-2">
        {(cobro.cuentaIds ?? [cobro.cuentaId]).length <= 1 && <BotonesRecibo cuentaId={cobro.cuentaId} />}
        {/* Regresa a donde venía (Mis mesas, Órdenes, Para llevar...). */}
        {cobro.porEntregar && (
          <button type="button" className="btn-secondary min-h-[44px]" disabled={entregando} onClick={yaSeEntrego}>{entregando ? '...' : 'Ya se entregó'}</button>
        )}
        <button type="button" className="btn-primary min-h-[44px]" onClick={() => volver(destino)}>Listo</button>
      </div>
    </div>
  )
}

/**
 * Modo rápido · cobro de la orden sin salir de aquí, con los mismos tipos de cuenta que la vista
 * detallada: Total, Por comensal o Personalizada (eliges productos y piezas). Cada cuenta se
 * cobra completa, con un método o mixto (una parte en efectivo y el resto con tarjeta o
 * transferencia). Lo que el sistema no tenga como entregado se marca solo al cobrar
 * (CuentaCreateRequest.marcarEntregados, queda en la auditoría); para llevar, comer aquí y
 * recoger se paga antes de recibir y cobrar no toca cocina.
 *
 * Cuentas que ya existen (las imprimió el mesero) se cobran tal cual. Si a la única cuenta sin
 * pagos le agregaron algo después (ej. el envío), al cobrar se cancela y se genera una total
 * con todo; si ya estaba pagada, solo se cobra lo nuevo en otra cuenta.
 */
export default function CuentaRapida({ order, cuentas, vistaDetallada, onCambio, onCobrada }) {
  const { notify } = useNotify()
  // Cobrar = sección CASH_CUTS (cajero/admin). El mesero imprime la cuenta y el cliente paga en caja.
  const { user, hasAction, isAdmin } = useAuth()
  const puedeCobrar = hasAction('CASH_CUTS', 'COBRAR')
  // Quién imprime la cuenta por pagar lo define el SUPER_ADMIN por tienda (ver utils/imprimeCuenta).
  const puedeImprimir = puedeImprimirCuenta(user, puedeCobrar, isAdmin)
  // Tope de propina de la tienda ("Datos de la tienda"), 50% por default; el backend lo vuelve a validar.
  const topePropina = Number(user?.tienda?.propinaMaxPorcentaje) || 50
  const [busy, setBusy] = useState(false)
  const [entregando, setEntregando] = useState(false)
  const [modo, setModo] = useState('TOTAL') // TOTAL | COMENSAL | PERSONALIZADA
  const [activo, setActivo] = useState(null) // qué cuenta se está cobrando (clave)
  const [seleccion, setSeleccion] = useState({}) // personalizada: { ordenDetalleId: piezas }
  // Cuentas cobradas en esta pantalla: al terminar se muestran todas con sus recibos.
  const cobradas = useRef([])
  const anticipado = cobroAnticipado(order)

  const vivos = (order.items ?? []).filter((i) => i.estado !== 'CANCELADO')
  const restante = (i) => Number(i.cantidad) - Number(i.cantidadFacturada || 0)
  const porCobrar = vivos.filter((i) => restante(i) > 0)
  const importe = (i, n) => r2((Number(i.subtotal) / Number(i.cantidad)) * n)
  // Lo que el sistema aún no tiene como entregado (cocina no siempre lo marca): al cobrar se
  // marca solo (CuentaCreateRequest.marcarEntregados, queda en la auditoría). Solo se avisa.
  const sinEntregar = porCobrar.filter((i) => !i.cargoExtra && EN_COCINA.includes(i.estado))
  const piezasSinEntregar = sinEntregar.reduce((n, i) => n + restante(i), 0)
  const pendientes = cuentas.filter((c) => c.estado === 'PENDIENTE')
  const pagadoDe = (c) => r2(Number(c.totalPagado || 0))
  const faltaDe = (c) => r2(Number(c.total) - pagadoDe(c))
  // La única cuenta pendiente, sin pagos, y después le agregaron productos: se rehace con todo.
  const rehacer = pendientes.length === 1 && pagadoDe(pendientes[0]) === 0 && porCobrar.length > 0 ? pendientes[0] : null
  // Cuentas que se cobran tal cual (la que se rehace no: va dentro de la cuenta total nueva).
  const existentes = pendientes.filter((c) => c !== rehacer)
  const folio = (c) => c.ticketFolio ?? `#${c.id}`
  const etiquetaCuenta = (c) => (c.tipo === 'POR_COMENSAL' ? `Comensal ${c.comensal?.numero ?? ''}`.trim() : c.tipo === 'PERSONALIZADA' ? 'Personalizada' : 'Total')
  const lugar = order.mesa ? null : `Pedido #${numOrden(order)}${order.clienteNombre ? ` · ${order.clienteNombre}` : ''}`
  const liberaMesa = order.mesa && !anticipado

  // Por comensal: una cuenta por comensal con productos propios; lo que no es de nadie va aparte.
  const comensales = (order.comensales ?? [])
    .map((c) => ({ ...c, items: porCobrar.filter((i) => i.comensal?.id === c.id) }))
    .filter((c) => c.items.length > 0)
  const compartidos = porCobrar.filter((i) => !i.comensal)
  const hayComensales = comensales.length > 0

  // Lo que queda por cobrar en total (para saber si este cobro es el último).
  const faltaTodo = existentes.length + porCobrar.length

  /** Genera (si hace falta) la cuenta, registra sus pagos y avisa; `cubre` = cuántas "cosas" deja cobradas. */
  async function cobrarCuenta({ crear, cuentaExistente, cancelarAntes, cobro, terminaTodo }) {
    setBusy(true)
    let cuenta = cuentaExistente
    try {
      // Se agregó algo a una cuenta sin pagos: se cancela y la nueva sale con todo.
      if (cancelarAntes) await cancelAccount(cancelarAntes.id, 'Se agregaron productos después: se generó otra cuenta con todo al cobrar')
      if (!cuenta) {
        const r = await createAccount(order.id, { ...crear, marcarEntregados: !anticipado })
        cuenta = r.data.data
      }
      const pagos = cobro.pagos.map((p, k) => ({
        metodo: p.metodo,
        monto: p.monto,
        recibido: p.metodo === 'CASH' ? p.recibido : undefined,
        referencia: p.referencia,
        idempotencyKey: nuevaLlavePago(),
        // La propina va en el primer pago de la cuenta.
        propinaPorcentaje: k === 0 ? cobro.propinaPorcentaje : undefined,
        propinaMonto: k === 0 ? cobro.propinaMonto : undefined,
      }))
      // Mixto: los dos pagos juntos cubren toda la cuenta; se registran juntos o ninguno.
      if (pagos.length > 1) await createPaymentMixto(cuenta.id, pagos)
      else await createPayment(cuenta.id, pagos[0])
      // Ya no se imprime al cobrar: solo se abre el cajón si hubo efectivo.
      if (cobro.pagos.some((p) => p.metodo === 'CASH')) {
        abrirCajon(cuenta.id).catch((err) => notify(err.message ?? 'No se pudo abrir el cajón', 'error'))
      }
      cobradas.current = [...cobradas.current, { id: cuenta.id, total: cobro.total }]
      setActivo(null)
      setSeleccion({})
      if (terminaTodo) {
        onCobrada?.({
          cuentaId: cuenta.id, cuentaIds: cobradas.current.map((c) => c.id), ordenId: order.id, mesa: order.mesa?.numero,
          porEntregar: anticipado && vivos.some((i) => !i.cargoExtra && i.estado !== 'ENTREGADO'),
          total: r2(cobradas.current.reduce((s, c) => s + c.total, 0)), lugar, cambio: cobro.cambio,
        })
      } else {
        notify(`Cuenta ${folio(cuenta)} cobrada${cobro.cambio > 0 ? ` · cambio ${fmt(cobro.cambio)}` : ''}`, 'success')
        onCambio?.()
      }
    } catch (err) {
      const msg = err.response?.data?.message ?? 'No se pudo cobrar'
      notify(cuenta && !cuentaExistente ? `${msg}. La cuenta ${folio(cuenta)} quedó generada: cóbrala aquí mismo.` : msg, 'error')
      onCambio?.()
    } finally { setBusy(false) }
  }

  async function soloImprimir() {
    setBusy(true)
    try {
      const r = await createAccount(order.id, { tipo: 'TOTAL', marcarEntregados: !anticipado })
      if (puedeImprimir) {
        await imprimirRecibo(r.data.data.id, 'CLIENTE')
        notify('Recibo del cliente impreso: entrégaselo para que pague en caja', 'success')
      } else {
        notify(`Cuenta generada: ${quienImprimeTexto(user)} la imprime y cobra en caja`, 'success')
      }
      onCambio?.()
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo generar la cuenta', 'error')
    } finally { setBusy(false) }
  }

  if (order.pagadoAt && pendientes.length === 0 && porCobrar.length === 0) {
    return (
      <div className="bg-white border border-[#E4E1DA] rounded-2xl p-5 space-y-3">
        <p className="font-extrabold text-[#22603C]">Pagado · falta entregar</p>
        <p className="text-sm text-gray-700">Cocina lo sigue viendo. La orden se cierra al entregarlo.</p>
        <button type="button" className="btn-primary w-full min-h-[48px]" disabled={entregando} onClick={async () => {
          setEntregando(true)
          try { await deliverAllItems(order.id); onCambio?.() }
          catch (err) { notify(err.response?.data?.message ?? 'No se pudo marcar como entregado', 'error') }
          finally { setEntregando(false) }
        }}>{entregando ? '...' : 'Ya se entregó'}</button>
      </div>
    )
  }
  if (pendientes.length === 0 && porCobrar.length === 0) {
    return <p className="bg-white border border-[#E4E1DA] rounded-2xl p-5 text-sm text-gray-700">No hay nada por cobrar todavía.</p>
  }

  // ── Mesero (no cobra): genera e imprime la cuenta; el cliente paga en caja ────────────────
  if (!puedeCobrar) {
    const cuentaLista = pendientes.length === 1 && porCobrar.length === 0 ? pendientes[0] : null
    const subtotal = r2(porCobrar.reduce((s, i) => s + importe(i, restante(i)), 0))
    if (pendientes.length > 0 && !cuentaLista) {
      return (
        <div className="bg-white border border-[#E4E1DA] rounded-2xl p-5 space-y-3 text-sm text-gray-700">
          <p>Esta orden ya tiene {pendientes.length === 1 ? `la cuenta ${folio(pendientes[0])}` : `${pendientes.length} cuentas`} generada{pendientes.length === 1 ? '' : 's'}{porCobrar.length ? ' y productos que no están en ella' : ''}: se cobra en caja.</p>
          {puedeImprimir && pendientes.map((c) => (
            <div key={c.id} className="space-y-1.5">
              <p className="font-bold">{folio(c)} · {etiquetaCuenta(c)} · {fmt(faltaDe(c))}</p>
              <BotonesRecibo cuentaId={c.id} />
            </div>
          ))}
        </div>
      )
    }
    return (
      <div className="space-y-3">
        {sinEntregar.length > 0 && !cuentaLista && (
          <p className="rounded-2xl bg-[#F1EFEA] px-4 py-3 text-sm text-gray-700">
            {piezasSinEntregar} platillo{piezasSinEntregar === 1 ? '' : 's'} sin marcar como entregado{piezasSinEntregar === 1 ? '' : 's'}: {anticipado ? 'cocina los sigue viendo.' : 'al generar la cuenta se marcan solos.'}
          </p>
        )}
        <section className="bg-white border border-[#E4E1DA] rounded-2xl p-4 space-y-2 text-sm">
          {cuentaLista ? (
            <p className="text-gray-700">Cuenta {folio(cuentaLista)} generada · el cliente paga en caja.</p>
          ) : porCobrar.map((i) => (
            <div key={i.id} className="flex justify-between gap-3"><span>{restante(i)} × {i.productoNombre}</span><span className="font-bold">{fmt(importe(i, restante(i)))}</span></div>
          ))}
          <div className="border-t border-[#ECE9E2] pt-2.5 flex justify-between items-baseline">
            <span className="font-extrabold">Total</span><span className="text-2xl font-extrabold">{fmt(cuentaLista ? faltaDe(cuentaLista) : subtotal)}</span>
          </div>
        </section>
        <p className="rounded-2xl bg-[#E6EDF8] px-4 py-3 text-sm text-[#1E4585]">
          {puedeImprimir
            ? <>Se imprime el <b>recibo del cliente</b>; con él paga en caja (la propina se agrega al pagar). El del negocio sale con su botón.</>
            : <>En esta tienda <b>{quienImprimeTexto(user)}</b> imprime la cuenta y cobra en caja; tú solo la generas.</>}
        </p>
        {cuentaLista
          ? puedeImprimir && <BotonesRecibo cuentaId={cuentaLista.id} grande />
          : (
            <button type="button" disabled={busy} onClick={soloImprimir}
              className="w-full min-h-[56px] rounded-2xl bg-gray-900 text-white text-base font-extrabold disabled:opacity-50">
              {busy ? 'Generando…' : `${puedeImprimir ? 'Imprimir' : 'Generar'} cuenta ${fmt(subtotal)}`}
            </button>
          )}
        {!cuentaLista && (
          <Link to={vistaDetallada} className="block text-center min-h-[40px] text-sm font-bold text-purple-700 hover:underline">Dividir la cuenta (vista detallada)</Link>
        )}
      </div>
    )
  }

  // ── Cajero / admin: cobra todo aquí ───────────────────────────────────────────────────────
  const fila = 'flex justify-between gap-3 text-sm'
  const tarjeta = 'bg-white border border-[#E4E1DA] rounded-2xl p-4 space-y-2.5'
  const caja = (on) => `rounded-xl p-3 space-y-2 ${on ? 'border-2 border-purple-600' : 'border border-[#E4E1DA]'}`
  const botonCobrar = (clave, monto) => (
    <button type="button" disabled={busy} onClick={() => setActivo(clave)} className="btn-secondary w-full min-h-[44px]">Cobrar {fmt(monto)}</button>
  )

  // Total: todo lo que falta (más la cuenta que se rehace, si la hay).
  const totalNuevo = r2(porCobrar.reduce((s, i) => s + importe(i, restante(i)), 0) + (rehacer ? Number(rehacer.total) : 0))
  // Personalizada: lo elegido.
  const elegidos = porCobrar.filter((i) => (seleccion[i.id] ?? 0) > 0)
  const totalElegido = r2(elegidos.reduce((s, i) => s + importe(i, seleccion[i.id]), 0))
  const piezasElegidas = elegidos.reduce((s, i) => s + seleccion[i.id], 0)
  const piezasPorCobrar = porCobrar.reduce((s, i) => s + restante(i), 0)

  return (
    <div className="space-y-3">
      <EstadoEstacion />
      {sinEntregar.length > 0 && (
        <p className="rounded-2xl bg-[#F1EFEA] px-4 py-3 text-sm text-gray-700">
          {piezasSinEntregar} platillo{piezasSinEntregar === 1 ? '' : 's'} sin marcar como entregado{piezasSinEntregar === 1 ? '' : 's'}
          ({[...new Set(sinEntregar.map((i) => i.productoNombre))].join(', ')}): {anticipado ? 'cocina los sigue viendo; la orden se cierra al entregarlos.' : 'al cobrar se marcan solos.'}
        </p>
      )}
      <p className="text-sm text-gray-700">Atendió: <b>{order.mesero?.name ?? 'sin mesero'}</b></p>

      {rehacer && (
        <div className="rounded-2xl border border-[#E2B76B] bg-[#FBF0DC] px-4 py-3 text-sm text-[#6B4100] space-y-1">
          <p className="font-bold">La cuenta impresa ({folio(rehacer)}) decía {fmt(rehacer.total)}, pero después se agregó {[...new Set(porCobrar.map((i) => i.productoNombre))].join(', ')} ({fmt(r2(totalNuevo - Number(rehacer.total)))}).</p>
          <p>Ahora se cobra {fmt(totalNuevo)} con todo. Si el cliente necesita su recibo actualizado, imprímelo de nuevo al cobrar.</p>
        </div>
      )}

      {existentes.length > 0 && (
        <section className={tarjeta}>
          <h3 className="text-sm font-extrabold text-gray-600">Cuentas ya generadas</h3>
          {existentes.map((c) => {
            const clave = `c${c.id}`
            const abierta = activo === clave
            return (
              <div key={c.id} className={caja(abierta)}>
                <div className={fila}>
                  <span className="font-bold">{folio(c)} · {etiquetaCuenta(c)}</span>
                  <span className="font-extrabold">{fmt(faltaDe(c))}</span>
                </div>
                {pagadoDe(c) > 0 && <p className="text-xs text-gray-600">Ya tiene pagado {fmt(pagadoDe(c))} de {fmt(c.total)}: falta {fmt(faltaDe(c))}.</p>}
                {puedeImprimir && <BotonesRecibo cuentaId={c.id} />}
                {abierta
                  ? <PanelCobro key={clave} monto={faltaDe(c)} conPropina={pagadoDe(c) === 0} topePropina={topePropina} busy={busy}
                      etiqueta={faltaTodo === 1 && liberaMesa ? ' y liberar mesa' : ''}
                      onCobrar={(cobro) => cobrarCuenta({ cuentaExistente: c, cobro, terminaTodo: faltaTodo === 1 })} />
                  : botonCobrar(clave, faltaDe(c))}
              </div>
            )
          })}
        </section>
      )}

      {porCobrar.length > 0 && (
        <>
          <section className={tarjeta}>
            <h3 className="text-sm font-extrabold text-gray-600">{existentes.length ? 'Lo que falta: ¿cómo pagan?' : '¿Cómo pagan?'}</h3>
            <div className="grid grid-cols-3 gap-2">
              {[['TOTAL', 'Total'], ['COMENSAL', 'Por comensal'], ['PERSONALIZADA', 'Personalizada']].map(([k, label]) => {
                const deshabilitado = (rehacer && k !== 'TOTAL') || (k === 'COMENSAL' && !hayComensales)
                return (
                  <button key={k} type="button" aria-pressed={modo === k} disabled={deshabilitado}
                    onClick={() => { setModo(k); setActivo(null); setSeleccion({}) }}
                    className={`min-h-[48px] rounded-xl text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed ${modo === k ? 'border-2 border-purple-600 bg-purple-50 text-purple-800 font-extrabold' : 'border border-[#D9D5CC] bg-white text-gray-700'}`}>
                    {label}
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-gray-600">
              {rehacer ? 'Se cobra todo junto en una cuenta nueva.'
                : modo === 'TOTAL' ? 'Una sola cuenta con todo lo que falta.'
                  : modo === 'COMENSAL' ? `Una cuenta por comensal${compartidos.length ? '; lo que no es de nadie (como el envío) va en su propia cuenta' : ''}.`
                    : 'Elige qué productos y cuántas piezas van en esta cuenta; lo demás queda para la siguiente.'}
              {!hayComensales && !rehacer && ' Por comensal: esta orden no tiene productos asignados a comensales.'}
            </p>
          </section>

          {(modo === 'TOTAL' || rehacer) && (
            <section className={tarjeta}>
              {rehacer && <div className={fila}><span>Cuenta {folio(rehacer)} (ya impresa)</span><span className="font-bold">{fmt(rehacer.total)}</span></div>}
              {porCobrar.map((i) => (
                <div key={i.id} className={fila}><span>{restante(i)} × {i.productoNombre}</span><span className="font-bold">{fmt(importe(i, restante(i)))}</span></div>
              ))}
              <PanelCobro key={`total-${rehacer?.id ?? 0}-${porCobrar.length}`} monto={totalNuevo} topePropina={topePropina} busy={busy}
                etiqueta={existentes.length === 0 && liberaMesa ? ' y liberar mesa' : ''}
                onCobrar={(cobro) => cobrarCuenta({ crear: { tipo: 'TOTAL' }, cancelarAntes: rehacer, cobro, terminaTodo: existentes.length === 0 })} />
              {!rehacer && existentes.length === 0 && puedeImprimir && (
                <button type="button" disabled={busy} onClick={soloImprimir}
                  className="block mx-auto min-h-[40px] text-sm font-bold text-purple-700 hover:underline disabled:opacity-50">
                  Solo imprimir la cuenta
                </button>
              )}
            </section>
          )}

          {modo === 'COMENSAL' && !rehacer && (
            <section className={tarjeta}>
              <h3 className="text-sm font-extrabold text-gray-600">Cuentas por cobrar</h3>
              {[...comensales.map((c) => ({
                clave: `com${c.id}`, titulo: `Comensal ${c.numero}${c.nombre ? ` · ${c.nombre}` : ''}`, items: c.items,
                crear: { tipo: 'POR_COMENSAL', comensalId: c.id },
              })), ...(compartidos.length ? [{
                clave: 'compartido', titulo: 'Lo compartido (sin comensal)', items: compartidos,
                crear: { tipo: 'PERSONALIZADA', items: compartidos.map((i) => ({ ordenDetalleId: i.id, cantidad: restante(i) })) },
              }] : [])].map((b, _, todas) => {
                const monto = r2(b.items.reduce((s, i) => s + importe(i, restante(i)), 0))
                const abierta = activo === b.clave
                const ultima = existentes.length === 0 && todas.length === 1
                return (
                  <div key={b.clave} className={caja(abierta)}>
                    <div className={fila}><span className="font-bold">{b.titulo}</span><span className="font-extrabold">{fmt(monto)}</span></div>
                    <p className="text-xs text-gray-600">{b.items.map((i) => `${restante(i)} × ${i.productoNombre}`).join(' · ')}</p>
                    {abierta
                      ? <PanelCobro key={b.clave} monto={monto} topePropina={topePropina} busy={busy}
                          etiqueta={ultima && liberaMesa ? ' y liberar mesa' : ''}
                          onCobrar={(cobro) => cobrarCuenta({ crear: b.crear, cobro, terminaTodo: ultima })} />
                      : botonCobrar(b.clave, monto)}
                  </div>
                )
              })}
            </section>
          )}

          {modo === 'PERSONALIZADA' && !rehacer && (
            <section className={tarjeta}>
              <h3 className="text-sm font-extrabold text-gray-600">¿Qué va en esta cuenta?</h3>
              {porCobrar.map((i) => {
                const n = seleccion[i.id] ?? 0
                const max = restante(i)
                const poner = (v) => setSeleccion((s) => ({ ...s, [i.id]: Math.max(0, Math.min(max, v)) }))
                return (
                  <div key={i.id} className="flex items-center gap-3">
                    <span className="flex-1 min-w-0 text-sm">
                      <span className="font-bold">{i.productoNombre}</span>
                      <span className="block text-xs text-gray-600">{fmt(importe(i, 1))} c/u · faltan {max}{i.comensal ? ` · Comensal ${i.comensal.numero}` : ''}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <button type="button" aria-label={`Quitar una pieza de ${i.productoNombre}`} disabled={n <= 0} onClick={() => poner(n - 1)}
                        className="w-11 h-11 rounded-full border border-[#D9D5CC] bg-white text-xl font-extrabold disabled:opacity-40">−</button>
                      <span className="w-6 text-center font-extrabold" aria-live="polite">{n}</span>
                      <button type="button" aria-label={`Agregar una pieza de ${i.productoNombre}`} disabled={n >= max} onClick={() => poner(n + 1)}
                        className="w-11 h-11 rounded-full bg-purple-600 text-white text-xl font-extrabold disabled:opacity-40">+</button>
                    </span>
                  </div>
                )
              })}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="min-h-[40px] text-sm font-bold text-purple-700 hover:underline"
                  onClick={() => setSeleccion(Object.fromEntries(porCobrar.map((i) => [i.id, restante(i)])))}>Elegir todo lo que falta</button>
                <span className="text-sm font-extrabold">Seleccionado: {fmt(totalElegido)}</span>
              </div>
              {totalElegido > 0
                ? <PanelCobro key={`pers-${JSON.stringify(seleccion)}`} monto={totalElegido} topePropina={topePropina} busy={busy}
                    etiqueta={existentes.length === 0 && piezasElegidas === piezasPorCobrar && liberaMesa ? ' y liberar mesa' : ''}
                    onCobrar={(cobro) => cobrarCuenta({
                      crear: { tipo: 'PERSONALIZADA', items: elegidos.map((i) => ({ ordenDetalleId: i.id, cantidad: seleccion[i.id] })) },
                      cobro, terminaTodo: existentes.length === 0 && piezasElegidas === piezasPorCobrar,
                    })} />
                : <p className="text-sm text-gray-600 text-center">Elige al menos una pieza para cobrar.</p>}
            </section>
          )}
        </>
      )}
    </div>
  )
}
