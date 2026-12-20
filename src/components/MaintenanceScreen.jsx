/**
 * Lo que muestra el login mientras hay una ventana de mantenimiento EN CURSO, en la página
 * derecha de la carta (ver AuthLayout): en lugar del formulario, el sello "Cocina cerrada" y la
 * hora estimada de regreso. Solo el SUPER_ADMIN puede entrar en ese tiempo, por /login?admin
 * (ver Login.jsx).
 *
 * @param {{ endAt: string }} props Fin estimado de la ventana (ISO).
 */
export default function MaintenanceScreen({ endAt }) {
  const end = new Date(endAt)
  const sameDay = end.toDateString() === new Date().toDateString()
  const time = end.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })
  const day = end.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div role="status">
      <p className="carta-sello">COCINA CERRADA</p>
      <h1 className="carta-serif mt-6 text-[30px] sm:text-[32px] leading-tight font-bold">Estamos en mantenimiento</h1>
      <p className="text-[15px] leading-relaxed mt-2" style={{ color: '#4b5568' }}>
        Realizamos un mantenimiento programado para que todo funcione mejor.
      </p>
      <div className="mt-5 rounded-xl px-4 py-3" style={{ background: '#fff', border: '1px solid #e2d9c6' }}>
        <p className="text-xs font-bold tracking-[.14em]" style={{ color: '#b91c1c' }}>REGRESAMOS APROXIMADAMENTE</p>
        <p className="text-lg font-bold mt-0.5" style={{ color: '#0b1530' }}>
          {sameDay ? `a las ${time}` : `el ${day} a las ${time}`}
        </p>
      </div>
      <p className="text-sm mt-5" style={{ color: '#4b5568' }}>Tu información está segura. No necesitas hacer nada.</p>
      <p className="text-xs mt-1.5" style={{ color: '#6b7280' }}>Esta página se actualiza sola cuando el sistema vuelva a estar disponible.</p>
    </div>
  )
}
