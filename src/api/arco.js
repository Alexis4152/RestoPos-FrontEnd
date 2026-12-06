import axios from 'axios'
import api from './axios'

/**
 * Solicitudes de derechos ARCO (de toda la plataforma, no de una tienda). Formulario público y
 * seguimiento por link sin sesión; "Mis solicitudes" del personal; y la atención del super
 * administrador. Las de los clientes de la página web están en api/publicSite.js.
 */

// Sin sesión: instancia aparte para no mandar el JWT del personal ni redirigir a /login ante un error.
const publicApi = axios.create({ baseURL: `${import.meta.env.VITE_API_URL || '/api'}/public/arco-requests` })

// ── Pública (sin sesión) ──
/** Formulario público: queda pendiente hasta que la persona confirma su correo con el link que se le manda. */
export const createArcoRequest = (data) => publicApi.post('', data)
/** Abrir el link de seguimiento: confirma el correo (si faltaba) y regresa cómo va. */
export const trackArcoRequest = (token) => publicApi.get(`/track/${encodeURIComponent(token)}`)
export const answerArcoInfoByToken = (token, answer) => publicApi.post(`/track/${encodeURIComponent(token)}/answer-info`, { answer })

// ── Cuenta del personal (cualquier rol) ──
export const getMyArcoRequests = () => api.get('/arco-requests/mine')
export const createMyArcoRequest = (data) => api.post('/arco-requests', data)
export const answerMyArcoInfo = (id, answer) => api.post(`/arco-requests/${id}/answer-info`, { answer })

// ── Atención (super administrador) ──
export const getArcoRequests = (status) => api.get('/admin/arco-requests', { params: { status: status || undefined } })
export const getArcoRequestsPendingCount = () => api.get('/admin/arco-requests/pending-count')
export const createArcoRequestInPerson = (data) => api.post('/admin/arco-requests/in-person', data)
export const verifyArcoIdentity = (id, data) => api.post(`/admin/arco-requests/${id}/verify-identity`, data)
export const requestArcoInfo = (id, data) => api.post(`/admin/arco-requests/${id}/request-info`, data)
export const extendArcoRequest = (id, data) => api.post(`/admin/arco-requests/${id}/extend`, data)
export const respondArcoRequest = (id, data) => api.post(`/admin/arco-requests/${id}/respond`, data)
export const executeArcoRequest = (id, data) => api.post(`/admin/arco-requests/${id}/execute`, data)

/** Abre la constancia en PDF en otra pestaña (por axios, para que viaje la sesión). */
export function openArcoConstancia(id) {
  return api.get(`/admin/arco-requests/${id}/constancia.pdf`, { responseType: 'blob' }).then((res) => {
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
    window.open(url, '_blank', 'noopener')
  })
}
