import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMisSolicitudesArco, crearSolicitudArcoCliente, responderSolicitudArcoCliente } from '../../api/publicSite'
import ArcoSolicitudCard from '../../components/ArcoSolicitudCard'
import NuevaSolicitudArco from '../../components/NuevaSolicitudArco'

/**
 * "Mis solicitudes ARCO" del cliente registrado en la página web: pedir saber, corregir o eliminar
 * sus datos personales, y darles seguimiento. Necesita el correo confirmado.
 */
export default function ArcoCliente({ slug, token, cliente, onSesionVencida }) {
  const [lista, setLista] = useState(null)
  const [nueva, setNueva] = useState(false)
  const [aviso, setAviso] = useState('')

  const manejar = (err) => { if (err.response?.status === 401) onSesionVencida(); throw err }
  const cargar = () => getMisSolicitudesArco(slug, token).then((r) => setLista(r.data.data ?? []))
    .catch((err) => { if (err.response?.status === 401) onSesionVencida(); else setLista([]) })
  useEffect(() => { cargar() }, [slug, token]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Mis solicitudes ARCO</h2>
          <p className="text-sm text-gray-600 mt-1">
            Pide saber qué datos tenemos de ti, corregirlos o eliminarlos. Lee el <Link to="/aviso-de-privacidad" className="text-purple-700 font-semibold hover:underline">aviso de privacidad</Link>.
          </p>
        </div>
        {cliente.emailVerificado && (
          <button type="button" onClick={() => setNueva(true)} className="rounded-full bg-purple-600 text-white px-5 py-2.5 font-semibold hover:bg-purple-700">
            + Nueva solicitud
          </button>
        )}
      </div>
      {!cliente.emailVerificado && (
        <p className="rounded-xl bg-amber-50 text-amber-900 text-sm px-4 py-3">
          Confirma tu correo para hacer una solicitud desde tu cuenta, o usa el <Link to="/arco" className="font-semibold underline">formulario de derechos ARCO</Link>.
        </p>
      )}
      {aviso && <p role="status" className="rounded-xl bg-green-50 text-green-800 text-sm px-4 py-3">{aviso}</p>}
      {lista === null ? (
        <p className="text-sm text-gray-500 text-center py-8">Cargando...</p>
      ) : lista.length === 0 ? (
        <p className="bg-white rounded-2xl border border-gray-100 text-sm text-gray-600 text-center py-10">Todavía no has hecho ninguna solicitud.</p>
      ) : (
        lista.map((req) => (
          <ArcoSolicitudCard key={req.id} req={req}
            onResponder={async (texto) => {
              await responderSolicitudArcoCliente(slug, token, req.id, texto).catch(manejar)
              setAviso('Respuesta enviada')
              cargar()
            }} />
        ))
      )}
      {nueva && (
        <NuevaSolicitudArco nombre={cliente.nombre} email={cliente.email} onClose={() => setNueva(false)}
          onEnviar={async (payload) => {
            await crearSolicitudArcoCliente(slug, token, payload).catch(manejar)
            setNueva(false)
            setAviso('Solicitud enviada. Te avisaremos por correo.')
            cargar()
          }} />
      )}
    </div>
  )
}
