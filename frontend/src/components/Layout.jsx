import { useState } from 'react';
import { NavLink, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Stethoscope, CalendarDays, UserCog, ShieldCheck, Sun, Moon, LogOut, Menu, UserCircle, Plus,
} from 'lucide-react';
import { useAuth, useTheme } from '../context/AppContext.jsx';
import { Avatar, Loader } from './ui.jsx';
import { ROLES } from '../utils/format.js';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/pacientes', label: 'Pacientes', icon: Users },
  { to: '/app/consultas', label: 'Consultas', icon: Stethoscope, roles: ['admin', 'medico', 'enfermeria'] },
  { to: '/app/citas', label: 'Citas', icon: CalendarDays },
  { section: 'Administración', roles: ['admin'] },
  { to: '/app/usuarios', label: 'Usuarios', icon: UserCog, roles: ['admin'] },
  { to: '/app/auditoria', label: 'Bitácora', icon: ShieldCheck, roles: ['admin'] },
];

export function Logo({ size = 36 }) {
  return (
    <div className="logo-mark" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" width={size * 0.6} height={size * 0.6}><path d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" fill="#fff" /></svg>
    </div>
  );
}

export function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader text="Verificando sesión..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.rol)) return <Navigate to="/app" replace />;
  return children;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar no-print ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Logo />
          <div>
            <strong>MediPosta</strong>
            <small>Historias Clínicas</small>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV.filter((n) => !n.roles || n.roles.includes(user.rol)).map((n) =>
            n.section ? (
              <p key={n.section} className="nav-section">{n.section}</p>
            ) : (
              <NavLink key={n.to} to={n.to} end={n.end} className="nav-link" onClick={() => setOpen(false)}>
                <n.icon size={19} />
                <span>{n.label}</span>
              </NavLink>
            )
          )}
        </nav>

        <div className="sidebar-user">
          <Avatar name={user.nombre} />
          <div className="sidebar-user-info">
            <strong>{user.nombre}</strong>
            <small>{ROLES[user.rol]}</small>
          </div>
        </div>
      </aside>
      {open && <div className="scrim no-print" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar no-print">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Menú"><Menu size={22} /></button>
          <div className="topbar-title">
            Bienvenido(a), <b>{user.nombre.split(' ').slice(0, 2).join(' ')}</b>
          </div>
          <div className="topbar-actions">
            {user.rol !== 'enfermeria' && (
              <button className="btn btn-primary btn-sm hide-sm" onClick={() => navigate('/app/pacientes?nuevo=1')}>
                <Plus size={16} /> Nuevo paciente
              </button>
            )}
            <button className="icon-btn" onClick={toggle} aria-label="Cambiar tema" title="Cambiar tema">
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button className="icon-btn" onClick={() => navigate('/app/perfil')} title="Mi perfil"><UserCircle size={21} /></button>
            <button className="icon-btn" onClick={handleLogout} title="Cerrar sesión"><LogOut size={20} /></button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
