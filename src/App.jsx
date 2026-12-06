import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { NotifyProvider } from './context/NotifyContext'
import { ModoSync } from './utils/themeMode'
import PrivateRoute from './components/PrivateRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import ChangePasswordRequired from './pages/ChangePasswordRequired'
import Dashboard from './pages/Dashboard'
import Tables from './pages/Tables'
import Takeaway from './pages/Takeaway'
import OrderDetail from './pages/OrderDetail'
import OrdenRapida from './pages/rapido/OrdenRapida'
import { useModoToma } from './utils/modoToma'
import Orders from './pages/Orders'
import Kitchen from './pages/Kitchen'
import Platillos from './pages/Platillos'
import MenuDelDia from './pages/MenuDelDia'
import Inventory from './pages/Inventory'
import Reports from './pages/Reports'
import CashCuts from './pages/CashCuts'
import Sales from './pages/Sales'
import Users from './pages/Users'
import Roles from './pages/Roles'
import Auditoria from './pages/Auditoria'
import Categories from './pages/Categories'
import Appearance from './pages/Appearance'
import StoreInfo from './pages/StoreInfo'
import Impresoras from './pages/Impresoras'
import CashCutSchedule from './pages/CashCutSchedule'
import MailSettings from './pages/MailSettings'
import SelectTienda from './pages/SelectTienda'
import PublicSite from './pages/PublicSite'
import OpinionPage from './pages/publicSite/OpinionPage'
import Opiniones from './pages/Opiniones'
import Reservaciones from './pages/Reservaciones'
import WebConfig from './pages/WebConfig'
import MenuImprimible from './pages/MenuImprimible'
import AcceptLegalTerms from './pages/AcceptLegalTerms'
import ArcoRequests from './pages/ArcoRequests'
import MyArcoRequests from './pages/MyArcoRequests'
import Maintenance from './pages/Maintenance'
import PrivacyNotice from './pages/legal/PrivacyNotice'
import TermsAndConditions from './pages/legal/TermsAndConditions'
import PrivacyHub from './pages/legal/PrivacyHub'
import ArcoRequest from './pages/legal/ArcoRequest'
import ArcoTracking from './pages/legal/ArcoTracking'

/**
 * Árbol de rutas de la aplicación.
 *
 * `/login` es pública. Todo lo demás vive bajo un `PrivateRoute` genérico (solo
 * exige sesión iniciada) que envuelve el `Layout` (sidebar + contenido), y dentro
 * de este cada ruta hija está envuelta en su propio `PrivateRoute` con `section`
 * (código de `AppSection` para el chequeo fino de permisos RBAC) o `adminOnly`
 * (para las pantallas de configuración de tienda: Apariencia y Datos de la tienda).
 * Cualquier ruta no reconocida redirige a `/`.
 */
