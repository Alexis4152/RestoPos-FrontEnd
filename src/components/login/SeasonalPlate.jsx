import { SHAPES } from '../../utils/loginThemes'

/*
 * Ilustración de cada mes "servida en plato", junto al título de las pantallas de acceso
 * (ver `AuthLayout`). Son los mismos dibujos del Login del punto de venta, planos en un
 * lienzo de 360×280 pensado para fondo oscuro: por eso el centro del plato es azul marino.
 */
const FLOWER_SPECS = [
  [96, 76, 2.1, '#e11d48'], [144, 40, 2.3, '#fb7185'], [196, 54, 2.1, '#f43f5e'], [128, 96, 1.7, '#fda4af'],
]

const BURST = 'M0 -34 L0 -12 M0 34 L0 12 M-34 0 L-12 0 M34 0 L12 0 M-24 -24 L-9 -9 M24 24 L9 9 M-24 24 L-9 9 M24 -24 L9 -9'
const SPARKLE = 'M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2Z'

function Reindeer({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="20" ry="8" fill="#8b5a3c" />
      <path d="M14 -3 L22 -16 L31 -17 L33 -13 L26 -11 L20 -1 Z" fill="#8b5a3c" />
      <path d="M24 -16 l-3 -9 M24 -16 l6 -8 M22 -21 l-5 -1 M28 -21 l5 -2 M-16 3 l-12 5 M-11 5 l-9 9 M13 4 l11 6 M9 6 l7 10 M-20 -2 l-6 -3" stroke="#8b5a3c" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </g>
  )
}

