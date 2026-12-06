import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { trackArcoRequest, answerArcoInfoByToken } from '../../api/arco'
import LegalShell from '../../components/LegalShell'
import ArcoSolicitudCard from '../../components/ArcoSolicitudCard'

/**
 * Seguimiento de una solicitud ARCO por el enlace del correo (`/arco/seguimiento/:token`), sin
 * sesión. Abrirlo confirma el correo si faltaba (lo hace el backend en el mismo GET). Si se le
 * pidió información, aquí mismo la responde.
 */
export default function ArcoTracking() {
  const { token } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    trackArcoRequest(token)
      .then((r) => setData(r.data.data))
      .catch((err) => setError(err.response?.data?.message || 'No se pudo cargar tu solicitud.'))
  }, [token])

  return (
    <LegalShell ancho="max-w-lg" titulo="Seguimiento de tu solicitud ARCO">
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 text-red-800 text-sm px-4 py-4 text-center">{error}</p>
      ) : !data ? (
        <p className="text-center text-sm text-gray-500 py-8">Cargando...</p>
      ) : (
        <>
          {data.channel === 'WEB' && data.emailVerifiedAt && data.status === 'PENDING' && !data.infoResponse && (
            <p role="status" className="rounded-xl bg-[#E7F3EC] text-[#22603C] text-sm px-4 py-3 mb-4">
              Tu correo quedó confirmado y tu solicitud está en curso.
            </p>
          )}
          <ArcoSolicitudCard req={data} enMarco={false}
            onResponder={async (respuesta) => { const r = await answerArcoInfoByToken(token, respuesta); setData(r.data.data) }} />
        </>
      )}
    </LegalShell>
  )
}
