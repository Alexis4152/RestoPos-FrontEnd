import { useEffect, useState } from 'react'
import { createMyArcoRequest, getMyArcoRequests, answerMyArcoInfo } from '../api/arco'
import { useAuth } from '../context/AuthContext'
import { useNotify } from '../context/NotifyContext'
import ArcoSolicitudCard from '../components/ArcoSolicitudCard'
import NuevaSolicitudArco from '../components/NuevaSolicitudArco'

/**
 * "Mis solicitudes ARCO" del personal (cualquier rol): las solicitudes sobre sus propios datos
 * que levantó con su cuenta, con su seguimiento, y el botón para hacer una nueva.
 */
export default function MyArcoRequests() {
  const { user } = useAuth()
  const { notify } = useNotify()
  const [lista, setLista] = useState(null)
  const [nueva, setNueva] = useState(false)

  const cargar = () => getMyArcoRequests().then((r) => setLista(r.data.data ?? [])).catch(() => setLista([]))
  useEffect(() => { cargar() }, [])

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Mis solicitudes ARCO</h1>
          <p className="text-sm text-gray-600 mt-1">Pide saber, corregir o eliminar los datos personales que el sistema tiene de ti.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setNueva(true)}>+ Nueva solicitud</button>
      </div>
      {lista === null ? (
        <p className="text-sm text-gray-500 py-10 text-center">Cargando...</p>
      ) : lista.length === 0 ? (
        <p className="card text-sm text-gray-600 text-center py-10">Todavía no has hecho ninguna solicitud.</p>
      ) : (
        <div className="space-y-3">
          {lista.map((req) => (
            <ArcoSolicitudCard key={req.id} req={req}
              onResponder={async (texto) => { await answerMyArcoInfo(req.id, texto); notify('Respuesta enviada', 'success'); cargar() }} />
          ))}
        </div>
      )}
      {nueva && (
        <NuevaSolicitudArco nombre={user?.name} email={user?.email} onClose={() => setNueva(false)}
          onEnviar={async (payload) => {
            await createMyArcoRequest(payload)
            notify('Solicitud enviada', 'success')
            setNueva(false)
            cargar()
          }} />
      )}
    </div>
  )
}
