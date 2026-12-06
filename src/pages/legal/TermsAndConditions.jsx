import { Link } from 'react-router-dom'
import LegalShell, { Seccion, ULTIMA_ACTUALIZACION } from '../../components/LegalShell'

const link = 'text-purple-700 font-semibold hover:underline'

/**
 * Términos y condiciones (`/terminos`): reglas de uso de la página web de pedidos de cada
 * restaurante y del sistema RestoPOS. Son de la plataforma (Nexora Systems), iguales para todos.
 */
export default function TermsAndConditions() {
  return (
    <LegalShell titulo="Términos y condiciones" subtitulo={`Última actualización: ${ULTIMA_ACTUALIZACION}`}>
      <div className="text-sm text-gray-700 leading-relaxed space-y-6">
        <Seccion titulo="Aceptación">
          <p>
            Al usar la página web de un restaurante que funciona con RestoPOS (ver el menú, hacer un pedido o una reservación,
            crear una cuenta), al entrar al sistema como personal o al mandarnos cualquier formulario, aceptas estos términos.
            Si no estás de acuerdo, no uses el sistema ni la página web.
          </p>
        </Seccion>

        <Seccion titulo="Quién es quién">
          <p>
            RestoPOS es una plataforma de Nexora Systems. Cada restaurante usa RestoPOS para operar y es quien vende, prepara y
            entrega lo que pides: los productos, precios, horarios, zonas y costos de envío, promociones y la atención son
            responsabilidad de cada restaurante. Nexora Systems pone la tecnología.
          </p>
        </Seccion>

        <Seccion titulo="Pedidos">
          <p>
            Un pedido se confirma cuando el restaurante lo acepta. El restaurante puede rechazarlo o cancelarlo, por ejemplo si
            un producto se agotó, si está fuera de horario o fuera de su zona de entrega; en ese caso te lo hará saber. Revisa
            tu pedido antes de enviarlo: dirección, teléfono, productos e indicaciones. Puedes darle seguimiento con el enlace
            o código que recibes, o desde "Mis pedidos" si tienes cuenta.
          </p>
        </Seccion>

        <Seccion titulo="Precios, envío y pagos">
          <p>
            Los precios y el costo de envío son los que muestra el restaurante al momento de pedir y pueden cambiar sin aviso
            para pedidos futuros. El total que ves al confirmar es el que se cobra. Si pagas por transferencia, el pedido queda
            sujeto a que el restaurante verifique el pago con el comprobante que subes; un comprobante falso o alterado es
            motivo para cancelar el pedido. Las aclaraciones de cobros, cambios y devoluciones las atiende el restaurante.
          </p>
        </Seccion>

        <Seccion titulo="Entregas a domicilio">
          <p>
            Los tiempos de entrega son estimados. Debes dar una dirección y un teléfono correctos y estar disponible para
            recibir el pedido; si no se te encuentra, el restaurante decide qué hacer con el pedido según sus políticas.
          </p>
        </Seccion>

        <Seccion titulo="Reservaciones">
          <p>
            Una reservación queda en firme cuando el restaurante la confirma. Si no vas a llegar, cancélala o avisa de tu
            retraso desde el enlace de tu reservación; el restaurante puede liberar la mesa pasado su tiempo de tolerancia.
          </p>
        </Seccion>

        <Seccion titulo="Tu cuenta de cliente">
          <p>
            Tu cuenta es personal y es de un restaurante (si pides en otro, ahí creas otra). Mantén tu contraseña en secreto;
            eres responsable de lo que se haga con tu cuenta. Puedes corregir tus datos en "Mis datos" y pedir que se elimine
            tu cuenta en <Link to="/eliminar-cuenta" className={link}>Eliminar mi cuenta</Link>.
          </p>
        </Seccion>

        <Seccion titulo="Opiniones">
          <p>
            Tus calificaciones y comentarios se publican en la página del restaurante con tu nombre y la inicial de tu
            apellido. No publiques datos personales de nadie, insultos ni contenido ofensivo o falso; el restaurante o Nexora
            Systems pueden quitar opiniones que no cumplan esto.
          </p>
        </Seccion>

        <Seccion titulo="Cuentas del personal de un restaurante">
          <p>
            Si tienes una cuenta para operar el sistema (mesero, cajero, cocina, repartidor, administrador, etc.), eres
            responsable de mantener tu contraseña en secreto y de lo que se registre con tu cuenta; avisa a tu administrador si
            sospechas que alguien más la usa. Tu actividad queda registrada en la auditoría del sistema. Al entrar por primera
            vez se te pedirá aceptar estos términos y el aviso de privacidad y, si te dieron una contraseña temporal, cambiarla.
          </p>
        </Seccion>

        <Seccion titulo="Uso permitido">
          <p>
            Te comprometes a usar el sistema y la página web de forma lícita: no intentar vulnerar su seguridad, entrar a
            cuentas o datos que no son tuyos, hacer pedidos o reservaciones falsas, ni automatizar solicitudes de forma abusiva.
          </p>
        </Seccion>

        <Seccion titulo="Propiedad intelectual">
          <p>
            El software, diseño y marca de RestoPOS son de Nexora Systems. Los nombres, logotipos, fotos y menús de cada
            restaurante son de ese restaurante. Estos términos no te dan ninguna licencia sobre ellos más allá de usar el
            sistema como se describe aquí.
          </p>
        </Seccion>

        <Seccion titulo="Disponibilidad y responsabilidad">
          <p>
            Hacemos un esfuerzo razonable para que el sistema esté disponible, pero puede tener interrupciones o errores. El
            servicio se ofrece "tal cual"; en la medida que permite la ley, Nexora Systems no responde por daños indirectos
            derivados de su uso ni por decisiones que solo le corresponden a cada restaurante (precios, disponibilidad,
            aceptación de pedidos, calidad de los alimentos y entregas).
          </p>
        </Seccion>

        <Seccion titulo="Tus datos personales">
          <p>
            Cómo tratamos tus datos está en el <Link to="/aviso-de-privacidad" className={link}>Aviso de privacidad</Link>. Para
            ejercer tus derechos ARCO usa <Link to="/arco" className={link}>el formulario de derechos ARCO</Link>.
          </p>
        </Seccion>

        <Seccion titulo="Ley aplicable">
          <p>
            Estos términos se rigen por las leyes de México, incluida la Ley Federal de Protección al Consumidor y la Ley
            Federal de Protección de Datos Personales en Posesión de los Particulares en lo que corresponda.
          </p>
        </Seccion>

        <Seccion titulo="Cambios a estos términos">
          <p>
            Si cambiamos estos términos, los publicamos en esta misma página con su fecha de actualización.
          </p>
        </Seccion>
      </div>
    </LegalShell>
  )
}
