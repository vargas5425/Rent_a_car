import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Car, LayoutDashboard, CalendarCheck } from 'lucide-react';
import { useAuth } from '../../../context/useAuth';
import ThemeToggle from './ThemeToggle';
import logo from '../../../assets/images/logo.png';
import './Navbar.css';

export default function Navbar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Siempre visible cerca del top
      if (currentScrollY < 80) {
        setHidden(false);
      }
      // Ocultar al bajar, mostrar al subir
      else if (currentScrollY > lastScrollY) {
        setHidden(true);
      } else {
        setHidden(false);
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isStaff = usuario?.rol === 'ADMINISTRADOR' || usuario?.rol === 'EMPLEADO';

  const navItems = [];
  if (usuario?.rol === 'CLIENTE') {
    navItems.push(
      { to: '/vehiculos', label: 'Vehículos', icon: Car },
      { to: '/mis-reservas', label: 'Mis Reservas', icon: CalendarCheck }
    );
  } else if (isStaff) {
    navItems.push(
      { to: '/vehiculos', label: 'Vehículos', icon: Car },
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }
    );
  }

  return (
    <div className="navbar-wrapper">
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{
          y: hidden ? -100 : 0,
          opacity: hidden ? 0 : 1,
        }}
        transition={{ type: 'tween', duration: 0.3, ease: 'easeInOut' }}
        className="glassy-navbar"
      >
        {/* 1. MARCA */}
        <Link to="/" className="navbar-brand">
          <motion.img
            whileHover={{ rotate: 8, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 300 }}
            src={logo}
            alt="Tierra Camba"
            className="brand-logo"
          />
          <span className="brand-name">Tierra Camba</span>
          {isStaff && (
            <span className="brand-badge">
              {usuario.rol === 'ADMINISTRADOR' ? 'Admin' : 'Staff'}
            </span>
          )}
        </Link>

        {/* 2. ENLACES CON PÍLDORA ANIMADA */}
        {navItems.length > 0 && (
          <nav className="navbar-nav" aria-label="Navegación principal">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`nav-link-glass ${isActive ? 'active' : ''}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      className="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="nav-link-content">
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </span>
                </NavLink>
              );
            })}
          </nav>
        )}

        {/* 3. ACCIONES Y TEMA */}
        <div className="navbar-actions">
          <ThemeToggle />

          {usuario ? (
            <div className="user-menu">
              <span className="user-name">Hola, {usuario.nombre}</span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={handleLogout}
                className="btn-glass-logout"
                title="Cerrar sesión"
              >
                <LogOut size={15} />
                <span>Salir</span>
              </motion.button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn-glass-login">
                Iniciar Sesión
              </Link>
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <Link to="/register" className="btn-glass-register">
                  Registrarse
                </Link>
              </motion.div>
            </div>
          )}
        </div>
      </motion.header>
    </div>
  );
}