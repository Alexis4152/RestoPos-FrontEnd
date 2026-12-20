/**
 * Temas de temporada de las pantallas de acceso (uno por mes, siempre sobre la identidad
 * azul Nexora). Son los mismos 12 de Demo PV.
 *
 * `useLoginTheme` elige el tema con el mes ACTUAL en la hora de México (`mexicoNow`), sin
 * depender de la zona horaria del dispositivo: el 1° de cada mes cambia solo. El super
 * admin puede apagarlos desde Mantenimiento (`/api/admin/login-theme`); apagados, la carta
 * se ve sin adornos (`PLAIN_THEME`).
 *
 * Cada tema define:
 * - `tag`, `title`, `sub`: textos del "Especial del mes" de la carta (festejo y fecha).
 * - `ink`: color del festejo SOBRE EL PAPEL de la carta (pasa contraste 4.5:1); también tiñe
 *   el listón separador.
 * - `glow`: brillo de color detrás de la carta.
 * - `particles`: lo que cae (formas de `SHAPES`, colores, tamaño y cantidad).
 * - `hang`: lo que cuelga arriba (formas, colores y si lleva brillo) — o `picado`: colores
 *   del papel picado (septiembre y noviembre), que ocupa todo el ancho de arriba.
 * - `icon`: trazo del ícono del festejo.
 */

export const MEXICO_TZ = 'America/Mexico_City'

/** Partes de la fecha/hora actual en la hora de México. */
export function mexicoNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: MEXICO_TZ,
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') }
}

/** Día del Padre en México: tercer domingo de junio del año dado. */
function fathersDay(year) {
  const firstWeekday = new Date(Date.UTC(year, 5, 1)).getUTCDay() // 0 = domingo
  const firstSunday = 1 + ((7 - firstWeekday) % 7)
  return firstSunday + 14
}

export const SHAPES = {
  circle: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z',
  heart: 'M12 21s-8.5-5.6-8.5-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.8C20.5 15.4 12 21 12 21z',
  star: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z',
  petal: 'M12 2C18 8 18 16 12 22C6 16 6 8 12 2z',
  bit: 'M9 3h6v18H9z',
  balloon: 'M12 2c4.5 0 7.5 3.5 7.5 8 0 5-4 9-7.5 9S4.5 15 4.5 10C4.5 5.5 7.5 2 12 2zM11 19h2l.6 2.5h-3.2z',
  flower: 'M12 2a3.5 3.5 0 0 1 3.5 3.5c0 1.6-1.3 3-3.5 4.5C9.8 8.5 8.5 7.1 8.5 5.5A3.5 3.5 0 0 1 12 2zM12 22a3.5 3.5 0 0 1-3.5-3.5c0-1.6 1.3-3 3.5-4.5 2.2 1.5 3.5 2.9 3.5 4.5A3.5 3.5 0 0 1 12 22zM2 12a3.5 3.5 0 0 1 3.5-3.5c1.6 0 3 1.3 4.5 3.5-1.5 2.2-2.9 3.5-4.5 3.5A3.5 3.5 0 0 1 2 12zM22 12a3.5 3.5 0 0 1-3.5 3.5c-1.6 0-3-1.3-4.5-3.5 1.5-2.2 2.9-3.5 4.5-3.5A3.5 3.5 0 0 1 22 12z',
  crown: 'M3 8l4.5 4L12 4l4.5 8L21 8l-2 11H5z',
  tie: 'M10 2h4l-1 3.5 3 11-4 5.5-4-5.5 3-11z',
  pencil: 'M10 2h4v15l-2 5-2-5z',
  pumpkin: 'M11 2h2v5h-2zM12 6C7 6 3 9 3 14s4 8 9 8 9-3 9-8-4-8-9-8z',
  bat: 'M2 9c3 0 4 2 5 4 1-2 2-3 3-3l2-3 2 3c1 0 2 1 3 3 1-2 2-4 5-4-2 2-2 5-1 8-2-1-4-1-5 0-1-1-2-2-4-2s-3 1-4 2c-1-1-3-1-5 0 1-3 1-6-1-8z',
}

const ICONS = {
  crown: SHAPES.crown,
  heart: SHAPES.heart,
  tie: SHAPES.tie,
  flower: 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3',
  kite: 'M12 2l7 8-7 12-7-12zM5 10h14M12 2v20',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  book: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  flame: 'M12 22a6 6 0 0 0 6-6c0-4-3-6-4-9-1 2-2 3-3 3 0-2-1-4-1-5-3 3-4 7-4 11a6 6 0 0 0 6 6z',
  gift: 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9c-2-4-6-4-6-1s6 1 6 1zM12 9c2-4 6-4 6-1s-6 1-6 1z',
}

/** Carta sin adornos: cuando el super admin apaga los temas de temporada. */
export const PLAIN_THEME = { month: 0, plain: true, ink: '#155dea', glow: 'rgba(29,99,240,.12)' }

/**
 * Tema del mes indicado (1–12). `year` solo se usa en los textos que dependen del año
 * (Día del Padre, Navidad).
 */
