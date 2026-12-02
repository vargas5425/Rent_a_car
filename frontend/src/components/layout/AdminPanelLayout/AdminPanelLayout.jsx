import { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  CalendarCheck,
  Clock,
  KeyRound,
  History,
  Tags,
  FolderKanban,
  Users,
  Home,
  LogOut,
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu
} from 'lucide-react';
import { useAuth } from '../../../context/useAuth';
import logo from '../../../assets/images/logo.png';
import './AdminPanelLayout.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, soloAdmin: false },
  { to: '/dashboard/admin/vehiculos', label: 'Vehículos', icon: Car, soloAdmin: true },
  { to: '/dashboard/reservas', label: 'Reservas', icon: CalendarCheck, soloAdmin: false },
  { to: '/dashboard/alquileres-pendientes', label: 'Pendientes', icon: Clock, soloAdmin: false },
  { to: '/dashboard/alquileres-activos', label: 'Activos', icon: KeyRound, soloAdmin: false },
  { to: '/dashboard/alquileres-historial', label: 'Historial', icon: History, soloAdmin: false },
  { to: '/admin/tarifas', label: 'Tarifas', icon: Tags, soloAdmin: true },
  { to: '/dashboard/admin/categorias', label: 'Categorías', icon: FolderKanban, soloAdmin: true },
  { to: '/admin/usuarios', label: 'Usuarios', icon: Users, soloAdmin: true }
];

export default function AdminPanelLayout({
  titulo,
  subtitulo,
  acciones,
  notificacionesCount = 0,
  children
}) {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [colapsado, setColapsado] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const esAdmin = usuario?.rol === 'ADMINISTRADOR';
  const enlacesVisibles = NAV_ITEMS.filter((item) => !item.soloAdmin || esAdmin);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const inicialUsuario = (usuario?.nombre || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="rc-panel-shell">
      <div
        className={`rc-panel-backdrop ${menuMovilAbierto ? 'show' : ''}`}
        onClick={() => setMenuMovilAbierto(false)}
      />

      {/* Sidebar izquierdo */}
      <aside
        className={`rc-panel-sidebar ${colapsado ? 'collapsed' : ''} ${
          menuMovilAbierto ? 'mobile-open' : ''
        }`}
      >
        <nav className="rc-panel-nav-section" aria-label="Menú del panel">
          {enlacesVisibles.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            const isDashboard = item.to === '/dashboard';

            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuMovilAbierto(false)}
                className={`rc-panel-nav-link ${
                  isDashboard ? 'rc-panel-nav-link--dashboard' : ''
                } ${isActive ? 'active' : ''}`}
                title={colapsado ? item.label : undefined}
              >
                <Icon size={18} />
                {!colapsado && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="rc-panel-sidebar-footer">
          <button
            type="button"
            className="rc-panel-nav-link rc-panel-collapse-btn-item"
            onClick={() => setColapsado((prev) => !prev)}
            title={colapsado ? 'Expandir menú' : 'Encoger menú'}
          >
            {colapsado ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!colapsado && <span>Encoger menú</span>}
          </button>

          <Link
            to="/"
            className="rc-panel-nav-link"
            onClick={() => setMenuMovilAbierto(false)}
            title={colapsado ? 'Ir al inicio' : undefined}
          >
            <Home size={18} />
            {!colapsado && <span>Ir al inicio</span>}
          </Link>

          <button
            type="button"
            className="rc-panel-nav-link"
            onClick={handleLogout}
            title={colapsado ? 'Cerrar sesión' : undefined}
          >
            <LogOut size={18} />
            {!colapsado && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="rc-panel-main-col">
        <header className="rc-panel-topbar">
          <div className="rc-panel-topbar-left">
            <button
              type="button"
              className="rc-panel-mobile-btn"
              onClick={() => setMenuMovilAbierto((prev) => !prev)}
              aria-label="Abrir menú"
            >
              <Menu size={18} />
            </button>

            <Link to="/dashboard" className="rc-panel-brand">
              <img src={logo} alt="Tierra Camba" className="rc-panel-brand-logo" />
              <span className="rc-panel-brand-text">TIERRA CAMBA</span>
            </Link>
          </div>

          <div className="rc-panel-topbar-right">
            <button
              type="button"
              className="rc-panel-notif-btn"
              title="Notificaciones"
              onClick={() => navigate('/dashboard/reservas')}
            >
              <Bell size={17} />
              {notificacionesCount > 0 && (
                <span className="rc-panel-notif-badge">{notificacionesCount}</span>
              )}
            </button>

            <div className="rc-panel-user-chip">
              <div className="rc-panel-avatar">{inicialUsuario}</div>
              <div className="rc-panel-user-meta d-none d-sm-block">
                <div className="rc-panel-user-name">{usuario?.nombre || 'Usuario'}</div>
                <div className="rc-panel-user-role">{usuario?.rol || 'STAFF'}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="rc-panel-content">
          {(titulo || acciones) && (
            <div className="rc-panel-head">
              <div>
                {titulo && <h1 className="rc-panel-title">{titulo}</h1>}
                {subtitulo && <p className="rc-panel-subtitle">{subtitulo}</p>}
              </div>
              {acciones && <div className="rc-panel-actions">{acciones}</div>}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}