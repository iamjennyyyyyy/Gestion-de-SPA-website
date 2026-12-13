import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { MENU } from '../config/menu'

export default function Sidebar({ collapsed, mobileOpen, onClose }) {
  const { user, logout } = useAuth()
  const items = MENU[user.rol] ?? []
  const hideLabel = collapsed ? 'md:hidden' : ''

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-[260px] bg-white
          shadow-[2px_0_12px_rgba(0,0,0,0.04)] transition-all duration-300 overflow-hidden
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
          ${collapsed ? 'md:w-[70px]' : 'md:w-[260px]'}`}
      >
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-line shrink-0">
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center shrink-0">
            <i className="fa-solid fa-spa text-white" />
          </div>
          <span className={`font-semibold text-ink text-sm whitespace-nowrap ${hideLabel}`}>
            SPA Belleza
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {items.map((i) => (
            <NavLink
              key={i.path}
              to={i.path}
              onClick={onClose}
              title={collapsed ? i.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                  isActive
                    ? 'bg-brand text-white font-medium shadow-sm'
                    : 'text-muted hover:bg-brand-50 hover:text-ink'
                }`
              }
            >
              <i className={`fa-solid ${i.icon} w-5 text-center text-base shrink-0`} />
              <span className={`whitespace-nowrap ${hideLabel}`}>{i.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-4 pt-3 border-t border-line">
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-muted
              hover:text-red-500 hover:bg-red-50 transition-all"
          >
            <i className="fa-solid fa-right-from-bracket w-5 text-center shrink-0" />
            <span className={`whitespace-nowrap ${hideLabel}`}>Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  )
}