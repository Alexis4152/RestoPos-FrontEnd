import api from './axios'

/**
 * Bitácora de auditoría de la tienda elegida (paginada). Solo supervisor y super admin.
 * Filtros opcionales: `desde`/`hasta` (AAAA-MM-DD), `usuarioId`, `accion`, `q` (texto libre).
 */
export const getAuditLog = (params) => api.get('/audit', { params })

/** Acciones y usuarios que aparecen en la bitácora (para los filtros). */
export const getAuditOptions = () => api.get('/audit/opciones')
