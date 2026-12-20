// Plantilla fija del aviso de mantenimiento que ve cualquiera en el Login (cualquier
// tienda, es de plataforma) — lo único que el SUPER_ADMIN elige al programar una ventana
// son las fechas/horas (ver Maintenance.jsx); el resto del texto es siempre este mismo,
// para que el aviso sea consistente sin importar quién lo programe. Login.jsx y la vista
// previa de Maintenance.jsx comparten estas mismas funciones para no tener el texto
// duplicado (y que nunca se desincronicen entre sí).

function formatDay(iso) {
  return new Date(iso).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
}

/** Aviso que se ve ANTES de que empiece la ventana (fase "SCHEDULED"). */
export function scheduledMaintenanceMessage(startAt, endAt) {
  const sameDay = new Date(startAt).toDateString() === new Date(endAt).toDateString()
  const when = sameDay
    ? `el ${formatDay(startAt)}, de ${formatTime(startAt)} a ${formatTime(endAt)} hrs`
    : `del ${formatDay(startAt)} a las ${formatTime(startAt)} hrs, hasta el ${formatDay(endAt)} a las ${formatTime(endAt)} hrs`
  return `Estimado usuario: tendremos una ventana de mantenimiento programada ${when} (hora aproximada). `
    + 'Durante ese tiempo el sistema podría no estar disponible. Agradecemos tu paciencia.'
}

/**
 * Piezas del aviso del Login en formato calendario (ver components/login/MaintenanceNotice):
 * la hoja del calendario (mes, día, día de la semana), el título y la línea del horario.
 */
export function maintenanceNoticeParts(startAt, endAt, active) {
  const start = new Date(startAt)
  const end = new Date(endAt)
  const time = (d) => d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  const tileDate = active ? new Date() : start
  const sameDay = start.toDateString() === end.toDateString()
  const shortDay = (d) => d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' }).replace(/\./g, '').replace(',', '')
  return {
    tileTop: active ? 'HOY' : tileDate.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '').toUpperCase(),
    dayNum: tileDate.getDate(),
    dayAbbr: tileDate.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').toUpperCase(),
    eyebrow: active ? 'ACCESO DE ADMINISTRADOR' : 'MANTENIMIENTO PROGRAMADO',
    title: active ? 'Mantenimiento en curso' : cap(formatDay(startAt)),
    range: active
      ? `Termina aprox. a las ${time(end)}`
      : sameDay
        ? `De ${time(start)} a ${time(end)} (aprox.)`
        : `Del ${shortDay(start)}, ${time(start)}, al ${shortDay(end)}, ${time(end)} (aprox.)`,
    body: active
      ? 'Solo el super admin puede entrar mientras termina el mantenimiento.'
      : 'El sistema podría no estar disponible en ese horario. Agradecemos tu paciencia.',
  }
}

/** Aviso que se ve MIENTRAS la ventana está en curso (fase "ACTIVE"). */
export function activeMaintenanceMessage(endAt) {
  return `Estimado usuario: en este momento estamos realizando mantenimiento al sistema. `
    + `Hora estimada de finalización: ${formatTime(endAt)} hrs. Agradecemos tu paciencia.`
}
