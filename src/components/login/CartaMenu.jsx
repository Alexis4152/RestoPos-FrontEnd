import { useEffect, useRef, useState } from 'react'
import { MEXICO_TZ } from '../../utils/loginThemes'

/** Lo que incluye RestoPOS, servido como una carta: un tiempo por pestaña. */
const TIEMPOS = [
  {
    label: 'Entradas', nota: 'Para recibir a tus clientes', platillos: [
      { nombre: 'Reservaciones', tag: 'AGENDA', desc: 'La mesa lista cuando llega tu cliente' },
      { nombre: 'Mesas y comensales', tag: 'SALA', desc: 'En tiempo real, de cada tienda' },
    ],
  },
  {
    label: 'Plato fuerte', nota: 'Para servir sin perder una orden', platillos: [
      { nombre: 'Cocina', tag: 'COMANDAS', desc: 'Cada orden llega directo a su estación' },
      { nombre: 'Pedidos de tu página web', tag: 'WEB', desc: 'Tu menú en línea, conectado a la cocina' },
      { nombre: 'A domicilio', tag: 'REPARTO', desc: 'Cada pedido con su repartidor' },
    ],
  },
  {
    label: 'Postre', nota: 'Para cerrar el día en orden', platillos: [
      { nombre: 'La cuenta de cada mesa', tag: 'COBRO', desc: 'Lista para cobrar cuando la pidan' },
      { nombre: 'Cortes de caja', tag: 'CAJA', desc: 'De cada tienda, al cierre del día' },
    ],
  },
]

/** Cada cuánto pasa sola la página de la carta. */
const CAMBIO_MS = 7000
const ESTRELLA = 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z'
const PAUSA = 'M7 5h4v14H7zM13 5h4v14h-4z'
const PLAY = 'M8 5l11 7-11 7z'

function hoyEnMexico() {
  const t = new Intl.DateTimeFormat('es-MX', { timeZone: MEXICO_TZ, weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date()).replace(',', '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Página izquierda de la carta de las pantallas de acceso: "Menú del día" con la fecha de hoy
 * (hora de México), lo que incluye RestoPOS por tiempos (Entradas, Plato fuerte, Postre) y,
 * con el tema de temporada, el "Especial del mes". La página pasa sola cada 7 s; se pausa con
 * el botón, al elegir un tiempo o con "reducir movimiento" del sistema. Las pestañas se
 * recorren con las flechas, Inicio y Fin (patrón de pestañas WAI-ARIA).
 *
 * @param {{ theme: object }} props tema de `useLoginTheme`.
 */
export default function CartaMenu({ theme }) {
  const [tab, setTab] = useState(0)
  const [vuelta, setVuelta] = useState(0) // reinicia la animación de hoja al cambiar
  const [auto, setAuto] = useState(() => !reduceMotion())
  const tabsRef = useRef([])

  useEffect(() => {
    if (!auto) return undefined
    const id = setInterval(() => {
      setTab((t) => (t + 1) % TIEMPOS.length)
      setVuelta((v) => v + 1)
    }, CAMBIO_MS)
    return () => clearInterval(id)
  }, [auto])

  function ir(i, enfocar = false) {
    setAuto(false)
    if (i !== tab) { setTab(i); setVuelta((v) => v + 1) }
    if (enfocar) tabsRef.current[i]?.focus()
  }

  function onKeyDown(e) {
    const n = TIEMPOS.length
    const destino = { ArrowRight: (tab + 1) % n, ArrowLeft: (tab + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (destino === undefined) return
    e.preventDefault()
    ir(destino, true)
  }

  const tiempo = TIEMPOS[tab]
  const autoLabel = auto ? 'Pausar el cambio automático de la carta' : 'Reanudar el cambio automático de la carta'

  return (
    <section aria-label="Lo que incluye RestoPOS" className="carta-pagina carta-pagina-izq">
      {/* Listón separador de página, en el color del mes */}
      <div aria-hidden="true" className="carta-liston" style={{ '--liston': theme.ink }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={theme.plain ? ESTRELLA : theme.icon} />
        </svg>
      </div>

      <div className="flex items-baseline justify-between gap-3 pr-11">
        <p className="carta-antetitulo" style={{ color: '#155dea' }}>MENÚ DEL DÍA</p>
        <p className="carta-serif italic text-[15px]" style={{ color: '#6b5f48' }}>{hoyEnMexico()}</p>
      </div>
      <p className="carta-serif mt-2.5 text-[30px] sm:text-[34px] leading-[1.1] font-bold">Todo tu restaurante,<br />mesa por mesa.</p>

      <div className="flex items-center gap-5 mt-5 border-b" style={{ borderColor: '#ddd4c2' }}>
        <div role="tablist" aria-label="Tiempos de la carta" className="flex gap-5">
          {TIEMPOS.map((t, i) => (
            <button
              key={t.label}
              ref={(el) => { tabsRef.current[i] = el }}
              type="button"
              role="tab"
              id={`carta-tab-${i}`}
              aria-selected={i === tab}
              aria-controls="carta-panel"
              tabIndex={i === tab ? 0 : -1}
              onClick={() => ir(i)}
              onKeyDown={onKeyDown}
              className="carta-tab"
            >
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setAuto((a) => !a)} aria-label={autoLabel} title={autoLabel} className="carta-pausa">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d={auto ? PAUSA : PLAY} /></svg>
        </button>
      </div>

      <div key={vuelta} id="carta-panel" role="tabpanel" aria-labelledby={`carta-tab-${tab}`}
        className={`flex-1 flex flex-col gap-4 pt-5 min-h-[236px] ${vuelta ? 'carta-hoja' : ''}`}>
        <p className="carta-serif italic text-[15px]" style={{ color: '#6b5f48' }}>{tiempo.nota}</p>
        {tiempo.platillos.map((p) => (
          <div key={p.nombre} className="carta-platillo">
            <div className="flex items-baseline gap-2">
              <span className="carta-serif text-[19px] font-bold" style={{ color: '#0b1530' }}>{p.nombre}</span>
              <span aria-hidden="true" className="carta-puntos" />
              <span className="text-xs font-bold tracking-[.08em]" style={{ color: '#155dea' }}>{p.tag}</span>
            </div>
            <p className="text-[13px] mt-0.5" style={{ color: '#5b6478' }}>{p.desc}</p>
          </div>
        ))}
      </div>

      {!theme.plain && (
        <div className="mt-4 flex items-center gap-3.5 rounded-[10px] px-3.5 py-3" style={{ border: `1.5px dashed ${theme.ink}`, color: theme.ink }}>
          <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
            <path d={theme.icon} />
          </svg>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[.2em]">ESPECIAL DEL MES · {theme.sub}</p>
            <p className="carta-serif text-xl font-bold">{theme.title}</p>
          </div>
        </div>
      )}
    </section>
  )
}
