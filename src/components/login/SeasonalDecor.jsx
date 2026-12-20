import { useMemo } from 'react'

// Seis puntos fijos de donde cuelgan los adornos (izquierda y derecha, lejos del ticket):
// [posición horizontal, largo del hilo en px, tamaño del adorno en px].
const HANG_SPOTS = [['8%', 90, 46], ['15%', 150, 32], ['22%', 60, 26], ['78%', 70, 28], ['85%', 140, 48], ['92%', 84, 30]]
const SHINE = 'M8.5 6.5a2 2 0 1 0 0.01 0z'

// Pseudoaleatorio determinista: mismas posiciones en cada render (sin "saltos").
function rand(i, k, seed) {
  const x = Math.sin(i * 12.9898 + k * 78.233 + seed) * 43758.5453
  return ((x % 1) + 1) % 1
}

/**
 * Adornos de fondo del tema del mes: lo que cae (nieve, pétalos, corazones…), lo que cuelga
 * arriba a los lados (esferas, globos, coronas…) o el papel picado de lado a lado. Todo es
 * decorativo (`aria-hidden`) y no recibe clics; las animaciones se apagan con "reducir
 * movimiento" del sistema (ver `.login-*` en index.css).
 *
 * @param {{ theme: object }} props tema de `getMonthTheme`.
 */
export default function SeasonalDecor({ theme }) {
  const particles = useMemo(() => {
    const p = theme.particles
    if (!p) return []
    return Array.from({ length: p.count }, (_, i) => ({
      left: `${(rand(i, 2, theme.month) * 100).toFixed(1)}%`,
      top: `${(rand(i, 3, theme.month) * 100).toFixed(1)}%`,
      size: p.min + rand(i, 1, theme.month) * (p.max - p.min),
      opacity: 0.35 + rand(i, 4, theme.month) * 0.45,
      duration: `${(10 + rand(i, 5, theme.month) * 12).toFixed(1)}s`,
      delay: `${(-rand(i, 6, theme.month) * 20).toFixed(1)}s`,
      rotate: `${Math.round(rand(i, 7, theme.month) * 360)}deg`,
      d: p.shapes[i % p.shapes.length],
      fill: p.colors[i % p.colors.length],
    }))
  }, [theme])

  const flags = useMemo(() => {
    if (!theme.picado) return []
    return Array.from({ length: 19 }, (_, i) => {
      const t = (i + 0.5) / 19
      return {
        left: `${(t * 100).toFixed(2)}%`,
        top: `${(10 + 100 * t * (1 - t) - 3).toFixed(1)}px`, // sigue la curva del hilo
        fill: theme.picado[i % theme.picado.length],
        rotate: `${((t - 0.5) * -8).toFixed(1)}deg`,
      }
    })
  }, [theme])

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p, i) => (
        <div
          key={i}
          className="login-fall absolute"
          style={{ left: p.left, top: p.top, opacity: p.opacity, animationDuration: p.duration, animationDelay: p.delay }}
        >
          <svg width={p.size} height={p.size} viewBox="0 0 24 24" style={{ display: 'block', transform: `rotate(${p.rotate})` }}>
            <path d={p.d} fill={p.fill} fillRule="evenodd" />
          </svg>
        </div>
      ))}

      {theme.hang && (
        <div className="login-hangers absolute inset-x-0 top-0 h-64">
          {HANG_SPOTS.map(([left, len, size], i) => {
            const fill = theme.hang.colors[i % theme.hang.colors.length]
            return (
              <div
                key={i}
                className="login-swing absolute top-0 flex flex-col items-center"
                style={{ left, animationDelay: `${-i * 0.8}s` }}
              >
                <div style={{ width: 1, height: len, background: 'rgba(226,232,240,.45)' }} />
                <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', marginTop: -2, filter: `drop-shadow(0 0 12px ${fill})` }}>
                  <path d={theme.hang.shapes[i % theme.hang.shapes.length]} fill={fill} fillRule="evenodd" />
                  {theme.hang.shine && <path d={SHINE} fill="#ffffff" fillOpacity=".35" />}
                </svg>
              </div>
            )
          })}
        </div>
      )}

      {theme.picado && (
        <div className="absolute inset-x-0 top-0" style={{ height: 110 }}>
          <svg width="100%" height="60" viewBox="0 0 1440 60" preserveAspectRatio="none" className="absolute inset-0">
            <path d="M0,10 Q720,60 1440,10" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
          </svg>
          {flags.map((f, i) => (
            <div
              key={i}
              className="login-flag absolute"
              style={{ width: 56, height: 66, marginLeft: -28, left: f.left, top: f.top, background: f.fill, transform: `rotate(${f.rotate})` }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
