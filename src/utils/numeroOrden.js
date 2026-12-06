/**
 * Número de la orden que ve la gente (#418): el consecutivo de su tienda (`numero`) o, en órdenes
 * de antes de los folios por tienda, su id. El id sigue siendo la llave para links y la API.
 */
export const numOrden = (o) => o?.numero ?? o?.id
