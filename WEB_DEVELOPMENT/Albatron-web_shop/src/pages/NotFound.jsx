import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';

export default function NotFound() {
  return (
    <div className="container page">
      <div className="empty-state">
        <ProductImage visual="washer" finish="white" className="nf-img" label="404" />
        <h1 className="nf-code">404</h1>
        <h2>Stranica nije pronađena</h2>
        <p>Izgleda da je ova stranica otišla na centrifugu. Proverite adresu ili se vratite na početnu.</p>
        <div className="row-gap">
          <Link to="/" className="btn btn-primary">Početna</Link>
          <Link to="/proizvodi" className="btn btn-outline">Svi proizvodi</Link>
        </div>
      </div>
    </div>
  );
}
