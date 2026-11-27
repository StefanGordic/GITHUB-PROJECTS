import React from "react";
import { Link } from "react-router-dom";
import styles from "./Footer.module.scss";
import image1 from "../img/logoPic.png";
import image2 from "../img/cool.png";

const Footer = () => {
  return (
    <footer className={styles.footerMain}>
      <div className={styles.imgCapt}>
        <h1>eKuvar</h1>
        <img src={image1} alt="pic1"/>
      </div>

      <div className={styles.footerBox}>
        <h3>Korisni linkovi:</h3>
        <ul className={styles.footerLinks}>
          <li><Link to="/">Pocetna</Link></li>
          <li><Link to="/omiljeni-recepti">Omiljeni recepti</Link></li>
          <li><Link to="/">Kategorije</Link></li>
          <li><Link to="/dodaj-recept">Dodaj recept</Link></li>
          <li><Link to="/oceni-recept">Oceni recept</Link></li>
          <li><Link to="/profil">Profil</Link></li>
        </ul>
      </div>

      <div className={styles.footerProjekat}>
        <p>
          Ova web aplikacija je napravljena za potrebe projekta
          iz predmeta Softversko inzenjerstvo
        </p>
        <img src={image2} alt="pic2"/>
      </div>

      <div className={styles.footerTim}>
        <h3>Projektni tim:</h3>
        <ul>
          <li>
            <p>Stefan Gordic 4/2021</p>
            <h6>front-end developer</h6>
          </li>
          <li>
            <p>Djordje Jankovic 61/2021</p>
            <h6>backend developer</h6>
          </li>
          <li>
            <p>Aleksandar Jecmenic 49/2021</p>
            <h6>team leader</h6>
          </li>
        </ul>
      </div>
    </footer>
  );
};

export default Footer;
