import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { categories } from '../data/products';
import { Logo } from './Header';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>Albatron je online prodavnica bele tehnike sa preko 2.000 artikala vodećih svetskih brendova, brzom dostavom i stručnom podrškom.</p>
        </div>
        <div>
          <h4>Kategorije</h4>
          <ul>
            {categories.slice(0, 6).map((c) => (
              <li key={c.id}><Link to={`/kategorija/${c.id}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Kupovina</h4>
          <ul>
            <li><Link to="/proizvodi?akcija=1">Akcije</Link></li>
            <li><Link to="/korpa">Korpa</Link></li>
            <li><Link to="/profil">Moj nalog</Link></li>
            <li><Link to="/proizvodi">Svi proizvodi</Link></li>
          </ul>
        </div>
        <div>
          <h4>Kontakt</h4>
          <ul className="footer-contact">
            <li><Phone size={16} /> 011 / 400 50 60</li>
            <li><Mail size={16} /> podrska@albatron.rs</li>
            <li><MapPin size={16} /> Bulevar Mihajla Pupina 10, Beograd</li>
            <li><Clock size={16} /> Pon–Sub: 08–20h</li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} Albatron. Sva prava zadržana.</span>
          <span className="pay-methods">
            <span>Visa</span><span>Mastercard</span><span>Dina</span><span>Pouzećem</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
