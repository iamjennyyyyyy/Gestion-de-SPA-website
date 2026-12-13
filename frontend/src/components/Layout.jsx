import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useAuth } from '../auth/AuthContext'
import { findItem } from '../config/menu'

export default function Layout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className={`min-h-screen flex flex-col transition-[margin] duration-300
        ${collapsed ? 'md:ml-[70px]' : 'md:ml-[260px]'}`}>
        <header className="sticky top-0 z-30 h-14 px-4 md:px-6 flex items-center justify-between
          bg-white/90 backdrop-blur-md border-b border-line">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-muted" onClick={() => setMobileOpen(true)} aria-label="Abrir menú">
              <i className="fa-solid fa-bars text-lg" />
            </button>
            <button className="hidden md:block text-muted hover:text-ink" onClick={() => setCollapsed((c) => !c)} aria-label="Contraer menú">
              <i className="fa-solid fa-bars text-lg" />
            </button>
            <h2 className="text-base font-semibold text-ink">{findItem(pathname)?.label ?? ''}</h2>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-brand text-white text-xs font-semibold flex items-center justify-center">
              {user.username[0].toUpperCase()}
            </div>
            <span className="hidden sm:block text-sm font-medium text-ink">{user.username}</span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}