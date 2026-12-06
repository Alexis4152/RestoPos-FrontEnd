// Los 6 derechos ARCO (Ley Federal de Protección de Datos Personales en Posesión de los
// Particulares), compartidos por el formulario público, "Mis solicitudes" (personal y clientes
// de la página web) y la pantalla del super administrador.
export const ARCO_TYPES = [
  ['ACCESS', 'Acceso', 'Quiero saber qué datos personales míos tienen y para qué los usan.'],
  ['RECTIFICATION', 'Rectificación', 'Mis datos están incompletos o tienen un error y quiero corregirlos.'],
  ['CANCELLATION', 'Cancelación', 'Quiero que eliminen mis datos personales.'],
  ['OPPOSITION', 'Oposición', 'No quiero que usen mis datos personales para algo en particular.'],
  ['REVOCATION', 'Revocación', 'Quiero retirar un consentimiento que ya había dado.'],
  ['LIMITATION', 'Limitación', 'Quiero limitar un uso o divulgación específica de mis datos.'],
]

export const ARCO_TYPE_LABELS = Object.fromEntries(ARCO_TYPES.map(([v, l]) => [v, l]))

// Los que exponen o cambian datos: desde una cuenta piden volver a escribir la contraseña, y el
// super administrador debe verificar la identidad antes de responder.
export const ARCO_STRONG_IDENTITY_TYPES = ['ACCESS', 'RECTIFICATION', 'CANCELLATION', 'REVOCATION']

export const ARCO_STATUS_LABELS = {
  PENDING_EMAIL: { label: 'Falta confirmar el correo', color: 'bg-gray-100 text-gray-700' },
  PENDING: { label: 'Pendiente', color: 'bg-yellow-100 text-yellow-800' },
  INFO_REQUESTED: { label: 'Esperando información', color: 'bg-orange-100 text-orange-800' },
  APPROVED: { label: 'Aprobada, falta llevarla a cabo', color: 'bg-blue-100 text-blue-800' },
  COMPLETED: { label: 'Completada', color: 'bg-green-100 text-green-800' },
  REJECTED: { label: 'Improcedente', color: 'bg-red-100 text-red-800' },
  NOT_FILED: { label: 'No presentada', color: 'bg-gray-100 text-gray-600' },
}

export const ARCO_OUTCOME_LABELS = {
  PROCEDENTE: 'Procedente',
  PARCIAL: 'Procedente en parte',
  IMPROCEDENTE: 'Improcedente',
}

export const ARCO_CHANNEL_LABELS = {
  WEB: 'Formulario público',
  ACCOUNT: 'Desde su cuenta',
  IN_PERSON: 'En persona',
}

export const ARCO_IDENTITY_LABELS = {
  PASSWORD: 'confirmó su contraseña',
  IN_PERSON: 'en persona',
  PHONE: 'por teléfono',
  OTHER: 'otro medio',
}

export const ARCO_CERRADAS = ['COMPLETED', 'REJECTED', 'NOT_FILED']

// Qué significa cada tipo y cómo se resuelve en RestoPOS, para el super administrador que
// atiende una por primera vez. Guía operativa, no sustituye criterio legal.
export const ARCO_TYPE_GUIDANCE = {
  ACCESS: {
    meaning: 'La persona quiere saber qué datos personales suyos tiene el sistema y para qué se usan.',
    howTo: 'Verifica su identidad y responde Procedente. Al llevarla a cabo, el sistema arma solo el resumen de sus datos (cuenta del personal, cuentas de cliente en cada restaurante con su dirección, fichas del directorio de clientes por teléfono, cuántos pedidos, reservaciones y opiniones tiene) y se lo manda en la constancia.',
  },
  RECTIFICATION: {
    meaning: 'Sus datos están incompletos o tienen un error y quiere que se corrijan.',
    howTo: 'Verifica su identidad. Si es personal, corrígelo en Usuarios. Si es cliente de la página web, puede corregir su nombre, teléfono y dirección él mismo en "Mis datos"; si no puede, pídele al restaurante que lo haga. Un pedido ya cobrado no se modifica. Describe al llevarla a cabo qué se corrigió y dónde.',
  },
  CANCELLATION: {
    meaning: 'Quiere que se eliminen sus datos personales.',
    howTo: 'Verifica su identidad. Al llevarla a cabo, el sistema desactiva su cuenta del personal (si tiene), da de baja y anonimiza sus cuentas de cliente con ese correo en todos los restaurantes, borra sus fichas del directorio con ese teléfono y anonimiza sus reservaciones. Los pedidos y cuentas cobradas se conservan por obligación fiscal.',
  },
  OPPOSITION: {
    meaning: 'No quiere que se usen sus datos para algo en particular (por ejemplo, que le manden avisos).',
    howTo: 'Identifica el uso del que se queja y detenlo a mano. Lo que ya pasó (el ticket de un pedido que ya hizo) no se deshace. Describe qué uso se detuvo.',
  },
  REVOCATION: {
    meaning: 'Quiere retirar un consentimiento que había dado para tratar sus datos.',
    howTo: 'Verifica su identidad. Revisa para qué había dado su consentimiento y detenlo a mano (parecido a Oposición). Si retira el consentimiento de todo, lo que procede es una Cancelación. Describe qué se revocó.',
  },
  LIMITATION: {
    meaning: 'Quiere limitar un uso o divulgación específica de sus datos, sin eliminarlos.',
    howTo: 'Identifica ese uso o divulgación y acótalo a mano. Describe qué límite se aplicó.',
  },
}

export const fmtFechaHora = (d) => (d ? new Date(d).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : '—')
export const fmtDia = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('es-MX', { dateStyle: 'long' }) : '—')