export function getMonthTheme(month, year) {
  const S = SHAPES
  const themes = {
    1: { tag: 'DÍA DE REYES', title: 'Feliz Día de Reyes', sub: '6 de enero', ink: '#b45309', glow: 'rgba(251,191,36,.16)',
      particles: { shapes: [S.star], colors: ['#fcd34d', '#fde68a', '#ffffff'], min: 6, max: 12, count: 32 },
      hang: { shapes: [S.crown, S.star, S.star], colors: ['#fbbf24', '#fde68a', '#f59e0b'] }, icon: ICONS.crown },
    2: { tag: 'AMOR Y AMISTAD', title: 'Feliz Día del Amor y la Amistad', sub: '14 de febrero', ink: '#be185d', glow: 'rgba(236,72,153,.18)',
      particles: { shapes: [S.heart], colors: ['#f472b6', '#fb7185', '#fbcfe8'], min: 8, max: 15, count: 30 },
      hang: { shapes: [S.heart], colors: ['#ec4899', '#f472b6', '#fda4af'], shine: true }, icon: ICONS.heart },
    3: { tag: 'PRIMAVERA', title: '¡Llegó la primavera!', sub: '20 de marzo', ink: '#6d28d9', glow: 'rgba(139,92,246,.2)',
      particles: { shapes: [S.petal], colors: ['#a78bfa', '#c4b5fd', '#ddd6fe'], min: 8, max: 14, count: 36 },
      hang: { shapes: [S.flower], colors: ['#8b5cf6', '#c4b5fd', '#a78bfa'] }, icon: ICONS.flower },
    4: { tag: 'DÍA DEL NIÑO', title: '¡Feliz Día del Niño!', sub: '30 de abril', ink: '#0e7490', glow: 'rgba(6,182,212,.18)',
      particles: { shapes: [S.bit], colors: ['#f472b6', '#facc15', '#34d399', '#60a5fa', '#f97316'], min: 6, max: 11, count: 40 },
      hang: { shapes: [S.balloon], colors: ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#f97316'], shine: true }, icon: ICONS.kite },
    5: { tag: 'DÍA DE LAS MADRES', title: 'Feliz Día de las Madres', sub: '10 de mayo', ink: '#be123c', glow: 'rgba(244,63,94,.18)',
      particles: { shapes: [S.petal], colors: ['#fb7185', '#fda4af', '#ffe4e6'], min: 8, max: 14, count: 36 },
      hang: { shapes: [S.flower, S.heart], colors: ['#fb7185', '#f43f5e', '#fecdd3'] }, icon: ICONS.heart },
    6: { tag: 'DÍA DEL PADRE', title: 'Feliz Día del Padre', sub: `${fathersDay(year)} de junio`, ink: '#1e40af', glow: 'rgba(96,165,250,.18)',
      particles: { shapes: [S.star, S.bit], colors: ['#93c5fd', '#cbd5e1', '#60a5fa'], min: 5, max: 10, count: 32 },
      hang: { shapes: [S.tie, S.star, S.tie], colors: ['#3b82f6', '#cbd5e1', '#1d4ed8'] }, icon: ICONS.tie },
    7: { tag: 'VACACIONES', title: '¡Felices vacaciones!', sub: 'Temporada de verano', ink: '#0369a1', glow: 'rgba(56,189,248,.2)',
      particles: { shapes: [S.circle], colors: ['#bae6fd', '#e0f2fe', '#ffffff'], min: 4, max: 9, count: 36 },
      hang: { shapes: [S.star], colors: ['#fb923c', '#fdba74', '#fbbf24'] }, icon: ICONS.sun },
    8: { tag: 'REGRESO A CLASES', title: 'Regreso a clases', sub: 'Temporada escolar', ink: '#a16207', glow: 'rgba(250,204,21,.14)',
      particles: { shapes: [S.bit], colors: ['#fde047', '#ffffff', '#93c5fd'], min: 5, max: 9, count: 36 },
      hang: { shapes: [S.pencil], colors: ['#facc15', '#f97316', '#60a5fa'] }, icon: ICONS.book },
    9: { tag: 'FIESTAS PATRIAS', title: '¡Viva México!', sub: '15 y 16 de septiembre', ink: '#15803d', glow: 'rgba(34,197,94,.15)',
      particles: { shapes: [S.bit], colors: ['#22c55e', '#ffffff', '#ef4444'], min: 6, max: 10, count: 36 },
      picado: ['#16a34a', '#f8fafc', '#dc2626'], icon: ICONS.bell },
    10: { tag: 'HALLOWEEN', title: 'Feliz Halloween', sub: '31 de octubre', ink: '#c2410c', glow: 'rgba(249,115,22,.16)',
      particles: { shapes: [S.bat], colors: ['#a78bfa', '#94a3b8', '#c4b5fd'], min: 12, max: 22, count: 18 },
      hang: { shapes: [S.pumpkin], colors: ['#f97316', '#fb923c', '#ea580c'] }, icon: ICONS.moon },
    11: { tag: 'DÍA DE MUERTOS', title: 'Día de Muertos', sub: '1 y 2 de noviembre', ink: '#c2410c', glow: 'rgba(249,115,22,.16)',
      particles: { shapes: [S.petal], colors: ['#f97316', '#fb923c', '#facc15'], min: 7, max: 13, count: 36 },
      picado: ['#f97316', '#ec4899', '#a855f7', '#facc15', '#22c55e'], icon: ICONS.flame },
    12: { tag: 'NAVIDAD', title: 'Felices fiestas', sub: `Temporada navideña ${year}`, ink: '#1d4ed8', glow: 'rgba(29,99,240,.18)',
      particles: { shapes: [S.circle], colors: ['#ffffff'], min: 2, max: 6, count: 50 },
      hang: { shapes: [S.circle], colors: ['#1d63f0', '#cbd5e1', '#fbbf24', '#cbd5e1', '#3b82f6', '#fbbf24'], shine: true }, icon: ICONS.gift },
  }
  return { month, ...themes[month] }
}
