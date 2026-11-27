import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, User, ShoppingCart, Truck, Phone, CreditCard, Percent, ChevronRight, LogIn } from 'lucide-react';
import SearchBar from './SearchBar';
import { categories } from '../data/products';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Albatron – početna">
      <span className="logo-mark">A</span>
      <span className="logo-text">
        Albatron<small>bela tehnika</small>
      </span>
    </Link>
  );
}

export default function Header() {
  const { count } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', menuOpen);
  }, [menuOpen]);

  // Kratka animacija ikonice korpe kada se promeni broj artikala
  useEffect(() => {
    if (!count) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [count]);

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="container topbar-inner">
          <span><Truck size={15} /> Besplatna dostava preko 10.000 RSD</span>
          <span className="hide-md"><CreditCard size={15} /> Plaćanje do 24 rate bez kamate</span>
          <span className="hide-sm"><Phone size={15} /> 011 / 400 50 60</span>
        </div>
      </div>

      <div className="header-main">
        <div className="container header-main-inner">
          <button className="icon-btn menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Otvori meni">
            <Menu size={24} />
          </button>
          <Logo />
          <SearchBar className="header-search" />
          <div className="header-actions">
            <Link to={user ? '/profil' : '/prijava'} className="action-link">
              <span className="action-icon"><User size={22} /></span>
              <span className="action-label">
                <small>{user ? 'Zdravo,' : 'Moj nalog'}</small>
                {user ? user.firstName : 'Prijava'}
              </span>
            </Link>
            <Link to="/korpa" className="action-link">
              <span className={`action-icon cart-icon ${bump ? 'bump' : ''}`}>
                <ShoppingCart size={22} />
                {count > 0 && <span className="cart-badge">{count > 99 ? '99+' : count}</span>}
              </span>
              <span className="action-label">
                <small>Vaša</small>Korpa
              </span>
            </Link>
          </div>
        </div>
      </div>

      <nav className="cat-nav" aria-label="Kategorije">
        <div className="container cat-nav-inner">
          <NavLink to="/proizvodi" end className="cat-link">Svi proizvodi</NavLink>
          {categories.map((c) => (
            <NavLink key={c.id} to={`/kategorija/${c.id}`} className="cat-link">
              {c.name}
            </NavLink>
          ))}
          <Link to="/proizvodi?akcija=1" className="cat-link cat-link-sale">
            <Percent size={14} /> Akcije
          </Link>
        </div>
      </nav>

      {/* Mobilni meni */}
      <div className={`drawer-backdrop ${menuOpen ? 'is-open' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`drawer ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen}>
        <div className="drawer-head">
          <Logo />
          <button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Zatvori meni">
            <X size={24} />
          </button>
        </div>
        <Link to={user ? '/profil' : '/prijava'} className="drawer-user">
          {user ? <User size={20} /> : <LogIn size={20} />}
          {user ? `${user.firstName} ${user.lastName}` : 'Prijavite se'}
        </Link>
        <nav className="drawer-nav">
          <span className="drawer-title">Kategorije</span>
          <NavLink to="/proizvodi" end>Svi proizvodi <ChevronRight size={18} /></NavLink>
          {categories.map((c) => (
            <NavLink key={c.id} to={`/kategorija/${c.id}`}>
              {c.name} <ChevronRight size={18} />
            </NavLink>
          ))}
          <Link to="/proizvodi?akcija=1" className="drawer-sale">
            <span><Percent size={16} /> Akcije</span> <ChevronRight size={18} />
          </Link>
        </nav>
      </aside>
    </header>
  );
}