const ART = {
  // Enero: rosca de reyes y corona
  1: (
    <>
      <ellipse cx="180" cy="258" rx="140" ry="13" fill="#000" opacity=".28" />
      <path fillRule="evenodd" fill="#9a4f16" d="M50 206 a130 52 0 1 0 260 0 a130 52 0 1 0 -260 0z M106 206 a74 22 0 1 0 148 0 a74 22 0 1 0 -148 0z" />
      <path fillRule="evenodd" fill="#d98b3a" d="M50 194 a130 52 0 1 0 260 0 a130 52 0 1 0 -260 0z M106 194 a74 22 0 1 0 148 0 a74 22 0 1 0 -148 0z" />
      <rect x="163" y="148" width="34" height="11" rx="5" fill="#dc2626" />
      <rect x="98" y="156" width="32" height="11" rx="5" fill="#16a34a" transform="rotate(-18 114 161)" />
      <rect x="230" y="156" width="32" height="11" rx="5" fill="#f59e0b" transform="rotate(18 246 161)" />
      <rect x="58" y="186" width="30" height="11" rx="5" fill="#dc2626" transform="rotate(-70 73 191)" />
      <rect x="272" y="186" width="30" height="11" rx="5" fill="#16a34a" transform="rotate(70 287 191)" />
      <rect x="112" y="224" width="32" height="11" rx="5" fill="#f59e0b" transform="rotate(12 128 229)" />
      <rect x="214" y="224" width="32" height="11" rx="5" fill="#dc2626" transform="rotate(-12 230 229)" />
      {[[150, 163], [210, 163], [80, 214], [280, 214], [180, 236]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3" fill="#fff7ed" />)}
      <g transform="translate(130 18)">
        <path d="M0 70 L6 16 L28 44 L50 4 L72 44 L94 16 L100 70 Z" fill="#fbbf24" />
        <rect x="-2" y="68" width="104" height="16" rx="3" fill="#f59e0b" />
        <circle cx="25" cy="76" r="5" fill="#dc2626" /><circle cx="50" cy="76" r="5" fill="#16a34a" /><circle cx="75" cy="76" r="5" fill="#2563eb" />
        <circle cx="6" cy="16" r="5" fill="#fde68a" /><circle cx="50" cy="4" r="6" fill="#fde68a" /><circle cx="94" cy="16" r="5" fill="#fde68a" />
      </g>
    </>
  ),
  // Febrero: corazones con la flecha de Cupido
  2: (
    <>
      <path d="M34 236 L300 60" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
      <path transform="translate(40 110) scale(4.6)" d={SHAPES.heart} fill="#f43f5e" />
      <path transform="translate(95 30) scale(8)" d={SHAPES.heart} fill="#ec4899" />
      <path d="M232 105 L300 60" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
      <path d="M310 53 L283 60 L293 75 Z" fill="#fde68a" />
      <path d="M34 236 l-16 -2 l7 -9 l15 2z" fill="#f9a8d4" /><path d="M34 236 l-2 16 l9 -7 l-2 -15z" fill="#f9a8d4" />
      <path transform="translate(70 60)" d={SPARKLE} fill="#fff" />
      <path transform="translate(290 150)" d={SPARKLE} fill="#fbcfe8" />
      <path transform="translate(250 30) scale(.7)" d={SPARKLE} fill="#fff" />
    </>
  ),
  // Marzo: jacaranda en flor
  3: (
    <>
      <ellipse cx="180" cy="262" rx="150" ry="12" fill="#a78bfa" opacity=".45" />
      <path d="M176 262 C178 226 168 196 150 168" stroke="#5b3a29" strokeWidth="16" strokeLinecap="round" fill="none" />
      <path d="M172 222 C192 196 212 178 236 156 M160 198 C146 180 124 168 100 156" stroke="#5b3a29" strokeWidth="9" strokeLinecap="round" fill="none" />
      {[[110, 132, 40, '#8b5cf6'], [80, 160, 28, '#c4b5fd'], [162, 100, 52, '#a78bfa'], [224, 116, 46, '#8b5cf6'], [264, 146, 32, '#c4b5fd'], [190, 142, 38, '#7c3aed'], [138, 150, 28, '#a78bfa']]
        .map(([cx, cy, r, fill]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={fill} />)}
      {[[120, 96, 5], [200, 80, 5], [246, 128, 4], [160, 130, 4]].map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#ede9fe" />)}
      <circle cx="80" cy="258" r="4" fill="#c4b5fd" /><circle cx="250" cy="262" r="4" fill="#c4b5fd" /><circle cx="290" cy="256" r="3" fill="#ddd6fe" />
    </>
  ),
  // Abril: papalote y trompo
  4: (
    <>
      <path d="M210 120 Q140 200 70 200" stroke="#e2e8f0" strokeWidth="1.5" fill="none" />
      <g transform="translate(160 10)">
        <path d="M60 0 L110 60 L60 150 L10 60 Z" fill="#f59e0b" />
        <path d="M60 0 L110 60 L60 60 Z" fill="#ef4444" /><path d="M10 60 L60 150 L60 60 Z" fill="#ef4444" />
        <path d="M60 0 V150 M10 60 H110" stroke="#fff7ed" strokeWidth="2" />
        <path d="M60 150 q-20 20 -8 40 t-14 40" stroke="#fde68a" strokeWidth="2" fill="none" />
        <path d="M54 172 l-10 -4 l2 10z M54 172 l10 -4 l-2 10z" fill="#22c55e" />
        <path d="M50 206 l-10 -4 l2 10z M50 206 l10 -4 l-2 10z" fill="#3b82f6" />
      </g>
      <g transform="translate(50 186)">
        <rect x="24" y="-12" width="12" height="12" rx="2" fill="#92400e" />
        <path d="M0 0 h60 q0 30 -30 62 q-30 -32 -30 -62z" fill="#dc2626" />
        <path d="M3 14 h54" stroke="#fbbf24" strokeWidth="5" /><path d="M11 32 h38" stroke="#16a34a" strokeWidth="5" />
        <path d="M30 62 v12" stroke="#94a3b8" strokeWidth="3" />
      </g>
    </>
  ),
  // Mayo: ramo de flores con tarjeta
  5: (
    <>
      <path d="M180 200 L120 100 M180 200 L170 70 M180 200 L220 80 M180 200 L150 120 M180 200 L205 118" stroke="#15803d" strokeWidth="4" />
      <ellipse cx="140" cy="140" rx="22" ry="9" fill="#22c55e" transform="rotate(-30 140 140)" />
      <ellipse cx="218" cy="132" rx="22" ry="9" fill="#22c55e" transform="rotate(30 218 132)" />
      {FLOWER_SPECS.map(([x, y, s, fill]) => (
        <g key={`${x}-${y}`}>
          <path transform={`translate(${x} ${y}) scale(${s})`} d={SHAPES.flower} fill={fill} />
          <circle cx={x + 12 * s} cy={y + 12 * s} r={s > 2 ? 5 : 4} fill="#fde68a" />
        </g>
      ))}
      <path d="M120 150 L240 150 L180 272 Z" fill="#f9a8d4" /><path d="M120 150 L180 272 L158 150 Z" fill="#f472b6" />
      <ellipse cx="166" cy="204" rx="16" ry="9" fill="#e11d48" transform="rotate(-20 166 204)" />
      <ellipse cx="194" cy="204" rx="16" ry="9" fill="#e11d48" transform="rotate(20 194 204)" />
      <circle cx="180" cy="206" r="7" fill="#be123c" />
      <g transform="rotate(8 280 190)">
        <rect x="244" y="166" width="76" height="48" rx="4" fill="#fff" />
        <text x="282" y="196" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="18" fontWeight="700" fill="#be123c">Mamá</text>
      </g>
    </>
  ),
  // Junio: taza de papá con bigote y corbata
  6: (
    <>
      <path d="M120 108 q-10 -15 0 -30 q10 -15 0 -30 M155 108 q-10 -15 0 -30 q10 -15 0 -30 M190 108 q-10 -15 0 -30 q10 -15 0 -30" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".55" />
      <path d="M220 146 h16 a30 30 0 0 1 0 60 h-16" stroke="#f1f5f9" strokeWidth="14" fill="none" />
      <rect x="88" y="120" width="134" height="136" rx="14" fill="#f1f5f9" />
      <rect x="88" y="150" width="134" height="42" fill="#1e293b" />
      <text x="155" y="179" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="24" fontWeight="800" fill="#fbbf24" letterSpacing="2">PAPÁ</text>
      <path transform="translate(125 206)" d="M30 10 q-12 -14 -26 -4 q-6 6 -4 12 q10 -6 18 -2 q8 4 12 -6 q4 10 12 6 q8 -4 18 2 q2 -6 -4 -12 q-14 -10 -26 4z" fill="#1e293b" />
      <g transform="translate(250 78) rotate(12 36 72)">
        <path transform="scale(6)" d={SHAPES.tie} fill="#d97706" />
        <path d="M64 60 L84 50 M66 84 L90 72 M66 108 L90 96" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  ),
  // Julio: playa con sombrilla
  7: (
    <>
      <circle cx="280" cy="70" r="44" fill="#fbbf24" />
      <path d="M0 196 Q60 182 120 196 T240 196 T360 196 V280 H0Z" fill="#0ea5e9" opacity=".9" />
      <path d="M20 214 q20 -8 40 0 M150 220 q20 -8 40 0 M270 210 q20 -8 40 0" stroke="#e0f2fe" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M0 252 Q180 222 360 252 V280 H0Z" fill="#fcd34d" />
      <path d="M150 256 L190 120" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />
      <g transform="rotate(-12 190 120)">
        <path d="M110 120 A80 80 0 0 1 270 120 Z" fill="#ef4444" />
        <path d="M190 120 L125.3 73 A80 80 0 0 1 165.3 43.9 Z" fill="#fff" />
        <path d="M190 120 L214.7 43.9 A80 80 0 0 1 254.7 73 Z" fill="#fff" />
      </g>
      <circle cx="86" cy="246" r="16" fill="#fff" />
      <path d="M86 230 A16 16 0 0 1 102 246 L86 246Z" fill="#f97316" /><path d="M86 262 A16 16 0 0 1 70 246 L86 246Z" fill="#06b6d4" />
    </>
  ),
  // Agosto: libros, manzana y lápiz
  8: (
    <>
      <rect x="74" y="214" width="210" height="34" rx="4" fill="#dc2626" /><rect x="80" y="219" width="196" height="6" fill="#fee2e2" />
      <rect x="92" y="180" width="180" height="34" rx="4" fill="#16a34a" /><rect x="98" y="185" width="166" height="6" fill="#dcfce7" />
      <rect x="82" y="146" width="196" height="34" rx="4" fill="#f59e0b" /><rect x="88" y="151" width="182" height="6" fill="#fef3c7" />
      <path transform="translate(0 -12)" d="M180 112 c-22 -12 -44 4 -40 28 c4 24 24 34 40 26 c16 8 36 -2 40 -26 c4 -24 -18 -40 -40 -28z" fill="#ef4444" />
      <path d="M180 100 q2 -12 10 -16" stroke="#78350f" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="198" cy="90" rx="12" ry="6" fill="#22c55e" transform="rotate(-25 198 90)" />
      <g transform="translate(290 40) rotate(28)">
        <rect x="0" y="-14" width="16" height="12" rx="2" fill="#f472b6" /><rect x="0" y="-4" width="16" height="6" fill="#94a3b8" />
        <rect x="0" y="0" width="16" height="110" fill="#facc15" />
        <path d="M0 110 L8 132 L16 110Z" fill="#fde68a" /><path d="M5 124 L8 132 L11 124Z" fill="#1f2937" />
      </g>
    </>
  ),
  // Septiembre: campana y fuegos artificiales
  9: (
    <>
      <g transform="translate(70 66)" stroke="#22c55e" strokeWidth="3" strokeLinecap="round"><path d={BURST} /></g>
      <g transform="translate(290 60)" stroke="#ef4444" strokeWidth="3" strokeLinecap="round"><path d={BURST} /></g>
      <g transform="translate(180 34) scale(.78)" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d={BURST} /></g>
      <rect x="80" y="92" width="200" height="14" rx="4" fill="#78350f" />
      <rect x="168" y="104" width="24" height="16" fill="#a16207" />
      <path d="M130 236 Q130 166 140 146 Q150 118 180 116 Q210 118 220 146 Q230 166 230 236 Z" fill="#ca8a04" />
      <path d="M152 226 Q150 170 160 150 Q168 134 180 132" stroke="#fde68a" strokeWidth="5" fill="none" opacity=".45" strokeLinecap="round" />
      <rect x="120" y="230" width="120" height="16" rx="8" fill="#a16207" />
      <circle cx="180" cy="256" r="10" fill="#78350f" />
    </>
  ),
  // Octubre: bruja frente a la luna y calabaza
  10: (
    <>
      <circle cx="236" cy="96" r="82" fill="#fde68a" />
      <circle cx="210" cy="72" r="12" fill="#fcd34d" /><circle cx="262" cy="120" r="8" fill="#fcd34d" />
      <g fill="#1a1325">
        <path d="M150 140 L310 104" stroke="#1a1325" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M150 140 l-32 -10 l4 14 l-6 12 l36 -6z" />
        <path d="M214 128 q8 -32 30 -36 l10 30z" />
        <path d="M216 126 q-24 -8 -38 -30 q22 8 38 6z" />
        <circle cx="246" cy="84" r="8" />
        <path d="M234 80 L250 42 L258 80 Z" />
        <path d="M228 80 h36" stroke="#1a1325" strokeWidth="5" strokeLinecap="round" fill="none" />
      </g>
      <path transform="translate(80 30) scale(1.4)" d={SHAPES.bat} fill="#1a1325" />
      <g transform="translate(60 166) scale(4.2)">
        <path d="M12 6C7 6 3 9 3 14s4 8 9 8 9-3 9-8-4-8-9-8z" fill="#f97316" />
        <path d="M12 6c-2 0-3 4-3 8s1 8 3 8 3-4 3-8-1-8-3-8z" fill="#ea580c" opacity=".6" />
        <path d="M11 2h2v5h-2z" fill="#15803d" />
        <path d="M7.5 14 L9 11 L10.5 14Z M13.5 14 L15 11 L16.5 14Z M7 16.5 L9 18.5 L10.5 17 L12 18.5 L13.5 17 L15 18.5 L17 16.5 L15.5 19.5 L8.5 19.5Z" fill="#fde047" />
      </g>
    </>
  ),
  // Noviembre: calavera de azúcar, velas y cempasúchil
  11: (
    <>
      <rect x="42" y="176" width="18" height="56" rx="3" fill="#fef3c7" /><path d="M51 150 q10 12 0 24 q-10 -12 0 -24z" fill="#fbbf24" />
      <rect x="298" y="190" width="18" height="44" rx="3" fill="#fef3c7" /><path d="M307 166 q10 12 0 24 q-10 -12 0 -24z" fill="#fbbf24" />
      <g transform="translate(110 30)">
        <path d="M70 0 C110 0 140 30 140 70 C140 100 125 115 112 122 L112 150 L28 150 L28 122 C15 115 0 100 0 70 C0 30 30 0 70 0Z" fill="#f8fafc" />
        <circle cx="42" cy="74" r="21" fill="#f97316" /><circle cx="98" cy="74" r="21" fill="#ec4899" />
        <circle cx="42" cy="74" r="9" fill="#1e1b2e" /><circle cx="98" cy="74" r="9" fill="#1e1b2e" />
        <path d="M70 92 L61 108 L79 108Z" fill="#1e1b2e" />
        <path d="M38 134 h64 M48 124 v20 M59 124 v20 M70 124 v20 M81 124 v20 M92 124 v20" stroke="#1e1b2e" strokeWidth="2" />
        <path transform="translate(59 14) scale(.9)" d={SHAPES.heart} fill="#a855f7" />
        <circle cx="40" cy="44" r="4" fill="#22c55e" /><circle cx="100" cy="44" r="4" fill="#22c55e" />
        <circle cx="52" cy="38" r="3" fill="#facc15" /><circle cx="88" cy="38" r="3" fill="#facc15" />
        <circle cx="22" cy="100" r="6" fill="#f472b6" opacity=".7" /><circle cx="118" cy="100" r="6" fill="#f472b6" opacity=".7" />
      </g>
      {[[70, 244, 20, '#f97316', 8], [104, 256, 15, '#fb923c', 6], [262, 250, 18, '#f97316', 7], [292, 258, 13, '#facc15', 5], [232, 262, 12, '#fb923c', 0]]
        .map(([cx, cy, r, fill, inner]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r} fill={fill} />
            {inner > 0 && <circle cx={cx} cy={cy} r={inner} fill="#c2410c" />}
          </g>
        ))}
    </>
  ),
  // Diciembre: Santa en su trineo con renos frente a la luna
  12: (
    <>
      <circle cx="236" cy="100" r="84" fill="#fef9c3" opacity=".92" />
      <circle cx="212" cy="78" r="12" fill="#fde68a" opacity=".6" /><circle cx="262" cy="126" r="8" fill="#fde68a" opacity=".6" />
      <circle cx="40" cy="40" r="2" fill="#fff" /><circle cx="120" cy="24" r="2.5" fill="#fff" /><circle cx="330" cy="200" r="2" fill="#fff" />
      <g transform="rotate(-10 180 150)">
        <path d="M126 134 Q170 128 200 124 Q240 116 262 108" stroke="#fbbf24" strokeWidth="1.5" fill="none" />
        <Reindeer x={210} y={126} />
        <Reindeer x={268} y={108} />
        <g transform="translate(64 134)">
          <circle cx="14" cy="-10" r="14" fill="#a16207" />
          <ellipse cx="40" cy="-12" rx="12" ry="13" fill="#dc2626" />
          <rect x="28" y="-10" width="24" height="4" fill="#111827" />
          <circle cx="42" cy="-30" r="7" fill="#fcd9b6" />
          <path d="M35 -30 q7 14 14 0 z" fill="#fff" />
          <path d="M35 -33 Q42 -50 54 -44 L49 -33 Z" fill="#dc2626" />
          <rect x="34" y="-36" width="16" height="4" rx="2" fill="#fff" /><circle cx="54" cy="-44" r="3" fill="#fff" />
          <path d="M0 0 h56 q12 0 12 -14 v-6 h8 v10 q0 26 -24 26 h-48 q-10 0 -10 -8 z" fill="#b91c1c" />
          <path d="M2 6 h52" stroke="#fbbf24" strokeWidth="3" />
          <path d="M-8 34 h70 q10 0 12 -8 M6 26 v8 M50 26 v8" stroke="#fbbf24" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      </g>
      <path d="M0 250 Q90 228 180 246 T360 240 V280 H0Z" fill="#e0f2fe" />
      <path d="M44 252 l16 -48 l16 48z" fill="#15803d" /><path d="M300 246 l12 -36 l12 36z" fill="#166534" /><path d="M320 250 l9 -26 l9 26z" fill="#15803d" />
    </>
  ),
}

/**
 * Plato con la ilustración del mes, con el borde en el color del tema. Decorativo
 * (`aria-hidden`); se oculta en celulares angostos (ver `.carta-plato` en index.css).
 *
 * @param {{ month: number, ink: string }} props mes 1–12 y color del tema.
 */
export default function SeasonalPlate({ month, ink }) {
  const art = ART[month]
  if (!art) return null
  return (
    <div aria-hidden="true" className="carta-plato">
      <div className="carta-plato-fondo" style={{ boxShadow: `0 0 0 3px ${ink}` }}>
        <svg width="124" height="96" viewBox="0 0 360 280" style={{ display: 'block', marginTop: 4 }}>{art}</svg>
      </div>
    </div>
  )
}