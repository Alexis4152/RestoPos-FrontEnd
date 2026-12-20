import { maintenanceNoticeParts } from '../../utils/maintenanceMessages'

const NEXORA_BLUE = '#155dea'
const CLOCK = 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z'

/**
 * Aviso de mantenimiento del Login en formato calendario (el mismo de Demo PV), sobre la
 * página de la carta.
 * - Programado: toma el color (`ink`) y el ícono del tema del mes; con los temas apagados
 *   (`theme.plain`) queda en el azul Nexora, sin ícono.
 * - En curso (solo lo ve el super admin con ?admin): siempre en rojo, sin importar el mes.
 */
export default function MaintenanceNotice({ maintenance: mw, active, theme }) {
  const p = maintenanceNoticeParts(mw.startAt, mw.endAt, active)
  const accent = active ? '#dc2626' : theme.plain ? NEXORA_BLUE : theme.ink
  const ink = active ? '#b91c1c' : theme.plain ? NEXORA_BLUE : theme.ink

  return (
    <div
      role="status"
      className="relative overflow-hidden w-full flex gap-3.5 rounded-[14px] p-3 text-left"
      style={{ background: '#ffffff', color: '#0f172a', border: '1px solid #e2d9c6', boxShadow: '0 12px 24px -18px rgba(11,21,48,.55)' }}
    >
      {!theme.plain && theme.icon && (
        <svg aria-hidden="true" width="92" height="92" viewBox="0 0 24 24" fill="none" stroke={theme.ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          className="pointer-events-none absolute" style={{ right: -14, bottom: -18, opacity: 0.1 }}>
          <path d={theme.icon} />
        </svg>
      )}

      <div aria-hidden="true" className="flex-none flex flex-col text-center overflow-hidden rounded-[10px]" style={{ width: 62, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
        <div style={{ background: accent, color: '#fff', fontSize: 10.5, fontWeight: 700, letterSpacing: '.12em', padding: '4px 0' }}>{p.tileTop}</div>
        <div className="flex-1 flex flex-col justify-center" style={{ padding: '4px 0' }}>
          <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1 }}>{p.dayNum}</div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748b', letterSpacing: '.08em', marginTop: 3 }}>{p.dayAbbr}</div>
        </div>
      </div>

      <div className="relative min-w-0 flex-1" style={{ padding: '1px 2px' }}>
        <div className="flex items-center gap-1.5" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.14em', color: ink }}>
          {active && <span className="login-live inline-block rounded-full" style={{ width: 7, height: 7, background: '#dc2626' }} />}
          {p.eyebrow}
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{p.title}</div>
        <div className="flex items-center gap-1.5" style={{ marginTop: 4, fontSize: 13, color: '#334155' }}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-none"><path d={CLOCK} /></svg>
          <span>{p.range}</span>
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45, color: '#64748b' }}>{p.body}</p>
      </div>
    </div>
  )
}
