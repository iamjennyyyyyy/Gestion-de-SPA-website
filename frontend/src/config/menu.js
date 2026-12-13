export const MENU = {
  dependiente: [
    { path: '/inicio', label: 'Inicio', icon: 'fa-house' },
    { path: '/citas', label: 'Citas', icon: 'fa-calendar-check' },
    { path: '/paquetes', label: 'Paquetes', icon: 'fa-box' },
    { path: '/paquetes-vendidos', label: 'Paquetes Vendidos', icon: 'fa-receipt' },
    { path: '/tratamientos', label: 'Tratamientos', icon: 'fa-spa' },
    { path: '/reportes', label: 'Reportes', icon: 'fa-chart-bar' },
    { path: '/historial-cliente', label: 'Historial de cliente', icon: 'fa-user-clock' },        // en dependiente
    { path: '/mapa', label: 'Mapa y Contactos', icon: 'fa-map-location-dot' },
    
  ],
  administrador: [
    { path: '/admin/tratamientos', label: 'Tratamientos', icon: 'fa-spa' },
    { path: '/admin/paquetes', label: 'Paquetes', icon: 'fa-box' },
    { path: '/admin/ventas', label: 'Ventas', icon: 'fa-chart-line' },
    { path: '/admin/empleados', label: 'Empleados', icon: 'fa-user-tie' },
    { path: '/admin/clientes', label: 'Clientes', icon: 'fa-users' },
    { path: '/admin/materiales', label: 'Materiales', icon: 'fa-oil-can' },
    { path: '/admin/categorias', label: 'Categorías', icon: 'fa-tags' },
    { path: '/admin/distritos', label: 'Distritos', icon: 'fa-map-pin' },
    { path: '/admin/areas', label: 'Áreas', icon: 'fa-building' },
    { path: '/admin/reportes', label: 'Reportes', icon: 'fa-chart-bar' },
    { path: '/admin/historial-cliente', label: 'Historial de cliente', icon: 'fa-user-clock' },  // en administrador
    { path: '/admin/informe-ingresos', label: 'Informe Ingresos', icon: 'fa-file-invoice-dollar' },
    { path: '/admin/informe-discrepancia', label: 'Informe Discrepancia', icon: 'fa-file-excel' },
    { path: '/admin/usuarios', label: 'Usuarios', icon: 'fa-user-shield' },

  ],
}

export const homeFor = (rol) => MENU[rol]?.[0]?.path ?? '/inicio'

export const findItem = (pathname) =>
  Object.values(MENU).flat().find((i) => i.path === pathname)