/**
 * Billetes rápidos para cobrar en efectivo: los siguientes montos redondos que cubren el total
 * (de 50, 100, 200, 500 y 1000), sin repetir y hasta 3. Junto con "Exacto" se muestran como
 * botones para no tener que teclear con cuánto paga el cliente.
 */
export function billetes(total) {
  const t = Number(total)
  if (!(t > 0)) return []
  const out = []
  for (const paso of [50, 100, 200, 500, 1000]) {
    const v = Math.ceil(t / paso) * paso
    if (v > t && !out.includes(v)) out.push(v)
  }
  return out.slice(0, 3)
}
