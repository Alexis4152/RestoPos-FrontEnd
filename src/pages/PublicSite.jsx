import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { numOrden } from '../utils/numeroOrden'
import { useParams, useSearchParams } from 'react-router-dom'
import { getPublicTienda, getPublicMenu, getPublicMesas, createPublicPedido, getPublicPedido, uploadComprobantePedido, uploadComprobanteCliente, getClienteMe, logoutCliente, verificarCorreoCliente, reenviarVerificacionCliente, preordenarReservacion, getReservacion, getMisReservaciones } from '../api/publicSite'
import { useAuth } from '../context/AuthContext'
import { AuthScreen, MisPedidos, PerfilCliente, RestablecerScreen, esRepartidorDe } from './publicSite/Account'
import Deliveries from './Deliveries'
import OpinionesPublicas from './publicSite/OpinionesPublicas'
import ArcoCliente from './publicSite/ArcoCliente'
import { getMyArcoRequests } from '../api/arco'
import PublicFooter from '../components/PublicFooter'
import ComprobanteTransferencia, { puedeSubirComprobante } from './publicSite/ComprobanteTransferencia'
import Reservaciones, { leerCodigosReserva, guardarCodigosReserva, ModalNuevaReserva } from './publicSite/Reservaciones'
import { usePublicLiveRefresh, publicStreamBase } from '../utils/liveEvents'
import { applyTiendaBrand } from '../utils/theme'
import GruposModificadores, { agruparMods, cambiarSel, elegidasDe } from '../components/GruposModificadores'
import defaultLogo from '../assets/logo.png'
import { resolveMediaUrl } from '../utils/media'
import CamposDireccion, { validarDireccion, direccionPayload } from '../components/CamposDireccion'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useModo, usarModoEnPaginaWeb } from '../utils/themeMode'

import ModalCloseButton from '../components/ModalCloseButton'
const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n ?? 0))

const PAGO_LABEL = { EFECTIVO: '💵 Efectivo', TARJETA: '💳 Tarjeta', TRANSFERENCIA: '🏦 Transferencia' }
const PAGO_HINT = {
  EFECTIVO: 'Pagas al recibir o al recoger tu pedido.',
  TARJETA: 'Pagas con tarjeta al recibir o al recoger (terminal).',
  TRANSFERENCIA: 'Transfiere a la cuenta de abajo y sube la foto de tu comprobante aquí o después en el seguimiento.',
}
const MESA_STYLE = {
  LIBRE: 'bg-green-50 border-green-300 text-green-800',
  OCUPADA: 'bg-red-50 border-red-300 text-red-800',
  RESERVADA: 'bg-yellow-50 border-yellow-300 text-yellow-800',
}
const MESA_LABEL = { LIBRE: 'Libre', OCUPADA: 'Ocupada', RESERVADA: 'Reservada' }
const STEPS = [
  { key: 'RECIBIDO', label: 'Recibido', hint: 'Esperando que el restaurante confirme tu pedido.' },
  { key: 'ACEPTADO', label: 'En preparación', hint: '¡Confirmado! Ya lo estamos preparando.' },
  { key: 'LISTO', label: 'Listo', hint: 'Tu pedido está listo.', labelRecoger: 'Listo para recoger', hintRecoger: '¡Ya puedes pasar por él!' },
  { key: 'EN_CAMINO', label: 'En camino', hint: 'El repartidor ya va hacia tu domicilio.', soloDomicilio: true },
  { key: 'ENTREGADO', label: 'Entregado', hint: '¡Gracias por tu compra!' },
]

// Persistencia del carrito y de los pedidos en seguimiento por tienda: si el cliente recarga
// la página no pierde lo que llevaba ni el seguimiento de sus pedidos.
const storageKey = (slug, what) => `restopos_web_${slug}_${what}`
function loadJson(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
function saveJson(key, value) {
  try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)) } catch { /* sin storage */ }
}

/** Precio unitario de una línea del carrito: base + extras elegidos. */
const lineUnit = (line) => Number(line.precio) + line.mods.reduce((s, m) => s + Number(m.precioExtra), 0)

/**
 * Página web pública de una tienda (`/sitio/:slug`), sin login y sin el diseño del punto de
 * venta: portada con datos de la tienda, menú con carrito para pedir para recoger o a
 * domicilio (eligiendo forma de pago), mesas libres/ocupadas en vivo y el seguimiento del
 * pedido ya enviado. Todo lo que muestra (y si se muestra) lo configura el admin en
 * "Configuración → Página web". El pedido llega al personal como "por aceptar".
 *
 * Acceso (misma lógica que el login del punto de venta): al entrar se pide iniciar sesión,
 * registrarse o continuar como invitado. Un cliente registrado ve su historial y califica sus
 * pedidos; un repartidor de la tienda ve aquí su pantalla de Entregas (ver Account.jsx).
 */
