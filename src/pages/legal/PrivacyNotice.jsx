import { Link } from 'react-router-dom'
import LegalShell, { Seccion, ULTIMA_ACTUALIZACION } from '../../components/LegalShell'

const link = 'text-purple-700 font-semibold hover:underline'

/**
 * Aviso de privacidad (`/aviso-de-privacidad`), conforme a la Ley Federal de Protección de Datos
 * Personales en Posesión de los Particulares (LFPDPPP). Es de la plataforma: el responsable es
 * Nexora Systems y aplica igual en todos los restaurantes que usan RestoPOS.
 */
export default function PrivacyNotice() {
  return (
    <LegalShell titulo="Aviso de privacidad" subtitulo={`Última actualización: ${ULTIMA_ACTUALIZACION}`}>
      <div className="text-sm text-gray-700 leading-relaxed space-y-6">
        <Seccion titulo="Responsable del tratamiento">
          <p>
            Nexora Systems ("nosotros") opera RestoPOS, la plataforma que usan los restaurantes para tomar pedidos en mesa,
            para llevar y a domicilio, su página web de pedidos, reservaciones, cocina y caja. Nexora Systems es responsable
            del tratamiento de los datos personales que se recaban a través de RestoPOS, en los términos de este aviso.
          </p>
        </Seccion>

        <Seccion titulo="Datos personales que tratamos">
          <p>Según cómo uses RestoPOS, podemos tratar:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Si te registras en la página web de un restaurante:</strong> nombre, teléfono, correo electrónico,
              contraseña (se guarda cifrada; nadie puede leerla) y tu dirección de entrega (calle y número, colonia y código postal).</li>
            <li><strong>Tus pedidos</strong> (en la página web, por teléfono o en caja): lo que pediste, montos, forma de pago,
              tipo de entrega, dirección de entrega, fecha y, si pagas por transferencia, la imagen del comprobante que subes
              (que puede mostrar tu nombre y datos parciales de tu cuenta bancaria). No guardamos números de tarjeta.</li>
            <li><strong>Si pides en caja</strong> para llevar o a domicilio: tu nombre, teléfono y dirección, que el restaurante
              guarda para llenar más rápido tus siguientes pedidos.</li>
            <li><strong>Tus reservaciones:</strong> nombre, teléfono, correo, fecha, número de personas y las indicaciones que
              nos des (periqueras, carriola, ocasión especial, notas).</li>
            <li><strong>Tus opiniones</strong> y calificaciones de pedidos y visitas.</li>
            <li><strong>Si eres personal de un restaurante</strong> (incluidos repartidores): datos de tu cuenta, tu rol, tu
              actividad en el sistema (por ejemplo qué pedidos, cobros, cortes o entregas registraste) y la fecha en que
              aceptaste este aviso y los términos.</li>
          </ul>
        </Seccion>

        <Seccion titulo="Datos personales sensibles">
          <p>
            Al reservar puedes indicar, si quieres, que viene una persona con discapacidad o movilidad reducida, y en las notas
            de un pedido o reservación puedes escribir alergias u otras indicaciones sobre tu salud. Esos datos se consideran
            sensibles. Son opcionales, solo se usan para darte una mesa accesible o preparar tu comida con cuidado, y solo los
            ve el personal del restaurante que te atiende. Al marcar la casilla o escribirlos nos das tu consentimiento
            expreso para tratarlos con ese fin. No te pedimos otros datos sensibles.
          </p>
        </Seccion>

        <Seccion titulo="Para qué usamos tus datos">
          <p>Finalidades necesarias para darte el servicio:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Recibir, preparar, cobrar y entregar tus pedidos, y avisarte cómo van.</li>
            <li>Administrar tus reservaciones y avisarte si se confirman, cambian o cancelan.</li>
            <li>Mantener tu cuenta de cliente (tu historial, repetir pedidos, tus datos para el siguiente pedido).</li>
            <li>Enviarte tu ticket y los correos de tu cuenta (confirmar tu correo, recuperar tu contraseña).</li>
            <li>Si eres personal: darte acceso al sistema y llevar el registro de tu actividad (auditoría).</li>
            <li>Atender tus solicitudes sobre tus propios datos (derechos ARCO).</li>
            <li>Cumplir obligaciones fiscales y contables sobre las ventas.</li>
          </ul>
          <p>
            Finalidad adicional: publicar tus opiniones y calificaciones en la página web del restaurante, solo con tu
            nombre y la inicial de tu apellido. Si no quieres que se publiquen, puedes pedirlo con una solicitud de Oposición.
          </p>
        </Seccion>

        <Seccion titulo="Tus derechos ARCO">
          <p>
            Tienes derecho a <strong>A</strong>cceder a tus datos, <strong>R</strong>ectificarlos si están mal o incompletos,
            <strong> C</strong>ancelarlos cuando consideres que no se necesitan, y <strong>O</strong>ponerte a que se usen
            para fines específicos; también a revocar tu consentimiento y a limitar su uso o divulgación. Puedes hacerlo
            desde <Link to="/arco" className={link}>el formulario de derechos ARCO</Link>, desde "Mis solicitudes ARCO" en tu
            cuenta de cliente o, si eres personal, dentro del sistema. Te respondemos en un máximo de 20 días hábiles
            (ampliable una vez por otros 20 si el caso lo justifica) y, si procede, lo llevamos a cabo en los 15 días hábiles
            siguientes.
          </p>
          <p>
            Algunos datos no se pueden borrar mientras exista una obligación legal de conservarlos (por ejemplo, las ventas
            ya cobradas por obligaciones fiscales); en ese caso te lo explicamos en la respuesta.
          </p>
        </Seccion>

        <Seccion titulo="Cuánto tiempo los conservamos y cómo los protegemos">
          <p>
            Conservamos tus datos mientras tengas una cuenta o una relación vigente con el restaurante y, después, durante los
            plazos que exijan las leyes fiscales y contables para los registros de venta. Usamos medidas administrativas,
            técnicas y físicas razonables para protegerlos contra daño, pérdida, alteración o acceso no autorizado, como
            contraseñas cifradas, conexiones seguras y acceso del personal limitado según su rol.
          </p>
        </Seccion>

        <Seccion titulo="Quién más ve tus datos">
          <p>
            El restaurante donde pides o reservas ve tus datos para atenderte (su personal, y el repartidor que lleva tu
            pedido ve tu nombre, teléfono y dirección). Además usamos proveedores que tratan datos por nuestra cuenta
            (encargados), como el hospedaje de los servidores y el envío de correos; solo los usan para prestarnos ese
            servicio, con las mismas obligaciones de confidencialidad y seguridad.
          </p>
        </Seccion>

        <Seccion titulo="Transferencias">
          <p>
            No vendemos tus datos ni los compartimos con terceros fuera de lo descrito, salvo que una autoridad competente lo
            requiera conforme a la ley. Tus datos de un restaurante no se comparten con otros restaurantes.
          </p>
        </Seccion>

        <Seccion titulo="Cookies y almacenamiento del navegador">
          <p>
            No usamos cookies de publicidad ni de rastreo. Usamos el almacenamiento de tu navegador y una cookie de sesión solo
            para mantener tu sesión iniciada, recordar tu carrito y tus preferencias de pantalla.
          </p>
        </Seccion>

        <Seccion titulo="Menores de edad">
          <p>
            RestoPOS no está dirigido a menores de edad. Si eres madre, padre o tutor y crees que un menor nos dio sus datos sin
            tu consentimiento, pídenos que los eliminemos desde <Link to="/arco" className={link}>el formulario de derechos ARCO</Link>.
          </p>
        </Seccion>

        <Seccion titulo="Consentimiento">
          <p>
            Al registrarte en la página web de un restaurante, hacer un pedido o una reservación, o entrar al sistema como
            personal, aceptas que tratemos tus datos conforme a este aviso. Puedes revocar tu consentimiento en cualquier
            momento con una solicitud ARCO, sin efectos hacia atrás.
          </p>
        </Seccion>

        <Seccion titulo="Cambios a este aviso">
          <p>
            Si cambiamos este aviso, lo publicamos en esta misma página con su fecha de actualización. Si el cambio es
            importante para tus datos, también te lo pediremos aceptar de nuevo al entrar.
          </p>
        </Seccion>

        <Seccion titulo="Dudas">
          <p>
            Para cualquier duda sobre este aviso o sobre tus datos usa <Link to="/arco" className={link}>el formulario de
            derechos ARCO</Link> (en "Detalle" escribe tu duda) o consulta <Link to="/privacidad" className={link}>cómo
            cuidamos tu privacidad</Link>.
          </p>
        </Seccion>
      </div>
    </LegalShell>
  )
}
