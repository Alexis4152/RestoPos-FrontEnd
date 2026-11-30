/**
 * Acciones que un rol puede tener dentro de cada módulo (Roles y permisos), como
 * `"MODULO:ACCION"`. Debe coincidir con `Acciones.CATALOGO` del backend.
 * `sensible`: se marca en la pantalla para que el admin lo piense dos veces.
 */
export const ACCIONES = {
  TABLES: [['MOVER', 'Unir o mover mesas']],
  ORDERS: [
    ['TOMAR', 'Tomar orden'],
    ['EDITAR_LINEA', 'Editar línea'],
    ['CANCELAR_PLATILLO', 'Cancelar platillo'],
    ['CANCELAR_ORDEN', 'Cancelar orden'],
    ['PRECIO', 'Cambiar precio del platillo', true],
    ['OPCIONES', 'Editar o quitar opciones de modificadores', true],
    ['GENERAR_CUENTA', 'Generar cuenta'],
    ['IMPRIMIR_CUENTA', 'Imprimir cuenta'],
    ['CANCELAR_CUENTA', 'Cancelar cuenta (sin pagos)'],
  ],
  TAKEAWAY: [['TOMAR', 'Tomar pedido'], ['CANCELAR', 'Cancelar pedido']],
  DELIVERY: [['TOMAR', 'Tomar pedido'], ['ENTREGAR', 'Entregar']],
  CASH_CUTS: [
    ['COBRAR', 'Cobrar'],
    ['MI_CORTE', 'Abrir y cerrar mi corte'],
    ['MOVIMIENTOS', 'Entradas y salidas de efectivo'],
    ['CANCELAR_PAGO', 'Cancelar pago', true],
    ['DEVOLVER_PAGO', 'Devolver pago', true],
  ],
  SALES: [['VER', 'Ver ventas'], ['REIMPRIMIR', 'Reimprimir recibos'], ['VERIFICAR', 'Verificar transferencias', true]],
  MENU: [['CREAR', 'Crear'], ['EDITAR', 'Editar'], ['ELIMINAR', 'Eliminar', true]],
  INVENTORY: [['CREAR', 'Crear'], ['EDITAR', 'Editar'], ['ELIMINAR', 'Eliminar', true], ['AJUSTAR', 'Ajustar stock', true]],
  REPORTS: [['EXPORTAR', 'Exportar a Excel']],
}

/** Usuarios y Roles: solo el admin para arriba. */
export const MODULOS_GESTION = ['USERS', 'ROLES']

/** Super admin y supervisor: acceso total fijo. */
export const ROLES_ACCESO_TOTAL = ['SUPER_ADMIN', 'SUPERVISOR']

/** Rango para "cada quien edita a los de abajo". */
export const rangoRol = (nombre) => (nombre === 'SUPER_ADMIN' ? 3 : nombre === 'SUPERVISOR' ? 2 : nombre === 'ADMIN' ? 1 : 0)

/** Nombre para mostrar. */
export const nombreRol = (nombre) => ({
  SUPER_ADMIN: 'Super admin', SUPERVISOR: 'Supervisor', ADMIN: 'Admin', CAJERO: 'Cajero', MESERO: 'Mesero', REPARTIDOR: 'Repartidor',
}[nombre] ?? nombre)
