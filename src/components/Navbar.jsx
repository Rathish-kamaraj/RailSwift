import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Train, User, Sun, Moon, Search } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();

  const links = [
    { name: t('nav_home'), path: '/' },
    { name: t('nav_search'), path: '/search' },
    { name: t('nav_track'), path: '/track' },
    { name: t('nav_pnr'), path: '/pnr' },
    { name: t('nav_bookings'), path: '/bookings' },
    { name: 'Wallet', path: '/wallet' }
  ];

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <Train size={28} className="text-primary" />
          <span className="font-bold">RailSwift</span>
        </Link>
        
        <div className="nav-links">
          {links.map((link) => (
            <Link 
              key={link.path} 
              to={link.path}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.name}
            </Link>
          ))}
        </div>

        <div className="nav-actions">
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)}
            style={{ padding: '0.4rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-dark)' }}
          >
            <option value="en">English</option>
            <option value="ta">தமிழ்</option>
          </select>
          <button onClick={toggleTheme} className="icon-btn" aria-label="Toggle theme">
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: '0.5rem' }}>
              <span style={{ fontWeight: 500, color: 'var(--primary-blue)' }}>Hi, {user.name}</span>
              <button onClick={logout} className="nav-login" style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-dark)' }}>
                Logout
              </button>
            </div>
          ) : (
            <Link to="/auth" className="nav-login">
              <User size={18} />
              <span>{t('nav_login')}</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
