import { useEffect, useState } from 'react'
import { getCashCutSchedule, updateCashCutSchedule } from '../api/cashCuts'
import { useNotify } from '../context/NotifyContext'

/**
 * Pantalla "Cierre automático de cortes" (Configuración → solo SUPER_ADMIN): la hora de
 * cierre automático de CADA tienda. A esa hora el sistema cierra los cortes de la tienda que
 * sigan abiertos y manda el reporte de fin de día de las cajas que no lo hicieron con su
 * botón "Corte de fin de día". Hora vacía = la tienda no tiene cierre automático.
 *
 * Cada fila se guarda por separado (con confirmación). Al cambiar la hora, el siguiente
 * cierre es la próxima vez que llegue esa hora, nunca en ese momento.
 */
export default function CashCutSchedule() {
  const { notify, confirmDialog } = useNotify()
  const [tiendas, setTiendas] = useState([])
  // Hora escrita en cada fila (aún sin guardar), por id de tienda.
  const [draft, setDraft] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    getCashCutSchedule().then((r) => {
      const list = r.data.data || []
      setTiendas(list)
      setDraft(Object.fromEntries(list.map((t) => [t.id, t.cashCloseTime || ''])))
    }).finally(() => setLoading(false))
  }, [])

  async function handleSave(t) {
    const value = draft[t.id] || null
    const ok = await confirmDialog(
      value
        ? `¿Cambiar el cierre automático de ${t.name} a las ${value}? El siguiente cierre será la próxima vez que llegue esa hora.`
        : `¿Quitar el cierre automático de ${t.name}? Sus cortes abiertos ya no se cerrarán solos ni saldrá el reporte de fin de día de las cajas que no lo hagan.`,
      { confirmText: value ? 'Guardar hora' : 'Quitar cierre automático', danger: !value }
    )
    if (!ok) return
    setSavingId(t.id)
    try {
      const res = await updateCashCutSchedule(t.id, value)
      const saved = res.data.data
      setTiendas((prev) => prev.map((x) => (x.id === t.id ? saved : x)))
      setDraft((prev) => ({ ...prev, [t.id]: saved.cashCloseTime || '' }))
      notify(value ? `Hora de cierre de ${t.name} guardada` : `Se quitó el cierre automático de ${t.name}`, 'success')
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudo guardar la hora de cierre', 'error')
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <p className="text-gray-400 text-sm">Cargando...</p>

  return (
    <div className="max-w-3xl">
      <h1 className="text-[28px] font-extrabold tracking-tight text-gray-900 mb-1">Cierre automático de cortes</h1>
      <p className="text-gray-500 text-sm mb-6">
        Cada tienda tiene su propia hora. A esa hora, todos los días, el sistema cierra los cortes de la tienda que
        sigan abiertos y manda el reporte de fin de día de las cajas que no lo hicieron. Si el servidor estaba apagado a
        esa hora, se cierra al volver (hasta 2 horas después). Lo que pasa antes de las 4:00 a. m. cuenta para el día
        anterior. Deja la hora vacía para que una tienda no tenga cierre automático.
      </p>

      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">Tienda</th>
              <th className="px-4 py-3 font-medium">Hora de cierre</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {tiendas.map((t) => {
              const value = draft[t.id] ?? ''
              const changed = value !== (t.cashCloseTime || '')
              return (
                <tr key={t.id} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900">{t.name}</span>
                    {!t.isActive && <span className="ml-2 text-xs text-gray-400">(inactiva)</span>}
                    {!t.cashCloseTime && <p className="text-xs text-amber-600">Sin cierre automático</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="time" className="input !w-auto" aria-label={`Hora de cierre de ${t.name}`}
                        value={value}
                        onChange={(e) => setDraft((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      />
                      {value && (
                        <button type="button" className="text-xs text-red-600 hover:underline" disabled={savingId === t.id}
                          onClick={() => setDraft((prev) => ({ ...prev, [t.id]: '' }))}>
                          Quitar
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" className="btn-primary" disabled={!changed || savingId === t.id} onClick={() => handleSave(t)}>
                      {savingId === t.id ? 'Guardando...' : 'Guardar'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
