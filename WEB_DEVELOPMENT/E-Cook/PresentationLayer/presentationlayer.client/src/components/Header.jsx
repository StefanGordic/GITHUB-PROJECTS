import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaBars, FaTimes, FaSignOutAlt } from "react-icons/fa";
import styles from "./Header.module.scss"; 
import image1 from "../img/logoPic.png";

const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <header className={styles.header}>
      <div className={styles.logoAndCaption}>
        <img src={image1} alt="Logo" />
        <h1>eKuvar</h1>
      </div>

      <nav className={`${styles.navMenu} ${menuOpen ? styles.active : ""}`}>
        <ul className={styles.navbarLinks}>
          <li>
            <Link to="/" onClick={() => setMenuOpen(false)}>Pocetna</Link>
          </li>
          <li>
            <Link to="/omiljeni-recepti" onClick={() => setMenuOpen(false)}>Omiljeni recepti</Link>
          </li>
          <li>
            <Link to="/ocenjeni-recepti" onClick={() => setMenuOpen(false)}>Ocenjeni recepti</Link>
          </li>
          <li>
            <Link to="/svi-recepti" onClick={() => setMenuOpen(false)}>Svi recepti</Link>
          </li>
          <li>
            <Link to="/dodaj-recept" onClick={() => setMenuOpen(false)}>Dodaj recept</Link>
          </li>
          <li>
            <Link to="/moji-recepti" onClick={() => setMenuOpen(false)}>Moji recepti</Link>
          </li>
          <li>
            <Link to="/profil" onClick={() => setMenuOpen(false)}>Profil</Link>
          </li>
          <li>
            <button 
              onClick={handleLogout} 
              className={styles.logoutBtn}
              title="Logout"
            >
              <FaSignOutAlt />
            </button>
          </li>
        </ul>
      </nav>

      <div className={styles.burger} onClick={toggleMenu}>
        {menuOpen ? <FaTimes /> : <FaBars />}
      </div>
    </header>
  );
};

export default Header;
