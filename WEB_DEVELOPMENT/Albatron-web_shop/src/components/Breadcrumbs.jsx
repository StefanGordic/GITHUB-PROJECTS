import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs" aria-label="Putanja">
      <Link to="/" aria-label="Početna"><Home size={15} /></Link>
      {items.map((item, i) => (
        <span key={i} className="crumb">
          <ChevronRight size={14} />
          {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
