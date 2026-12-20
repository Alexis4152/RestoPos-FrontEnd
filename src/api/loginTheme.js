import api from './axios'

/**
 * Si las pantallas de acceso muestran el tema de temporada del mes, sin sesión — lo consulta
 * `useLoginTheme` (components/login).
 * @returns {Promise} Respuesta de axios con `{ seasonalEnabled }`.
 */
export const getPublicLoginTheme = () => api.get('/public/login-theme')

/**
 * Mismo ajuste para el panel de SUPER_ADMIN (con sesión), usado por `Maintenance.jsx`.
 * @returns {Promise} Respuesta de axios con `{ seasonalEnabled }`.
 */
export const getLoginTheme = () => api.get('/admin/login-theme')

/**
 * Activa o desactiva el tema de temporada en el Login de todas las tiendas. Exclusivo de
 * SUPER_ADMIN.
 * @param {boolean} seasonalEnabled
 * @returns {Promise} Respuesta de axios con `{ seasonalEnabled }` ya guardado.
 */
export const updateLoginTheme = (seasonalEnabled) => api.put('/admin/login-theme', { seasonalEnabled })