function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {/* Página web pública de cada tienda (menú, mesas, pedidos): sin sesión ni Layout. */}
      <Route path="/sitio/:slug" element={<PublicSite />} />
      {/* QR "califica tu visita" del ticket: sin sesión, el código identifica la cuenta. */}
      <Route path="/sitio/:slug/opinion/:token" element={<OpinionPage />} />
      {/* Legal y privacidad (de la plataforma, sin sesión): términos, aviso y derechos ARCO. */}
      <Route path="/terminos" element={<TermsAndConditions />} />
      <Route path="/aviso-de-privacidad" element={<PrivacyNotice />} />
      <Route path="/privacidad" element={<PrivacyHub />} />
      <Route path="/arco" element={<ArcoRequest />} />
      <Route path="/eliminar-cuenta" element={<ArcoRequest cancelacion />} />
      <Route path="/arco/seguimiento/:token" element={<ArcoTracking />} />
      {/* Sesión requerida, sin Layout: el personal que no ha aceptado los Términos y el Aviso cae aquí. */}
      <Route path="/accept-legal-terms" element={<PrivateRoute><AcceptLegalTerms /></PrivateRoute>} />
      {/* Sesión requerida pero sin Layout (sidebar): un usuario con mustChangePassword cae
          forzosamente aquí (ver PrivateRoute) hasta que elige una contraseña propia. */}
      <Route path="/change-password" element={<PrivateRoute><ChangePasswordRequired /></PrivateRoute>} />
      {/* Sesión requerida pero sin Layout (sidebar): un actor de plataforma sin tienda
          elegida cae forzosamente aquí (ver PrivateRoute), y también sirve como pantalla
          de "Cambiar tienda" en cualquier momento. */}
      <Route path="/select-tienda" element={<PrivateRoute platformOnly><SelectTienda /></PrivateRoute>} />
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<PrivateRoute section="DASHBOARD"><Dashboard /></PrivateRoute>} />
                <Route path="/tables" element={<PrivateRoute section="TABLES"><Tables /></PrivateRoute>} />
                <Route path="/reservaciones" element={<PrivateRoute section="TABLES"><Reservaciones /></PrivateRoute>} />
                <Route path="/takeaway" element={<PrivateRoute section="TAKEAWAY"><Takeaway /></PrivateRoute>} />
                <Route path="/orders" element={<PrivateRoute section="ORDERS"><Orders /></PrivateRoute>} />
                <Route path="/orders/:id" element={<PrivateRoute section={['ORDERS', 'TAKEAWAY']}><OrdenSegunModo /></PrivateRoute>} />
                <Route path="/kitchen" element={<PrivateRoute section="KITCHEN"><Kitchen /></PrivateRoute>} />
                <Route path="/menu" element={<PrivateRoute section="MENU"><MenuDelDia /></PrivateRoute>} />
                <Route path="/platillos" element={<PrivateRoute section="MENU"><Platillos /></PrivateRoute>} />
                <Route path="/menu-imprimible" element={<PrivateRoute section="MENU"><MenuImprimible /></PrivateRoute>} />
                <Route path="/inventory" element={<PrivateRoute section="INVENTORY"><Inventory /></PrivateRoute>} />
                <Route path="/cash-cuts" element={<PrivateRoute section="CASH_CUTS"><CashCuts /></PrivateRoute>} />
                <Route path="/sales" element={<PrivateRoute section="SALES"><Sales /></PrivateRoute>} />
                <Route path="/reports" element={<PrivateRoute section="REPORTS"><Reports /></PrivateRoute>} />
                <Route path="/opiniones" element={<PrivateRoute section="REPORTS"><Opiniones /></PrivateRoute>} />
                <Route path="/users" element={<PrivateRoute section="USERS"><Users /></PrivateRoute>} />
                <Route path="/roles" element={<PrivateRoute section="ROLES"><Roles /></PrivateRoute>} />
                <Route path="/categories" element={<PrivateRoute adminOnly><Categories /></PrivateRoute>} />
                <Route path="/appearance" element={<PrivateRoute adminOnly><Appearance /></PrivateRoute>} />
                <Route path="/store-info" element={<PrivateRoute adminOnly><StoreInfo /></PrivateRoute>} />
                <Route path="/impresoras" element={<PrivateRoute superAdminOnly><Impresoras /></PrivateRoute>} />
                <Route path="/web-config" element={<PrivateRoute adminOnly><WebConfig /></PrivateRoute>} />
                <Route path="/cash-cut-schedule" element={<PrivateRoute superAdminOnly><CashCutSchedule /></PrivateRoute>} />
                <Route path="/mail-config" element={<PrivateRoute superAdminOnly><MailSettings /></PrivateRoute>} />
                {/* Auditoría: solo supervisor y super admin, de la tienda que tienen elegida. */}
                <Route path="/auditoria" element={<PrivateRoute platformOnly><Auditoria /></PrivateRoute>} />
                <Route path="/arco-requests" element={<PrivateRoute superAdminOnly><ArcoRequests /></PrivateRoute>} />
                <Route path="/my-arco-requests" element={<PrivateRoute><MyArcoRequests /></PrivateRoute>} />
                <Route path="/maintenance" element={<PrivateRoute superAdminOnly><Maintenance /></PrivateRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </PrivateRoute>
        }
      />
    </Routes>
  )
}

/**
 * Componente raíz de la aplicación.
 *
 * Envuelve todo el árbol en `BrowserRouter` → `AuthProvider` (sesión/RBAC/tienda)
 * → `NotifyProvider` (toasts y confirmaciones) → {@link AppRoutes}, de forma que
 * cualquier componente descendiente tiene acceso a `useAuth()` y `useNotify()`.
 */
export default function App() {
  return (
    <BrowserRouter>
      <ModoSync />
      <AuthProvider>
        <NotifyProvider>
          <AppRoutes />
        </NotifyProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

/**
 * Detalle de una orden según el modo de toma (utils/modoToma.js): en rápido, la pantalla de
 * Pedir / Lo pedido / Cuenta (que cae a la vista detallada si la orden no es de mesa o ya
 * cerró); en detallado, o con ?vista=detalle, la de siempre.
 */
function OrdenSegunModo() {
  const { rapido } = useModoToma()
  const [searchParams] = useSearchParams()
  const detalle = searchParams.get('vista') === 'detalle'
  return rapido && !detalle ? <OrdenRapida /> : <OrderDetail />
}
