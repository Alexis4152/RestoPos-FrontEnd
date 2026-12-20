import { useEffect, useMemo, useState } from 'react'
import { getPublicLoginTheme } from '../../api/loginTheme'
import { getMonthTheme, mexicoNow, PLAIN_THEME } from '../../utils/loginThemes'

// El interruptor se pide una sola vez por carga de la página: Login, Olvidé y Restablecer lo
// comparten al navegar entre ellas sin volver a consultar el backend.
let pedido = null

function temaActual(enabled) {
  if (!enabled) return PLAIN_THEME
  const now = mexicoNow()
  return getMonthTheme(now.month, now.year)
}

/**
 * Tema de las pantallas de acceso: el del mes actual en la hora de México, o la carta sin
 * adornos si el super admin apagó los temas (Mantenimiento). Mientras llega la respuesta se
 * muestra sin adornos, para no "brincar" de un tema a otro; si el backend no responde, se
 * queda con el tema del mes (es el comportamiento por defecto).
 */
export default function useLoginTheme() {
  const [enabled, setEnabled] = useState(null)

  useEffect(() => {
    let cancelado = false
    pedido = pedido ?? getPublicLoginTheme()
      .then((r) => r.data.data?.seasonalEnabled !== false)
      .catch(() => { pedido = null; return true })
    pedido.then((v) => { if (!cancelado) setEnabled(v) })
    return () => { cancelado = true }
  }, [])

  return useMemo(() => (enabled === null ? PLAIN_THEME : temaActual(enabled)), [enabled])
}
