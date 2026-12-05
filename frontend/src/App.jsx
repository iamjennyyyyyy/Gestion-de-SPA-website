import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth, RequireRole, HomeRedirect } from './auth/guards'
import { MENU } from './config/menu'
import Layout from './components/Layout'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Inicio from './pages/Inicio'
import Tratamientos from './pages/Tratamientos'
import Paquetes from './pages/Paquetes'
import { ToastProvider } from './components/Toast'
import Materiales from './pages/admin/Materiales'
import Distritos from './pages/admin/Distritos'
import Areas from './pages/admin/Areas'
import Categorias from './pages/admin/Categorias'
import Clientes from './pages/admin/Clientes'
import Empleados from './pages/admin/Empleados'
import PaquetesAdmin from './pages/admin/Paquetes'
import TratamientosAdmin from './pages/admin/Tratamientos'
import Citas from './pages/Citas'
import PaquetesVendidos from './pages/PaquetesVendidos'
import Reportes from './pages/Reportes'
import Ventas from './pages/admin/Ventas'
import InformeIngresos from './pages/admin/InformeIngresos'
import InformeDiscrepancia from './pages/admin/InformeDiscrepancia'
import Mapa from './pages/Mapa'
import Usuarios from './pages/admin/Usuarios'
import HistorialCliente from './pages/HistorialCliente'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
         <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route index element={<HomeRedirect />} />

              <Route element={<RequireRole role="dependiente" />}>{routesFor('dependiente')}</Route>
              <Route element={<RequireRole role="administrador" />}>{routesFor('administrador')}</Route>

              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
       </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

const PAGES = {
  '/inicio': Inicio,
  '/tratamientos': Tratamientos,
  '/paquetes': Paquetes,
  '/admin/materiales': Materiales,
  '/admin/distritos': Distritos,
  '/admin/areas': Areas,
  '/admin/categorias': Categorias,
  '/admin/clientes': Clientes,
  '/admin/empleados': Empleados,
  '/admin/paquetes': PaquetesAdmin,
  '/admin/tratamientos': TratamientosAdmin,
  '/citas': Citas,
  '/paquetes-vendidos': PaquetesVendidos,
  '/reportes': Reportes,
  '/admin/reportes': Reportes,
  '/admin/ventas': Ventas,
  '/admin/informe-ingresos': InformeIngresos,
  '/admin/informe-discrepancia': InformeDiscrepancia,
  '/mapa': Mapa,
  '/admin/usuarios': Usuarios,
  '/historial-cliente': HistorialCliente,
  '/admin/historial-cliente': HistorialCliente,
  
}

const routesFor = (rol) =>
  MENU[rol].map((i) => {
    const Page = PAGES[i.path] 
    return <Route key={i.path} path={i.path} element={<Page />} />
  })