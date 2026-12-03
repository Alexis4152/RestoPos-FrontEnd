import api from './axios'

/** Costos de envío a domicilio de la tienda (activos y desactivados), el predeterminado marcado. */
export const getCostosEnvio = () => api.get('/costos-envio')

/** Solo admin o superior: {nombre, costo}. */
export const createCostoEnvio = (data) => api.post('/costos-envio', data)
export const updateCostoEnvio = (id, data) => api.put(`/costos-envio/${id}`, data)
export const setCostoEnvioActivo = (id, activo) => api.patch(`/costos-envio/${id}/activo`, { activo })
export const setCostoEnvioPredeterminado = (id) => api.patch(`/costos-envio/${id}/predeterminado`)
export const deleteCostoEnvio = (id) => api.delete(`/costos-envio/${id}`)