export default function PublicSite() {
  const { slug } = useParams()
  const [tienda, setTienda] = useState(null)
  const [menu, setMenu] = useState([])
  const [zonas, setZonas] = useState([])
  const [notFound, setNotFound] = useState(false)
  const [tab, setTab] = useState('menu')
  const [activeCat, setActiveCat] = useState(null)
  // Alto real de la barra superior (cambia con las pestañas del celular, el nombre, etc.): la
  // barra de categorías se pega justo debajo y las secciones se detienen debajo de ambas.
  const [altoHeader, setAltoHeader] = useState(64)
  const observaHeader = useRef(null)
  const headerRef = useCallback((el) => {
    observaHeader.current?.disconnect()
    observaHeader.current = null
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setAltoHeader(el.offsetHeight))
    ro.observe(el)
    observaHeader.current = ro
  }, [])
  const [search, setSearch] = useState('')

  const [cart, setCart] = useState(() => loadJson(storageKey(slug, 'cart'), []))
  const [cartOpen, setCartOpen] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const [customize, setCustomize] = useState(null) // producto en personalización
  const [avisoCarrito, setAvisoCarrito] = useState(null) // lo que no se pudo agregar al "volver a pedir"
  // Ordenando para una reservación ({ token, fechaHora, personas }): el carrito se manda como
  // pedido anticipado (entra a cocina cuando llegan) en vez de pedido para recoger/domicilio.
  const [paraReserva, setParaReserva] = useState(null)
  // Reservaciones a las que todavía se puede ordenar (de este navegador o de la cuenta): al
  // agregar el primer platillo se pregunta si el pedido es para una de ellas o para ahora.
  const [reservasActivas, setReservasActivas] = useState([])
  const [preguntaReserva, setPreguntaReserva] = useState(false)
  const yaPregunto = useRef(false)
  const [reservarMesa, setReservarMesa] = useState(null) // mesa tocada en "Mesas" → formulario
  const [reservaCreada, setReservaCreada] = useState(null)

  // Acceso: cliente registrado ({ token, cliente }), invitado, o repartidor (sesión del
  // personal, ver esRepartidorDe). Sin ninguno se muestra la pantalla de acceso.
  const { user: staffUser, logout: staffLogout } = useAuth()
  const [clienteSesion, setClienteSesion] = useState(() => loadJson(storageKey(slug, 'cliente'), null))
  const [invitado, setInvitado] = useState(() => loadJson(storageKey(slug, 'invitado'), false))
  const [showAuth, setShowAuth] = useState(false)

  // Enlaces que llegan por correo: ?verificar=código (confirmar correo) y ?restablecer=código
  // (nueva contraseña). Se leen al abrir la página y se quitan de la URL al usarse.
  const [searchParams, setSearchParams] = useSearchParams()
  const tokenRestablecer = searchParams.get('restablecer')
  const [avisoCorreo, setAvisoCorreo] = useState(null) // { ok, texto }
  const [reenviando, setReenviando] = useState(false)
  useEffect(() => {
    const t = searchParams.get('verificar')
    if (!t) return
    verificarCorreoCliente(slug, t)
      .then((r) => {
        setAvisoCorreo({ ok: true, texto: '¡Listo! Tu correo quedó confirmado. Ya puedes hacer pedidos con tu cuenta.' })
        setClienteSesion((s) => (s && s.cliente?.id === r.data.data.id ? { ...s, cliente: r.data.data } : s))
      })
      .catch((err) => setAvisoCorreo({ ok: false, texto: err.response?.data?.message ?? 'No se pudo confirmar tu correo' }))
      .finally(() => { searchParams.delete('verificar'); setSearchParams(searchParams, { replace: true }) })
  }, [])
  async function reenviarCorreo() {
    setReenviando(true)
    try {
      const r = await reenviarVerificacionCliente(slug, clienteSesion.token)
      setAvisoCorreo({ ok: true, texto: r.data.message ?? 'Te enviamos de nuevo el correo de confirmación' })
    } catch (err) {
      setAvisoCorreo({ ok: false, texto: err.response?.data?.message ?? 'No se pudo reenviar el correo' })
    } finally { setReenviando(false) }
  }
  useEffect(() => {
    const t = searchParams.get('reservacion')
    if (!t) return
    guardarCodigosReserva(slug, [...leerCodigosReserva(slug), t])
    // Sin sesión entra como invitado para ver su reservación directo (sin pasar por el acceso).
    if (!clienteSesion) setInvitado(true)
    setTab('reservar')
    searchParams.delete('reservacion'); setSearchParams(searchParams, { replace: true })
  }, [])
  // QR de opiniones (?ver=opiniones) y del menú impreso (?ver=menu): abren la pestaña directo,
  // sin pasar por el acceso (entra como invitado; puede iniciar sesión después desde "Cuenta").
  useEffect(() => {
    const ver = searchParams.get('ver')
    if (ver !== 'opiniones' && ver !== 'menu') return
    if (!clienteSesion) setInvitado(true)
    setTab(ver)
    searchParams.delete('ver'); setSearchParams(searchParams, { replace: true })
  }, [])
  const [menuCuenta, setMenuCuenta] = useState(false)
  // El repartidor ve "Mis solicitudes ARCO" (las de su cuenta del personal) solo si ya hizo alguna.
  const [repartidorTieneArco, setRepartidorTieneArco] = useState(false)
  useEffect(() => {
    if (!staffUser || staffUser.role === 'SUPER_ADMIN') { setRepartidorTieneArco(false); return }
    getMyArcoRequests().then((r) => setRepartidorTieneArco((r.data.data ?? []).length > 0)).catch(() => {})
  }, [staffUser?.id])

  // Pedidos en seguimiento ([{ id, token }]): cada uno se queda hasta que se entrega o se
  // rechaza Y el cliente cierra su seguimiento — hacer otro pedido no borra los anteriores.
  // `token` es el código de seguimiento aleatorio que dio el backend al crear el pedido: solo
  // quien lo tiene (este navegador) puede ver el pedido. Entradas viejas sin token se descartan.
  const [pedidos, setPedidos] = useState(() => {
    const list = loadJson(storageKey(slug, 'pedidos'), [])
    return Array.isArray(list) ? list.filter((p) => p && p.token) : []
  })
  const [statuses, setStatuses] = useState({}) // { [id]: status }
  // Copia en ref para que el polling sepa cuáles ya terminaron sin reiniciarse con cada respuesta.
  const statusesRef = useRef(statuses)
  statusesRef.current = statuses

  useEffect(() => {
    getPublicTienda(slug)
      .then((r) => {
        const t = r.data.data
        setTienda(t)
        applyTiendaBrand(t.primaryColor)
        document.title = t.nombre
      })
      .catch(() => setNotFound(true))
    getPublicMenu(slug).then((r) => setMenu(r.data.data ?? [])).catch(() => setMenu([]))
  }, [slug])

  // Mesas en vivo (solo si la tienda las muestra): se refrescan cada 30 s.
  useEffect(() => {
    if (!tienda?.mostrarMesas) return
    const load = () => getPublicMesas(slug).then((r) => setZonas(r.data.data ?? [])).catch(() => {})
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [slug, tienda?.mostrarMesas])

  useEffect(() => { saveJson(storageKey(slug, 'cart'), cart) }, [slug, cart])
  useEffect(() => { saveJson(storageKey(slug, 'cliente'), clienteSesion) }, [slug, clienteSesion])
  useEffect(() => { saveJson(storageKey(slug, 'invitado'), invitado || null) }, [slug, invitado])

  // Al abrir la página con una sesión de cliente guardada, se confirma con el servidor (y se
  // refrescan sus datos); si ya venció, se borra y vuelve a pedir acceso.
  useEffect(() => {
    if (!clienteSesion?.token) return
    getClienteMe(slug, clienteSesion.token)
      .then((r) => setClienteSesion((s) => (s ? { ...s, cliente: r.data.data } : s)))
      .catch((err) => { if (err.response?.status === 401) setClienteSesion(null) })
  }, [slug])

  // El login/logout del personal reaplica su propio color: se vuelve a poner el de la tienda.
  useEffect(() => { if (tienda) applyTiendaBrand(tienda.primaryColor) }, [staffUser, tienda])
  useEffect(() => {
    saveJson(storageKey(slug, 'pedidos'), pedidos)
    saveJson(storageKey(slug, 'pedido'), null)
  }, [slug, pedidos])

  // Seguimiento: consulta cada 10 s los pedidos que todavía no terminan (entregado/rechazado).
  // Uno que el servidor ya no reconoce (400) se quita de la lista. Carga inicial aquí; los
  // cambios después llegan en tiempo real (ver <SeguimientoEnVivo> más abajo).
  function cargarPedido(p) {
    getPublicPedido(slug, p.token)
      .then((r) => setStatuses((st) => ({ ...st, [p.id]: r.data.data })))
      .catch((err) => { if (err.response?.status === 400) setPedidos((list) => list.filter((x) => x.id !== p.id)) })
  }
  useEffect(() => {
    pedidos.forEach((p) => {
      const actual = statusesRef.current[p.id]?.estado
      if (actual !== 'ENTREGADO' && actual !== 'RECHAZADO') cargarPedido(p)
    })
  }, [slug, pedidos])

  const cerrarSeguimiento = (id) => setPedidos((list) => list.filter((x) => x.id !== id))
  const pedidosActivos = pedidos.filter((p) => !['ENTREGADO', 'RECHAZADO'].includes(statuses[p.id]?.estado)).length

  const cartCount = cart.reduce((s, l) => s + l.cantidad, 0)
  const cartTotal = cart.reduce((s, l) => s + lineUnit(l) * l.cantidad, 0)

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return menu
    return menu
      .map((c) => ({ ...c, productos: c.productos.filter((p) => `${p.nombre} ${p.descripcion ?? ''}`.toLowerCase().includes(q)) }))
      .filter((c) => c.productos.length > 0)
  }, [menu, search])

  function cargarReservasActivas() {
    const token = clienteSesion?.token
    const porCodigo = leerCodigosReserva(slug).map((t) => getReservacion(slug, t).then((r) => r.data.data).catch(() => null))
    const deCuenta = token ? getMisReservaciones(slug, token).then((r) => r.data.data ?? []).catch(() => []) : Promise.resolve([])
    Promise.all([Promise.all(porCodigo), deCuenta]).then(([a, b]) => {
      const m = new Map()
      ;[...a.filter(Boolean), ...b].forEach((r) => { if (r.puedeOrdenar) m.set(r.token, r) })
      setReservasActivas([...m.values()].sort((x, y) => x.fechaHora.localeCompare(y.fechaHora)))
    })
  }
  useEffect(() => { if (tienda?.reservaciones) cargarReservasActivas() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [slug, tienda?.reservaciones, clienteSesion?.token, tab])

  function addToCart(producto, mods = [], nota = '', cantidad = 1) {
    // Primer platillo y hay reservación a la que se puede ordenar: ¿para la reservación o para ahora?
    if (cart.length === 0 && !paraReserva && reservasActivas.length > 0 && !yaPregunto.current) {
      yaPregunto.current = true
      const soloReserva = !(tienda?.recoger || tienda?.domicilio)
      if (soloReserva && reservasActivas.length === 1) {
        const r = reservasActivas[0]
        setParaReserva({ token: r.token, fechaHora: r.fechaHora, personas: r.personas })
      } else {
        setPreguntaReserva(true)
      }
    }
    const key = `${producto.id}|${mods.map((m) => m.id).sort((a, b) => a - b).join(',')}|${nota.trim()}`
    setCart((c) => {
      const existing = c.find((l) => l.key === key)
      if (existing) return c.map((l) => (l.key === key ? { ...l, cantidad: Math.min(99, l.cantidad + cantidad) } : l))
      return [...c, { key, productoId: producto.id, nombre: producto.nombre, precio: producto.precio, imageUrl: producto.imageUrl, mods, nota: nota.trim(), cantidad }]
    })
  }
  const setQty = (key, cantidad) => setCart((c) => (cantidad <= 0 ? c.filter((l) => l.key !== key) : c.map((l) => (l.key === key ? { ...l, cantidad: Math.min(99, cantidad) } : l))))
  const qtyOfProduct = (id) => cart.filter((l) => l.productoId === id).reduce((s, l) => s + l.cantidad, 0)

  function scrollToCat(id) {
    setActiveCat(id)
    document.getElementById(`cat-${id ?? 'otros'}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // El repartidor trabaja desde aquí: ve la página en su modo (claro / oscuro). Los clientes, en claro.
  usarModoEnPaginaWeb(!!tienda && esRepartidorDe(staffUser, tienda.tiendaId))

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 text-center">
        <div>
          <p className="text-5xl mb-4">🍽️</p>
          <h1 className="text-2xl font-bold text-gray-900">Página no disponible</h1>
          <p className="text-gray-500 mt-2">Este restaurante no existe o su página web no está activa por ahora.</p>
        </div>
      </div>
    )
  }
  if (!tienda) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-400">Cargando...</div>
  }

  const esRepartidor = esRepartidorDe(staffUser, tienda.tiendaId)
  const cliente = clienteSesion?.cliente ?? null
  const puedePedirWeb = (tienda.recoger || tienda.domicilio) && !esRepartidor
  const puedePedir = (puedePedirWeb || !!paraReserva || reservasActivas.length > 0) && !esRepartidor
  const puedeReservar = tienda.reservaciones && !esRepartidor

  /**
   * "Volver a pedir" desde Mis pedidos: suma al carrito los platillos del pedido anterior (con
   * los precios de hoy) y abre el carrito, avisando lo que ya no está disponible.
   */
  function repetirPedido({ lineas, noDisponibles, cambiaron }) {
    lineas.forEach((l) => addToCart({ id: l.productoId, nombre: l.nombre, precio: l.precio, imageUrl: l.imageUrl }, l.mods, l.nota ?? '', l.cantidad))
    const avisos = []
    if (noDisponibles.length > 0) avisos.push(`No disponible ahora: ${noDisponibles.join(', ')}.`)
    if (cambiaron.length > 0) avisos.push(`Revisa los extras de: ${cambiaron.join(', ')} (algunas opciones ya no existen).`)
    setAvisoCarrito(avisos.length > 0 ? avisos.join(' ') : null)
    setCheckout(false)
    setCartOpen(true)
  }

  function sesionVencida() {
    setClienteSesion(null)
    setTab('menu')
  }
  async function cerrarSesion() {
    setMenuCuenta(false)
    if (esRepartidor) await staffLogout()
    if (clienteSesion) { logoutCliente(slug, clienteSesion.token).catch(() => {}); setClienteSesion(null) }
    setInvitado(false)
    setTab('menu')
  }

  if (tokenRestablecer) {
    return (
      <RestablecerScreen slug={slug} tienda={tienda} token={tokenRestablecer}
        onListo={() => {
          searchParams.delete('restablecer'); setSearchParams(searchParams, { replace: true })
          // Cambiar la contraseña cerró todas sus sesiones: que vuelva a entrar.
          setClienteSesion(null); setShowAuth(true)
        }} />
    )
  }

  if ((!esRepartidor && !clienteSesion && !invitado) || showAuth) {
    return (
      <AuthScreen slug={slug} tienda={tienda}
        onCliente={(s) => { setClienteSesion(s); setInvitado(false); setShowAuth(false); setTab('menu') }}
        onRepartidor={() => { setClienteSesion(null); setShowAuth(false); setTab('entregas') }}
        onInvitado={() => { setInvitado(true); setShowAuth(false) }}
        onCancel={showAuth ? () => setShowAuth(false) : undefined} />
    )
  }

  return (
    <div className="min-h-screen bg-stone-50 text-gray-900">
      {/* Barra superior */}
      <header ref={headerRef} className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-3">
          <img src={resolveMediaUrl(tienda.logoPath) || defaultLogo} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
          <p className="font-bold text-lg truncate flex-1">{tienda.nombre}</p>
          <nav className="hidden sm:flex items-center gap-1 text-sm font-medium">
            {!esRepartidor && (
              <button onClick={() => setTab('menu')} className={`px-3 py-2 rounded-lg ${tab === 'menu' ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-100'}`}>Menú</button>
            )}
            {tienda.mostrarMesas && !esRepartidor && (
              <button onClick={() => setTab('mesas')} className={`px-3 py-2 rounded-lg ${tab === 'mesas' ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-100'}`}>Mesas</button>
            )}
            {puedeReservar && (
              <button onClick={() => setTab('reservar')} className={`px-3 py-2 rounded-lg ${tab === 'reservar' ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-100'}`}>📅 Reservar</button>
            )}
            {!esRepartidor && (
              <button onClick={() => setTab('opiniones')} className={`px-3 py-2 rounded-lg ${tab === 'opiniones' ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-100'}`}>⭐ Opiniones</button>
            )}
            {esRepartidor && (
              <button onClick={() => setTab('entregas')} className={`px-3 py-2 rounded-lg ${tab === 'entregas' ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-100'}`}>🛵 Entregas</button>
            )}
            {cliente && (
              <button onClick={() => setTab('mispedidos')} className={`px-3 py-2 rounded-lg ${tab === 'mispedidos' ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-100'}`}>Mis pedidos</button>
            )}
          </nav>
          {/* Cuenta: invitado → iniciar sesión; cliente/repartidor → menú con sus opciones */}
          {invitado && !cliente && !esRepartidor ? (
            <button onClick={() => setShowAuth(true)} className="px-3 py-2 rounded-lg text-sm font-semibold text-purple-700 hover:bg-purple-50 whitespace-nowrap">
              Iniciar sesión
            </button>
          ) : (
            <div className="relative flex items-center gap-1">
              {esRepartidor && <BotonModo />}
              <button onClick={() => setMenuCuenta((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 max-w-[10rem]">
                <span>{esRepartidor ? '🛵' : '👤'}</span>
                <span className="truncate hidden sm:inline">{esRepartidor ? staffUser.name : cliente?.nombre?.split(' ')[0]}</span>
                <span className="text-xs">▾</span>
              </button>
              {menuCuenta && (
                <div className="absolute right-0 top-full mt-1 w-52 rounded-xl border border-gray-200 bg-white shadow-xl py-1 z-40">
                  <p className="px-4 py-2 text-xs text-gray-500 border-b border-gray-100 truncate">
                    {esRepartidor ? `Repartidor · ${staffUser.name}` : cliente?.email}
                  </p>
                  {cliente && (
                    <>
                      <button onClick={() => { setTab('mispedidos'); setMenuCuenta(false) }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">📦 Mis pedidos</button>
                      {puedeReservar && (
                        <button onClick={() => { setTab('reservar'); setMenuCuenta(false) }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">📅 Mis reservaciones</button>
                      )}
                      <button onClick={() => { setTab('perfil'); setMenuCuenta(false) }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">👤 Mis datos</button>
                      <button onClick={() => { setTab('arco'); setMenuCuenta(false) }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">🛡️ Mis solicitudes ARCO</button>
                    </>
                  )}
                  {esRepartidor && (
                    <button onClick={() => { setTab('entregas'); setMenuCuenta(false) }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">🛵 Mis entregas</button>
                  )}
                  {esRepartidor && repartidorTieneArco && (
                    <a href="/my-arco-requests" className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-50">🛡️ Mis solicitudes ARCO</a>
                  )}
                  <button onClick={cerrarSesion} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Cerrar sesión</button>
                </div>
              )}
            </div>
          )}
          {!cliente && pedidos.length > 0 && (
            <button onClick={() => setTab('pedido')}
              className={`px-3 py-2 rounded-lg text-sm font-semibold ${tab === 'pedido' ? 'bg-green-600 text-white' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}>
              📦 {pedidos.length === 1 ? 'Mi pedido' : `Mis pedidos (${pedidos.length})`}
              {pedidosActivos > 0 && tab !== 'pedido' && <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" />}
            </button>
          )}
          {puedePedir && (
            <button onClick={() => { setCartOpen(true); setCheckout(false) }}
              className="relative px-4 py-2 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700">
              🛒 <span className="hidden sm:inline">Carrito</span>
              {cartCount > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">{cartCount}</span>}
            </button>
          )}
        </div>
        {/* Pestañas en móvil */}
        <div className="sm:hidden flex overflow-x-auto border-t border-gray-100 text-sm font-medium whitespace-nowrap">
          {!esRepartidor && (
            <button onClick={() => setTab('menu')} className={`flex-1 shrink-0 px-3 py-2.5 ${tab === 'menu' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-gray-500'}`}>Menú</button>
          )}
          {tienda.mostrarMesas && !esRepartidor && (
            <button onClick={() => setTab('mesas')} className={`flex-1 shrink-0 px-3 py-2.5 ${tab === 'mesas' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-gray-500'}`}>Mesas</button>
          )}
          {puedeReservar && (
            <button onClick={() => setTab('reservar')} className={`flex-1 shrink-0 px-3 py-2.5 ${tab === 'reservar' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-gray-500'}`}>Reservar</button>
          )}
          {!esRepartidor && (
            <button onClick={() => setTab('opiniones')} className={`flex-1 shrink-0 px-3 py-2.5 ${tab === 'opiniones' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-gray-500'}`}>Opiniones</button>
          )}
          {esRepartidor && (
            <button onClick={() => setTab('entregas')} className={`flex-1 shrink-0 px-3 py-2.5 ${tab === 'entregas' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-gray-500'}`}>Entregas</button>
          )}
          {cliente && (
            <button onClick={() => setTab('mispedidos')} className={`flex-1 shrink-0 px-3 py-2.5 ${tab === 'mispedidos' ? 'text-purple-700 border-b-2 border-purple-600' : 'text-gray-500'}`}>Mis pedidos</button>
          )}
        </div>
      </header>

      {/* Portada (no para el repartidor: él solo ve sus entregas) */}
      {!esRepartidor && (
      <section className="bg-gradient-to-br from-purple-700 via-purple-600 to-purple-500 text-white">
        <div className="max-w-6xl mx-auto px-4 py-10 sm:py-14 flex flex-col sm:flex-row items-center gap-6">
          <img src={resolveMediaUrl(tienda.logoPath) || defaultLogo} alt="" className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white/70 shadow-xl bg-white" />
          <div className="text-center sm:text-left">
            <h1 className="text-3xl sm:text-4xl font-extrabold">{tienda.nombre}</h1>
            {tienda.mensaje && <p className="mt-2 text-white/90 whitespace-pre-line max-w-2xl">{tienda.mensaje}</p>}
            <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2 text-sm">
              {tienda.recoger && <span className="px-3 py-1 rounded-full bg-white/20">🛍️ Para recoger</span>}
              {tienda.domicilio && (
                <span className="px-3 py-1 rounded-full bg-white/20">
                  🛵 A domicilio{Number(tienda.costoEnvio) > 0 ? ` · envío ${fmt(tienda.costoEnvio)}` : ' · envío gratis'}
                </span>
              )}
              {puedeReservar && (
                <button type="button" onClick={() => setTab(tienda.mostrarMesas ? 'mesas' : 'reservar')} className="px-3 py-1 rounded-full bg-white text-purple-700 font-semibold hover:bg-white/90">📅 Reservar mesa</button>
              )}
              {tienda.direccion && <span className="px-3 py-1 rounded-full bg-white/20">📍 {tienda.direccion}</span>}
              {tienda.telefono && <a href={`tel:${tienda.telefono}`} className="px-3 py-1 rounded-full bg-white/20 hover:bg-white/30">📞 {tienda.telefono}</a>}
            </div>
          </div>
        </div>
      </section>
      )}

      <main className="max-w-6xl mx-auto px-4 py-8 pb-28">
        {avisoCorreo && (
          <div className={`mb-4 rounded-xl border px-4 py-3 text-sm flex items-start gap-3 ${avisoCorreo.ok ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            <p className="flex-1">{avisoCorreo.texto}</p>
            <button type="button" onClick={() => setAvisoCorreo(null)} className="opacity-60 hover:opacity-100">✕</button>
          </div>
        )}
        {cliente && !cliente.emailVerificado && (
          <div className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-900 flex flex-wrap items-center gap-2">
            <p className="flex-1 min-w-[12rem]">📧 Confirma tu correo (<b>{cliente.email}</b>) con el enlace que te enviamos para poder hacer pedidos con tu cuenta.</p>
            <button type="button" disabled={reenviando} onClick={reenviarCorreo}
              className="rounded-full border border-yellow-400 px-3 py-1 font-semibold hover:bg-yellow-100 disabled:opacity-40">
              {reenviando ? 'Enviando...' : 'Reenviar correo'}
            </button>
          </div>
        )}
        {tab === 'menu' && !esRepartidor && (
          <>
            {paraReserva && (
              <div className="mb-6 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 text-sm flex flex-wrap items-center gap-3">
                <p className="flex-1 min-w-[220px]">
                  🍽️ Ordenando para tu reservación del <b>{new Date(paraReserva.fechaHora).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b>.
                  Lo preparamos cuando llegues y lo pagas en el restaurante.
                </p>
                <button type="button" onClick={() => { setParaReserva(null); setTab('reservar') }} className="px-3 py-1.5 rounded-full bg-white border border-blue-200 font-semibold hover:bg-blue-100">
                  Salir
                </button>
              </div>
            )}
            {!puedePedir && (
              <p className="mb-6 rounded-xl bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 text-sm">
                Por ahora este restaurante no recibe pedidos en línea, pero puedes ver su menú.
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-4">
              <h2 className="text-2xl font-bold flex-1">Nuestro menú</h2>
              <input className="w-full sm:w-72 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                placeholder="🔍 Buscar platillo..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            {/* Categorías */}
            {filteredMenu.length > 0 && (
              <div style={{ top: altoHeader }} className="sticky z-20 -mx-4 px-4 py-2 bg-stone-50/95 backdrop-blur flex gap-2 overflow-x-auto shadow-sm">
                {filteredMenu.map((c) => (
                  <button key={c.id ?? 'otros'} onClick={() => scrollToCat(c.id)}
                    className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border ${
                      activeCat === c.id ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-700 border-gray-200 hover:border-purple-300'}`}>
                    {c.nombre}
                  </button>
                ))}
              </div>
            )}

            {filteredMenu.length === 0 && (
              <p className="text-center text-gray-400 py-16">{search ? 'No encontramos ese platillo.' : 'El menú no está disponible en este momento.'}</p>
            )}

            {filteredMenu.map((c) => (
              <section key={c.id ?? 'otros'} id={`cat-${c.id ?? 'otros'}`} style={{ scrollMarginTop: altoHeader + 64 }} className="mt-6">
                <h3 className="text-xl font-bold">{c.nombre}</h3>
                {c.descripcion && <p className="text-sm text-gray-500">{c.descripcion}</p>}
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {c.productos.map((p) => {
                    const qty = qtyOfProduct(p.id)
                    return (
                      <article key={p.id} className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex ${p.sinInventario ? 'opacity-60' : ''}`}>
                        {p.imageUrl ? (
                          <img src={resolveMediaUrl(p.imageUrl)} alt={p.nombre} className="w-28 sm:w-32 min-h-28 object-cover shrink-0" />
                        ) : (
                          // Sin foto: mismo recuadro con plato que en el punto de venta.
                          <div className="w-28 sm:w-32 min-h-28 bg-gray-100 flex items-center justify-center text-3xl text-gray-300 shrink-0">🍽️</div>
                        )}
                        <div className="flex-1 p-4 flex flex-col min-w-0">
                          <p className="font-semibold leading-snug">{p.nombre}</p>
                          {p.descripcion && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{p.descripcion}</p>}
                          <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                            <span className="font-bold text-purple-700">{fmt(p.precio)}</span>
                            {p.sinInventario ? (
                              <span className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 text-sm font-semibold">No disponible</span>
                            ) : puedePedir && (
                              <button onClick={() => (p.grupos.length > 0 ? setCustomize(p) : addToCart(p))}
                                className="px-3 py-1.5 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700">
                                {qty > 0 ? `Agregar (${qty})` : 'Agregar'}
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </>
        )}

        {tab === 'mesas' && tienda.mostrarMesas && !esRepartidor && (
          <>
            <h2 className="text-2xl font-bold">Disponibilidad de mesas</h2>
            <p className="text-sm text-gray-500 mt-1">
              Se actualiza automáticamente.{' '}
              {puedeReservar
                ? <b className="text-purple-700">📅 Toca una mesa para reservarla.</b>
                : <>Para reservar, llámanos{tienda.telefono ? ` al ${tienda.telefono}` : ''}.</>}
            </p>
            <div className="mt-3 flex gap-3 text-xs">
              {Object.entries(MESA_LABEL).map(([k, v]) => (
                <span key={k} className={`px-2 py-1 rounded-md border font-semibold ${MESA_STYLE[k]}`}>{v}</span>
              ))}
            </div>
            {zonas.length === 0 && <p className="text-center text-gray-400 py-16">No hay mesas para mostrar.</p>}
            <div className="mt-6 space-y-6">
              {zonas.map((z) => (
                <section key={z.nombre} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold">{z.nombre}</h3>
                    <p className="text-sm">
                      <span className="font-semibold text-green-700">{z.libres} libre{z.libres === 1 ? '' : 's'}</span>
                      <span className="text-gray-400"> · </span>
                      <span className="font-semibold text-red-700">{z.ocupadas} ocupada{z.ocupadas === 1 ? '' : 's'}</span>
                    </p>
                  </div>
                  <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-3">
                    {z.mesas.map((m) => {
                      const contenido = (
                        <>
                          <p className="font-bold">Mesa {m.numero}</p>
                          <p className="text-xs font-semibold uppercase mt-0.5">{MESA_LABEL[m.estado] ?? m.estado}</p>
                          {m.capacidad && <p className="text-xs opacity-70 mt-0.5">👥 {m.capacidad}</p>}
                          {puedeReservar && !m.reservable && <p className="text-[11px] opacity-70 mt-0.5">Sin reserva en línea</p>}
                        </>
                      )
                      // Cualquier mesa (libre u ocupada ahora) se puede reservar para otro momento.
                      return puedeReservar && m.reservable ? (
                        <button key={m.numero} type="button" onClick={() => setReservarMesa({ ...m, zona: z.nombre })}
                          aria-label={`Reservar la mesa ${m.numero}`}
                          className={`rounded-xl border-2 p-3 text-center hover:ring-2 hover:ring-purple-300 ${MESA_STYLE[m.estado] ?? ''}`}>
                          {contenido}
                        </button>
                      ) : (
                        <div key={m.numero} className={`rounded-xl border-2 p-3 text-center ${MESA_STYLE[m.estado] ?? ''}`}>{contenido}</div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}

        {esRepartidor && <Deliveries />}

        {tab === 'opiniones' && !esRepartidor && <OpinionesPublicas slug={slug} tienda={tienda} />}

        {tab === 'reservar' && puedeReservar && (
          <Reservaciones slug={slug} tienda={tienda} cliente={cliente} clienteToken={clienteSesion?.token} onSesionVencida={sesionVencida}
            creada={reservaCreada} puedeElegirMesa={!!tienda.mostrarMesas} onIrAMesas={() => setTab('mesas')}
            onOrdenar={(r) => { setParaReserva({ token: r.token, fechaHora: r.fechaHora, personas: r.personas }); setTab('menu'); window.scrollTo({ top: 0 }) }} />
        )}

        {tab === 'mispedidos' && cliente && (
          <MisPedidos slug={slug} tienda={tienda} token={clienteSesion.token} onSesionVencida={sesionVencida} onPedir={() => setTab('menu')}
            onRepetir={puedePedir ? repetirPedido : undefined} />
        )}

        {tab === 'perfil' && cliente && (
          <PerfilCliente slug={slug} token={clienteSesion.token} cliente={cliente} onSesionVencida={sesionVencida}
            onActualizado={(c) => setClienteSesion((s) => ({ ...s, cliente: c }))} />
        )}

        {tab === 'arco' && cliente && (
          <ArcoCliente slug={slug} token={clienteSesion.token} cliente={cliente} onSesionVencida={sesionVencida} />
        )}

        {tab === 'pedido' && (
          <div className="max-w-xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold">{pedidos.length === 1 ? 'Mi pedido' : 'Mis pedidos'}</h2>
            {pedidos.length === 0 && <p className="text-center text-gray-400 py-10">No tienes pedidos en seguimiento.</p>}
            {[...pedidos].reverse().map((p) => (
              <PedidoTracker key={p.id} tienda={tienda} status={statuses[p.id]} onCerrar={() => cerrarSeguimiento(p.id)}
                slug={slug} token={p.token} onActualizado={(st) => setStatuses((s) => ({ ...s, [p.id]: st }))} />
            ))}
            {puedePedir && (
              <button onClick={() => setTab('menu')} className="w-full rounded-full border border-gray-300 bg-white py-3 font-semibold hover:bg-gray-50">
                Hacer otro pedido
              </button>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-gray-500 flex flex-col sm:flex-row gap-2 justify-between">
          <p>© {new Date().getFullYear()} {tienda.nombre}{tienda.direccion ? ` · ${tienda.direccion}` : ''}</p>
          <p className="text-gray-400">
            Pedidos en línea con RestoPOS{!esRepartidor && !cliente && (
              <> · <button type="button" onClick={() => setShowAuth(true)} className="hover:text-gray-600 hover:underline">Acceso repartidores</button></>
            )}
          </p>
        </div>
        <PublicFooter compacto className="!pt-0" />
      </footer>

      {/* Botón flotante de carrito en móvil */}
      {puedePedir && cartCount > 0 && !cartOpen && (
        <button onClick={() => { setCartOpen(true); setCheckout(false) }}
          className="sm:hidden fixed bottom-4 inset-x-4 z-30 flex items-center justify-between rounded-full bg-purple-600 text-white px-5 py-3.5 font-semibold shadow-xl">
          <span>🛒 Ver carrito ({cartCount})</span><span>{fmt(cartTotal)}</span>
        </button>
      )}

      {/* Tiempo real del seguimiento de invitado: una conexión por pedido que sigue en curso. */}
      {pedidos.filter((p) => !['ENTREGADO', 'RECHAZADO'].includes(statuses[p.id]?.estado)).map((p) => (
        <SeguimientoEnVivo key={p.id} slug={slug} token={p.token} onCambio={() => cargarPedido(p)} />
      ))}

      {reservarMesa && (
        <ModalNuevaReserva slug={slug} tienda={tienda} cliente={cliente} clienteToken={clienteSesion?.token} onSesionVencida={sesionVencida}
          mesa={reservarMesa} onClose={() => setReservarMesa(null)}
          onCreada={(c) => {
            guardarCodigosReserva(slug, [...leerCodigosReserva(slug).filter((x) => x !== c.token), c.token])
            setReservarMesa(null)
            setReservaCreada(c.token)
            setTab('reservar')
            window.scrollTo({ top: 0 })
          }} />
      )}

      {preguntaReserva && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="pregunta-reserva" className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-3">
            <ModalCloseButton onClick={() => setPreguntaReserva(false)} />
            <h2 id="pregunta-reserva" className="text-lg font-bold pr-10">¿Este pedido es para tu reservación?</h2>
            <p className="text-sm text-gray-600">Si es para tu reservación, lo preparamos cuando llegues y lo pagas en el restaurante.</p>
            {reservasActivas.map((r) => (
              <button key={r.token} type="button"
                onClick={() => { setParaReserva({ token: r.token, fechaHora: r.fechaHora, personas: r.personas }); setPreguntaReserva(false) }}
                className="w-full text-left rounded-xl border-2 border-purple-200 bg-purple-50 px-4 py-3 hover:border-purple-400">
                <span className="block font-semibold text-purple-800">🍽️ Para mi reservación</span>
                <span className="block text-sm text-gray-700 capitalize">
                  {new Date(r.fechaHora).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} · {r.personas} persona{r.personas === 1 ? '' : 's'}
                </span>
              </button>
            ))}
            {puedePedirWeb && (
              <button type="button" onClick={() => setPreguntaReserva(false)}
                className="w-full text-left rounded-xl border-2 border-gray-200 px-4 py-3 hover:border-gray-400">
                <span className="block font-semibold">🛍️ Pedir ahora</span>
                <span className="block text-sm text-gray-600">Para recoger{tienda.domicilio ? ' o a domicilio' : ''}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {customize && (
        <CustomizeModal producto={customize} onClose={() => setCustomize(null)}
          onAdd={(mods, nota, cantidad) => { addToCart(customize, mods, nota, cantidad); setCustomize(null) }} />
      )}

      {cartOpen && (
        <CartDrawer
          slug={slug} tienda={tienda} cart={cart} total={cartTotal} checkout={checkout} paraReserva={paraReserva}
          onPedidoReserva={() => { setCart([]); setCartOpen(false); setCheckout(false); setParaReserva(null); setTab('reservar'); window.scrollTo({ top: 0 }) }}
          cliente={cliente} clienteToken={clienteSesion?.token} onSesionVencida={() => { sesionVencida(); setCartOpen(false) }}
          setCheckout={setCheckout} setQty={setQty} onClose={() => { setCartOpen(false); setAvisoCarrito(null) }}
          onVaciar={() => { setCart([]); setCheckout(false) }}
          aviso={avisoCarrito} onCerrarAviso={() => setAvisoCarrito(null)}
          onPedidoCreado={(p) => {
            setCart([])
            setCartOpen(false)
            // Registrado: lo ve en "Mis pedidos" (desde el servidor). Invitado: seguimiento por código en este navegador.
            if (cliente) setTab('mispedidos')
            else { setPedidos((list) => [...list.filter((x) => x.id !== p.id), p]); setTab('pedido') }
            window.scrollTo({ top: 0 })
          }}
        />
      )}
    </div>
  )
}

/** Modal para elegir modificadores (término, extras...), cantidad y nota de un producto. */
function CustomizeModal({ producto, onClose, onAdd }) {
  useEscapeKey(onClose)
  const [sel, setSel] = useState(() => Object.fromEntries(producto.grupos.map((g) => [g.id, []])))
  const [nota, setNota] = useState('')
  const [cantidad, setCantidad] = useState(1)

  function toggle(g, opcionId, accion) {
    setSel((s) => cambiarSel(s, g, opcionId, accion))
  }
  // Una por pieza: Cebolla ×3 son 3 (así suman solas y se mandan como 3 ids).
  const mods = elegidasDe(producto.grupos, sel)
  const falta = producto.grupos.some((g) => g.obligatorio && (sel[g.id]?.length ?? 0) === 0)
  const unit = Number(producto.precio) + mods.reduce((s, m) => s + Number(m.precioExtra), 0)

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
      <div className="relative bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[92vh] flex flex-col">
        <ModalCloseButton onClick={onClose} />
        {producto.imageUrl && <img src={resolveMediaUrl(producto.imageUrl)} alt="" className="w-full h-44 object-cover sm:rounded-t-2xl rounded-t-2xl" />}
        <div className="p-5 border-b border-gray-100">
          <h3 className="text-xl font-bold">{producto.nombre}</h3>
          {producto.descripcion && <p className="text-sm text-gray-500 mt-1">{producto.descripcion}</p>}
          <p className="font-semibold text-purple-700 mt-2">{fmt(producto.precio)}</p>
        </div>
        <div className="p-5 space-y-5 overflow-y-auto">
          <GruposModificadores grupos={producto.grupos} sel={sel} onToggle={toggle} />
          <div>
            <p className="font-semibold">Instrucciones especiales</p>
            <textarea className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
              rows={2} maxLength={200} placeholder="Ej. sin cebolla" value={nota} onChange={(e) => setNota(e.target.value)} />
          </div>
        </div>
        {unit > Number(producto.precio) && (
          <p className="px-4 pt-3 text-xs text-gray-600 text-right border-t border-gray-100">
            {fmt(producto.precio)} + {fmt(unit - Number(producto.precio))} extras = <b>{fmt(unit)}</b> c/u
          </p>
        )}
        <div className="p-4 border-t border-gray-100 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCantidad((q) => Math.max(1, q - 1))} className="w-9 h-9 rounded-full bg-gray-100 font-bold">−</button>
            <span className="w-6 text-center font-semibold">{cantidad}</span>
            <button type="button" onClick={() => setCantidad((q) => Math.min(99, q + 1))} className="w-9 h-9 rounded-full bg-gray-100 font-bold">+</button>
          </div>
          <button type="button" disabled={falta} onClick={() => onAdd(mods, nota, cantidad)}
            className="flex-1 rounded-full bg-purple-600 text-white py-3 font-semibold hover:bg-purple-700 disabled:opacity-40">
            {falta ? 'Elige las opciones obligatorias' : `Agregar · ${fmt(unit * cantidad)}`}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Panel lateral del carrito; en su segundo paso, el formulario para enviar el pedido. */
/** Billetes sugeridos para "¿con cuánto pagas?": los siguientes montos redondos que cubren el total. */
function billetesQueCubren(total) {
  const out = []
  for (const paso of [50, 100, 200, 500, 1000]) {
    const v = Math.ceil(total / paso) * paso
    if (v > total && !out.includes(v)) out.push(v)
  }
  return out.slice(0, 3)
}

function CartDrawer({ slug, tienda, cart, total, checkout, setCheckout, setQty, onClose, onVaciar, onPedidoCreado, cliente, clienteToken, onSesionVencida, aviso, onCerrarAviso, paraReserva, onPedidoReserva }) {
  useEscapeKey(onClose)
  const pagos = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'].filter((k) =>
    (k === 'EFECTIVO' && tienda.pagoEfectivo) || (k === 'TARJETA' && tienda.pagoTarjeta) || (k === 'TRANSFERENCIA' && tienda.pagoTransferencia))
  const [form, setForm] = useState(() => ({
    // Cliente registrado: sus datos ya vienen llenos (los puede cambiar para este pedido).
    nombre: cliente?.nombre ?? '', telefono: cliente?.telefono ?? '', notas: '',
    calle: cliente?.calle ?? '', colonia: cliente?.colonia ?? '', codigoPostal: cliente?.codigoPostal ?? '',
    tipoEntrega: tienda.recoger ? 'RECOGER' : 'DOMICILIO',
    metodoPago: pagos[0] ?? '',
  }))
  const [errors, setErrors] = useState({})
  // Efectivo: con cuánto paga. 'exacto' | un billete sugerido (número) | 'otro' (escribe el monto).
  const [pagaCon, setPagaCon] = useState('exacto')
  const [otroMonto, setOtroMonto] = useState('')
  const [confirmarVaciar, setConfirmarVaciar] = useState(false)
  // Transferencia: comprobante opcional desde aquí (si ya transfirió); si no, lo sube en el seguimiento.
  const [comprobante, setComprobante] = useState(null)
  const [comprobanteIncluyeEnvio, setComprobanteIncluyeEnvio] = useState(true)
  const [comprobanteError, setComprobanteError] = useState('')
  const [sending, setSending] = useState(false)
  const [serverError, setServerError] = useState('')
  // Llave única de este intento de pedido: si el envío se repite (doble clic, red lenta), el
  // backend reconoce la llave y devuelve el mismo pedido en vez de crear otro.
  const [idemKey] = useState(nuevaLlave)
  const correoSinConfirmar = !!cliente && !cliente.emailVerificado

  const envio = form.tipoEntrega === 'DOMICILIO' ? Number(tienda.costoEnvio || 0) : 0
  const totalPedido = Math.round((total + envio) * 100) / 100
  const montoPagaCon = pagaCon === 'exacto' ? totalPedido : pagaCon === 'otro' ? Number(otroMonto) || 0 : pagaCon
  const cambio = Math.round((montoPagaCon - totalPedido) * 100) / 100
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })) }

  async function enviar(e) {
    e.preventDefault()
    if (sending || correoSinConfirmar) return
    const errs = {}
    if (!form.nombre.trim()) errs.nombre = 'Escribe tu nombre'
    if (!form.telefono.trim()) errs.telefono = 'Escribe tu teléfono'
    else if (form.telefono.replace(/\D/g, '').length < 8) errs.telefono = 'Revisa tu teléfono'
    if (form.tipoEntrega === 'DOMICILIO') Object.assign(errs, validarDireccion(form))
    if (!form.metodoPago) errs.metodoPago = 'Elige cómo vas a pagar'
    if (form.metodoPago === 'EFECTIVO' && montoPagaCon < totalPedido) {
      errs.pagaCon = `Debe ser al menos ${fmt(totalPedido)}`
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setSending(true)
    setServerError('')
    try {
      const res = await createPublicPedido(slug, {
        clienteNombre: form.nombre.trim(),
        clienteTelefono: form.telefono.trim(),
        tipoEntrega: form.tipoEntrega,
        ...(form.tipoEntrega === 'DOMICILIO' ? direccionPayload(form) : {}),
        metodoPago: form.metodoPago,
        pagaCon: form.metodoPago === 'EFECTIVO' ? montoPagaCon : undefined,
        notas: form.notas.trim() || undefined,
        items: cart.map((l) => ({
          productoId: l.productoId, cantidad: l.cantidad,
          observaciones: l.nota || undefined, modificadorOpcionIds: l.mods.map((m) => m.id),
        })),
      }, clienteToken, idemKey)
      const creado = { id: res.data.data.id, token: res.data.data.token }
      // El pedido ya quedó: si el comprobante falla, se puede volver a subir desde el seguimiento.
      if (form.metodoPago === 'TRANSFERENCIA' && comprobante) {
        try {
          const incluye = form.tipoEntrega !== 'DOMICILIO' || envio === 0 || comprobanteIncluyeEnvio
          if (clienteToken) await uploadComprobanteCliente(slug, clienteToken, creado.id, comprobante, incluye)
          else await uploadComprobantePedido(slug, creado.token, comprobante, incluye)
        } catch { /* se sube después desde el seguimiento */ }
      }
      onPedidoCreado(creado)
    } catch (err) {
      if (err.response?.status === 401) { onSesionVencida(); return }
      setServerError(err.response?.data?.message ?? 'No pudimos enviar tu pedido. Intenta de nuevo.')
    } finally {
      setSending(false)
    }
  }

  const inputCls = 'mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-300'

  // Pedido anticipado de una reservación: sin entrega ni forma de pago (se paga en el restaurante).
  async function enviarReserva(e) {
    e.preventDefault()
    if (sending) return
    setSending(true)
    setServerError('')
    try {
      await preordenarReservacion(slug, paraReserva.token, {
        notas: form.notas.trim() || undefined,
        items: cart.map((l) => ({
          productoId: l.productoId, cantidad: l.cantidad,
          observaciones: l.nota || undefined, modificadorOpcionIds: l.mods.map((m) => m.id),
        })),
      })
      onPedidoReserva()
    } catch (err) {
      setServerError(err.response?.data?.message ?? 'No pudimos enviar tu pedido. Intenta de nuevo.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <aside className="bg-white w-full sm:max-w-md h-full flex flex-col shadow-2xl">
        <div className="h-16 px-5 flex items-center justify-between border-b border-gray-100">
          {checkout ? (
            <button onClick={() => setCheckout(false)} className="text-sm font-medium text-gray-600 hover:text-gray-900">← Volver al carrito</button>
          ) : <h2 className="text-lg font-bold">Tu pedido</h2>}
          <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-gray-100 text-gray-500">✕</button>
        </div>

        {!checkout ? (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {aviso && (
                <div className="rounded-xl border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-900 flex items-start gap-2">
                  <p className="flex-1">⚠️ {aviso}</p>
                  <button type="button" onClick={onCerrarAviso} className="opacity-60 hover:opacity-100">✕</button>
                </div>
              )}
              {cart.length === 0 && <p className="text-center text-gray-400 py-16">Tu carrito está vacío.</p>}
              {cart.length > 0 && (
                <div className="flex justify-end">
                  {confirmarVaciar ? (
                    <span className="flex items-center gap-2 text-sm">
                      <span className="text-gray-600">¿Vaciar el carrito?</span>
                      <button type="button" onClick={() => { onVaciar(); setConfirmarVaciar(false) }}
                        className="px-3 py-1.5 rounded-full bg-red-600 text-white font-semibold">Sí, vaciar</button>
                      <button type="button" onClick={() => setConfirmarVaciar(false)}
                        className="px-3 py-1.5 rounded-full border border-gray-300 font-semibold">No</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmarVaciar(true)}
                      className="text-sm font-semibold text-red-600 hover:underline">🗑️ Vaciar carrito</button>
                  )}
                </div>
              )}
              {cart.map((l) => (
                <div key={l.key} className="flex gap-3">
                  {l.imageUrl ? <img src={resolveMediaUrl(l.imageUrl)} alt="" className="w-16 h-16 rounded-xl object-cover" /> : <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-2xl">🍽️</div>}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold leading-snug">{l.nombre}</p>
                    {agruparMods(l.mods.map((m) => ({ ...m, grupoNombre: m.grupo }))).map((m) => (
                      <p key={m.id} className="text-xs text-gray-500">
                        {m.grupo}: {m.nombre}{m.cantidad > 1 ? ` ×${m.cantidad}` : ''}{Number(m.precioExtra) > 0 ? ` (+${fmt(Number(m.precioExtra) * m.cantidad)})` : ''}
                      </p>
                    ))}
                    {l.mods.some((m) => Number(m.precioExtra) > 0) && (
                      <p className="text-xs font-medium text-purple-700">{fmt(l.precio)} + {fmt(lineUnit(l) - Number(l.precio))} extras = {fmt(lineUnit(l))} c/u</p>
                    )}
                    {l.nota && <p className="text-xs text-gray-500 italic">"{l.nota}"</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setQty(l.key, l.cantidad - 1)} className="w-7 h-7 rounded-full bg-gray-100 font-bold">−</button>
                        <span className="w-5 text-center text-sm font-semibold">{l.cantidad}</span>
                        <button onClick={() => setQty(l.key, l.cantidad + 1)} className="w-7 h-7 rounded-full bg-gray-100 font-bold">+</button>
                      </div>
                      <span className="font-semibold">{fmt(lineUnit(l) * l.cantidad)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-5 border-t border-gray-100">
              <div className="flex justify-between font-bold text-lg mb-3"><span>Subtotal</span><span>{fmt(total)}</span></div>
              <button disabled={cart.length === 0} onClick={() => setCheckout(true)}
                className="w-full rounded-full bg-purple-600 text-white py-3.5 font-semibold hover:bg-purple-700 disabled:opacity-40">
                Continuar
              </button>
            </div>
          </>
        ) : paraReserva ? (
          <form noValidate onSubmit={enviarReserva} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm text-blue-900">
                <p className="font-semibold">Para tu reservación</p>
                <p className="capitalize">{new Date(paraReserva.fechaHora).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} · {paraReserva.personas} persona{paraReserva.personas === 1 ? '' : 's'}</p>
                <p className="mt-1.5 text-xs">No se prepara todavía: entra a cocina cuando llegues al restaurante. Lo pagas ahí.</p>
              </div>
              <label className="block text-sm text-gray-600">Comentarios (opcional)
                <textarea className={inputCls} rows={2} maxLength={500} value={form.notas} onChange={(e) => set('notas', e.target.value)} />
              </label>
            </div>
            <div className="p-5 border-t border-gray-100 space-y-1.5">
              <div className="flex justify-between font-bold text-lg"><span>Total</span><span>{fmt(total)}</span></div>
              {serverError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{serverError}</p>}
              <button type="submit" disabled={sending || cart.length === 0}
                className="w-full mt-2 rounded-full bg-purple-600 text-white py-3.5 font-semibold hover:bg-purple-700 disabled:opacity-40">
                {sending ? 'Enviando...' : 'Dejar listo mi pedido'}
              </button>
            </div>
          </form>
        ) : (
          <form noValidate onSubmit={enviar} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <p className="font-semibold mb-2">¿Cómo lo quieres?</p>
                <div className="grid grid-cols-2 gap-2">
                  {tienda.recoger && (
                    <button type="button" onClick={() => set('tipoEntrega', 'RECOGER')}
                      className={`rounded-xl border-2 p-3 text-left ${form.tipoEntrega === 'RECOGER' ? 'border-purple-600 bg-purple-50' : 'border-gray-200'}`}>
                      <p className="font-semibold">🛍️ Recoger</p><p className="text-xs text-gray-500">En el restaurante</p>
                    </button>
                  )}
                  {tienda.domicilio && (
                    <button type="button" onClick={() => set('tipoEntrega', 'DOMICILIO')}
                      className={`rounded-xl border-2 p-3 text-left ${form.tipoEntrega === 'DOMICILIO' ? 'border-purple-600 bg-purple-50' : 'border-gray-200'}`}>
                      <p className="font-semibold">🛵 A domicilio</p>
                      <p className="text-xs text-gray-500">{Number(tienda.costoEnvio) > 0 ? `Envío ${fmt(tienda.costoEnvio)}` : 'Envío gratis'}</p>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <p className="font-semibold">Tus datos</p>
                <label className="block text-sm text-gray-600">Nombre *
                  <input className={inputCls} maxLength={100} value={form.nombre} onChange={(e) => set('nombre', e.target.value)} autoComplete="name" />
                  {errors.nombre && <span className="text-xs text-red-600">{errors.nombre}</span>}
                </label>
                <label className="block text-sm text-gray-600">Teléfono *
                  <input className={inputCls} type="tel" maxLength={30} value={form.telefono} onChange={(e) => set('telefono', e.target.value)} autoComplete="tel" />
                  {errors.telefono && <span className="text-xs text-red-600">{errors.telefono}</span>}
                </label>
                {form.tipoEntrega === 'DOMICILIO' && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Dirección de entrega</p>
                    <CamposDireccion value={form} errors={errors} inputCls={inputCls} labelCls="block text-sm text-gray-600" idPrefix="web-dir"
                      onChange={(p) => Object.entries(p).forEach(([k, v]) => set(k, v))} />
                    <p className="text-xs text-gray-500 mt-1">Referencias para encontrarte (entre calles, color de la casa…) en los comentarios del pedido.</p>
                  </div>
                )}
              </div>

              <div>
                <p className="font-semibold mb-2">Forma de pago</p>
                <div className="space-y-2">
                  {pagos.map((k) => (
                    <button key={k} type="button" onClick={() => set('metodoPago', k)}
                      className={`w-full rounded-xl border-2 px-3 py-2.5 text-left ${form.metodoPago === k ? 'border-purple-600 bg-purple-50' : 'border-gray-200'}`}>
                      <p className="font-semibold">{PAGO_LABEL[k]}</p>
                      <p className="text-xs text-gray-500">{PAGO_HINT[k]}</p>
                    </button>
                  ))}
                </div>
                {errors.metodoPago && <p className="text-xs text-red-600 mt-1">{errors.metodoPago}</p>}
                {form.metodoPago === 'TRANSFERENCIA' && <TransferenciaInfo tienda={tienda} />}
                {form.metodoPago === 'TRANSFERENCIA' && (
                  <div className="mt-3 rounded-xl border border-gray-200 p-3 space-y-2 text-sm">
                    <p className="font-semibold">¿Ya transferiste? Sube tu comprobante <span className="font-normal text-gray-500">(opcional)</span></p>
                    <p className="text-xs text-gray-500">Si aún no, envía tu pedido y súbelo después desde el seguimiento.</p>
                    {form.tipoEntrega === 'DOMICILIO' && envio > 0 && (
                      <div className="space-y-1">
                        <label className="flex items-center gap-2"><input type="radio" checked={comprobanteIncluyeEnvio} onChange={() => setComprobanteIncluyeEnvio(true)} />
                          Transferí todo ({fmt(totalPedido)})</label>
                        <label className="flex items-center gap-2"><input type="radio" checked={!comprobanteIncluyeEnvio} onChange={() => setComprobanteIncluyeEnvio(false)} />
                          Transferí sin el envío; el envío ({fmt(envio)}) lo pago en efectivo</label>
                      </div>
                    )}
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-full border-2 border-gray-200 font-semibold cursor-pointer hover:border-gray-300">
                      📎 {comprobante ? 'Cambiar foto' : 'Elegir foto del comprobante'}
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
                        const f = e.target.files?.[0]
                        e.target.value = ''
                        if (!f) return
                        if (f.size > 3 * 1024 * 1024) { setComprobanteError('La foto no debe pesar más de 3 MB'); return }
                        setComprobanteError(''); setComprobante(f)
                      }} />
                    </label>
                    {comprobante && (
                      <p className="text-green-700">✓ {comprobante.name}{' '}
                        <button type="button" className="text-gray-500 underline" onClick={() => setComprobante(null)}>Quitar</button>
                      </p>
                    )}
                    {comprobanteError && <p className="text-xs text-red-600">{comprobanteError}</p>}
                  </div>
                )}
                {form.metodoPago === 'EFECTIVO' && (
                  <div className="mt-3 rounded-xl border border-gray-200 p-3 space-y-2">
                    <p className="text-sm font-semibold">¿Con cuánto pagas?</p>
                    <p className="text-xs text-gray-500">Así {form.tipoEntrega === 'DOMICILIO' ? 'el repartidor lleva' : 'tenemos listo'} tu cambio.</p>
                    <div className="flex flex-wrap gap-2">
                      {['exacto', ...billetesQueCubren(totalPedido), 'otro'].map((v) => (
                        <button key={v} type="button" aria-pressed={pagaCon === v}
                          onClick={() => { setPagaCon(v); setErrors((e) => ({ ...e, pagaCon: '' })) }}
                          className={`px-3 py-2 rounded-full text-sm font-semibold border-2 ${pagaCon === v ? 'border-purple-600 bg-purple-50 text-purple-800' : 'border-gray-200 text-gray-700'}`}>
                          {v === 'exacto' ? 'Exacto' : v === 'otro' ? 'Otro monto' : fmt(v).replace('.00', '')}
                        </button>
                      ))}
                    </div>
                    {pagaCon === 'otro' && (
                      <input type="number" inputMode="decimal" min={totalPedido} className={inputCls} placeholder={`Mínimo ${fmt(totalPedido)}`}
                        aria-label="Monto con el que pagas" value={otroMonto}
                        onChange={(e) => { setOtroMonto(e.target.value); setErrors((er) => ({ ...er, pagaCon: '' })) }} />
                    )}
                    {errors.pagaCon
                      ? <p className="text-xs text-red-600">{errors.pagaCon}</p>
                      : cambio > 0 && <p className="text-sm font-semibold text-green-700">Tu cambio: {fmt(cambio)}</p>}
                  </div>
                )}
              </div>

              <label className="block text-sm text-gray-600">Comentarios del pedido (opcional)
                <textarea className={inputCls} rows={2} maxLength={500} value={form.notas} onChange={(e) => set('notas', e.target.value)} />
              </label>
            </div>
            <div className="p-5 border-t border-gray-100 space-y-1.5">
              <div className="flex justify-between text-sm text-gray-600"><span>Productos</span><span>{fmt(total)}</span></div>
              {form.tipoEntrega === 'DOMICILIO' && <div className="flex justify-between text-sm text-gray-600"><span>Envío</span><span>{envio > 0 ? fmt(envio) : 'Gratis'}</span></div>}
              <div className="flex justify-between font-bold text-lg pt-1"><span>Total</span><span>{fmt(total + envio)}</span></div>
              {serverError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{serverError}</p>}
              {correoSinConfirmar && (
                <p className="text-sm text-yellow-900 bg-yellow-50 rounded-lg px-3 py-2">📧 Confirma tu correo para hacer pedidos con tu cuenta (revisa tu bandeja de entrada).</p>
              )}
              <button type="submit" disabled={sending || correoSinConfirmar}
                className="w-full mt-2 rounded-full bg-purple-600 text-white py-3.5 font-semibold hover:bg-purple-700 disabled:opacity-40">
                {sending ? 'Enviando...' : 'Enviar pedido'}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  )
}

function TransferenciaInfo({ tienda }) {
  return (
    <div className="mt-3 rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm text-blue-900 space-y-0.5">
      <p className="font-semibold">Datos para transferir</p>
      {tienda.transferenciaBanco && <p>Banco: <span className="font-medium">{tienda.transferenciaBanco}</span></p>}
      {tienda.transferenciaTitular && <p>Titular: <span className="font-medium">{tienda.transferenciaTitular}</span></p>}
      {tienda.transferenciaClabe && <p>CLABE / cuenta: <span className="font-mono font-semibold select-all">{tienda.transferenciaClabe}</span></p>}
    </div>
  )
}

/**
 * Seguimiento de un pedido enviado: Recibido → En preparación → Listo → Entregado. Se queda
 * visible hasta que se entrega (o se rechaza); solo entonces aparece "Cerrar seguimiento".
 */
function PedidoTracker({ tienda, status, onCerrar, slug, token, onActualizado }) {
  if (!status) return <p className="text-center text-gray-400 py-8 bg-white rounded-2xl border border-gray-100">Cargando tu pedido...</p>
  const rechazado = status.estado === 'RECHAZADO'
  const steps = STEPS.filter((s) => !s.soloDomicilio || status.tipoEntrega === 'DOMICILIO')
    .map((s) => (status.tipoEntrega === 'RECOGER' && s.labelRecoger ? { ...s, label: s.labelRecoger, hint: s.hintRecoger } : s))
  const idx = steps.findIndex((s) => s.key === status.estado)
  const terminado = rechazado || status.estado === 'ENTREGADO'

  return (
    <div>
      <div className={`bg-white rounded-2xl border shadow-sm p-6 ${terminado ? 'border-gray-100' : 'border-green-300'}`}>
        <p className="text-sm text-gray-500">Pedido #{numOrden(status)} · {status.tipoEntrega === 'DOMICILIO' ? '🛵 A domicilio' : '🛍️ Para recoger'}</p>
        {rechazado ? (
          <>
            <h2 className="text-2xl font-bold text-red-700 mt-1">Pedido no aceptado</h2>
            <p className="text-gray-600 mt-2">
              El restaurante no pudo aceptar tu pedido{status.motivoRechazo ? `: ${status.motivoRechazo}` : '.'}
              {tienda.telefono ? ` Si tienes dudas, llámanos al ${tienda.telefono}.` : ''}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold mt-1">{status.buscandoRepartidor ? 'Buscando otro repartidor' : (steps[idx]?.label ?? status.estado)}</h2>
            <p className="text-gray-600 mt-1">{status.buscandoRepartidor ? 'Tu repartidor anterior no pudo llevarlo; en cuanto otro lo tome, sale hacia tu domicilio.' : steps[idx]?.hint}</p>
            <ol className={`mt-6 grid gap-2 ${steps.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
              {steps.map((s, i) => (
                <li key={s.key} className="text-center">
                  <div className={`h-2 rounded-full ${i <= idx ? 'bg-purple-600' : 'bg-gray-200'}`} />
                  <p className={`text-xs mt-2 ${i <= idx ? 'text-purple-700 font-semibold' : 'text-gray-400'}`}>{s.label}</p>
                </li>
              ))}
            </ol>
          </>
        )}

        <div className="mt-6 border-t border-gray-100 pt-4 space-y-2">
          {status.items.map((it, i) => (
            <div key={i} className="flex justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{Number(it.cantidad)}× {it.nombre}</p>
                {it.modificadores.map((m) => <p key={m} className="text-xs text-gray-500">{m}</p>)}
              </div>
              <span>{fmt(it.subtotal)}</span>
            </div>
          ))}
          <div className="flex justify-between font-bold text-lg pt-2 border-t border-gray-100"><span>Total</span><span>{fmt(status.total)}</span></div>
          <p className="text-sm text-gray-500">
            Pago: {PAGO_LABEL[status.metodoPago] ?? status.metodoPago}
            {status.metodoPago === 'EFECTIVO' && status.pagaCon != null && Number(status.pagaCon) > Number(status.total)
              ? ` · pagas con ${fmt(status.pagaCon)} (cambio ${fmt(Number(status.pagaCon) - Number(status.total))})` : ''}
          </p>
          {status.metodoPago === 'TRANSFERENCIA' && !terminado && <TransferenciaInfo tienda={tienda} />}
          {puedeSubirComprobante(status) && slug && token && (
            <ComprobanteTransferencia status={status} onActualizado={onActualizado}
              onSubir={(file, incluyeEnvio) => uploadComprobantePedido(slug, token, file, incluyeEnvio)} />
          )}
        </div>
        {!terminado && <p className="text-xs text-gray-400 mt-4">Se actualiza solo. Este seguimiento se queda aquí hasta que recibas tu pedido.</p>}
        {terminado && (
          <button onClick={onCerrar} className="mt-4 w-full rounded-full border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cerrar seguimiento
          </button>
        )}
      </div>
    </div>
  )
}

/** Sin interfaz: escucha en tiempo real los cambios de UN pedido (por su código) y avisa para recargarlo. */
function SeguimientoEnVivo({ slug, token, onCambio }) {
  usePublicLiveRefresh(`${publicStreamBase(slug)}/seguimiento/${encodeURIComponent(token)}/eventos`, onCambio)
  return null
}

/**
 * Llave aleatoria para Idempotency-Key. crypto.randomUUID solo existe en contexto seguro
 * (HTTPS o localhost); en la red local por IP (http://192.168.x.x) se arma con getRandomValues.
 */
function nuevaLlave() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try { return crypto.randomUUID() } catch { /* contexto no seguro */ }
  }
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

/** Claro / oscuro para el repartidor (preferencia de este dispositivo, igual que en el POS). */
function BotonModo() {
  const { oscuro, setModo } = useModo()
  const etiqueta = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  return (
    <button type="button" onClick={() => setModo(oscuro ? 'light' : 'dark')} aria-label={etiqueta} title={etiqueta}
      className="w-10 h-10 rounded-lg text-lg hover:bg-gray-100 flex items-center justify-center">
      {oscuro ? '☀️' : '🌙'}
    </button>
  )
}
