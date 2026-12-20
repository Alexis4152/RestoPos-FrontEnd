import logo from '../assets/logo.png'
import PublicFooter from './PublicFooter'
import CartaMenu from './login/CartaMenu'
import SeasonalDecor from './login/SeasonalDecor'
import SeasonalPlate from './login/SeasonalPlate'
import useLoginTheme from './login/useLoginTheme'

/**
 * Marco de las pantallas sin sesión del punto de venta (iniciar sesión, olvidé mi contraseña,
 * restablecer, cambio obligatorio de contraseña y aviso legal): una carta de restaurante
 * abierta sobre la mesa. A la izquierda, lo que incluye RestoPOS servido por tiempos
 * (`CartaMenu`); a la derecha, el formulario. En celular se apilan, con el formulario primero.
 *
 * Lleva el tema de temporada del mes (hora de México): adornos de fondo, listón, "Especial
 * del mes" y la ilustración del mes servida en plato junto al título (`SeasonalPlate`) — o
 * ninguno si el super admin los apagó en Mantenimiento (ver `useLoginTheme`).
 * Siempre se ve en claro (ver `ModoSync`): es un diseño fijo, igual para todas las tiendas.
 *
 * @param {{ titulo?: string, subtitulo?: string, antetitulo?: string|false, children: any }} props
 *   `antetitulo`: renglón chico arriba del título, en el color del mes ("SU MESA LO ESPERA"
 *   por defecto; `false` lo quita).
 */
export default function AuthLayout({ titulo, subtitulo, antetitulo = 'SU MESA LO ESPERA', children }) {
  const theme = useLoginTheme()

  return (
    <div className="carta-fondo">
      <div aria-hidden="true" className="carta-brillo" style={{ background: `radial-gradient(circle, ${theme.glow}, rgba(0,0,0,0) 62%)` }} />
      {!theme.plain && <SeasonalDecor theme={theme} />}

      <header className="relative flex items-center gap-3 px-6 pt-6 sm:px-12 sm:pt-7">
        <img src={logo} alt="" className="w-11 h-11 rounded-full object-cover bg-white" />
        <div className="leading-tight">
          <p className="font-extrabold text-lg text-white">RestoPOS</p>
          <p className="text-[13px]" style={{ color: '#93a4c3' }}>por Nexora Systems</p>
        </div>
      </header>

      <main className="relative flex-1 flex items-center justify-center px-4 py-6 sm:px-8">
        <div className="carta-libro carta-abre">
          <CartaMenu theme={theme} />

          <section className="carta-pagina carta-pagina-der">
            <div aria-hidden="true" className="carta-esquina" />
            <div className="w-full space-y-5">
              {titulo && (
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    {antetitulo && <p className="carta-antetitulo" style={{ color: theme.ink }}>{antetitulo}</p>}
                    <h1 className="carta-serif mt-2 text-[30px] sm:text-[34px] leading-tight font-bold">{titulo}</h1>
                    {subtitulo && <p className="text-[15px] mt-1.5" style={{ color: '#4b5568' }}>{subtitulo}</p>}
                  </div>
                  {!theme.plain && <SeasonalPlate month={theme.month} ink={theme.ink} />}
                </div>
              )}
              {children}
            </div>
          </section>
        </div>
      </main>

      <PublicFooter oscuro className="relative !pt-1.5" />
    </div>
  )
}

/** Mensaje de error o de éxito de las pantallas de acceso. */
export function AuthAviso({ tipo = 'error', children }) {
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'}
      className={`rounded-xl text-sm px-3.5 py-3 border ${tipo === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-[#E7F3EC] border-[#B9DCC6] text-[#22603C]'}`}>
      {children}
    </div>
  )
}

/** Clases de los campos y del botón principal, iguales en todas las pantallas de acceso. */
export const authInput = 'carta-input'
export const authBoton = 'carta-boton'
export const authLink = 'block w-full text-center text-sm font-bold text-[#155dea] hover:underline py-2'
