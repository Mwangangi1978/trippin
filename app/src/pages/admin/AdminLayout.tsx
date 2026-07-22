import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Logo } from '../../components/Logo'
import { LogoutIcon } from '../../components/Icons'
import { supabase } from '../../lib/supabase'
import { AdminLogin } from './AdminLogin'
import type { User } from '@supabase/supabase-js'

export function AdminLayout() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setChecking(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/admin')
  }

  if (checking) {
    return <div className="loading-screen"><span className="spinner" /> Loading…</div>
  }

  if (!user) return <AdminLogin />

  return (
    <div className="admin-layout">
      <nav className="admin-sidebar">
        <div className="admin-sidebar-logo">
          <Logo height={22} />
          <span className="wm">trippin'</span>
        </div>

        <div className="admin-sidebar-label">Quiz Management</div>
        <NavLink to="/admin/questions" className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="1" width="12" height="3" rx="0.5" stroke="currentColor" strokeWidth="1.2" />
            <rect x="1" y="6" width="12" height="3" rx="0.5" stroke="currentColor" strokeWidth="1.2" />
            <rect x="1" y="11" width="7" height="2" rx="0.5" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          Questions
        </NavLink>
        <NavLink to="/admin/personas" className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
            <path d="M2 13c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          Personas
        </NavLink>

        <div className="admin-sidebar-label">Analytics</div>
        <NavLink to="/admin/responses" className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1.5 1.5h11M1.5 5h11M1.5 8.5h7M1.5 12h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          Responses
        </NavLink>

        <div className="admin-sidebar-label">Configuration</div>
        <NavLink to="/admin/settings" className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.2" />
            <path d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13M2.93 2.93l1.06 1.06M10.01 10.01l1.06 1.06M2.93 11.07l1.06-1.06M10.01 3.99l1.06-1.06" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          Settings
        </NavLink>

        <div className="admin-sidebar-footer">
          <button
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', color: 'rgba(251,244,233,0.5)', font: 'inherit', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0, transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#FBF4E9')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(251,244,233,0.5)')}
          >
            <LogoutIcon /> Sign out
          </button>
        </div>
      </nav>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
