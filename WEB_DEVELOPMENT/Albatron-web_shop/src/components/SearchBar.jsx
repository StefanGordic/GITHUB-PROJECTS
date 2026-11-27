import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { getCategory, searchProducts } from '../data/products';
import { formatPrice } from '../utils/format';
import ProductImage from './ProductImage';

const POPULAR = ['frižider', 'veš mašina', 'klima', 'Bosch', 'sudomašina'];

export default function SearchBar({ className = '' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const q = location.pathname === '/pretraga' ? new URLSearchParams(location.search).get('q') || '' : '';
    setQuery(q);
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const trimmed = query.trim();
  const allResults = useMemo(() => (trimmed.length >= 2 ? searchProducts(trimmed) : []), [trimmed]);
  const results = allResults.slice(0, 6);

  const goToSearch = (q) => {
    navigate(`/pretraga?q=${encodeURIComponent(q)}`);
    setOpen(false);
    inputRef.current?.blur();
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (active >= 0 && results[active]) {
      navigate(`/proizvod/${results[active].slug}`);
      setOpen(false);
      inputRef.current?.blur();
    } else if (trimmed) {
      goToSearch(trimmed);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className={`search ${className} ${open ? 'is-open' : ''}`} ref={wrapRef}>
      <form className="search-form" role="search" onSubmit={onSubmit}>
        <Search className="search-icon" size={20} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          placeholder="Pretražite frižidere, veš mašine, brendove…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          aria-label="Pretraga proizvoda"
          aria-autocomplete="list"
          aria-expanded={open}
          autoComplete="off"
        />
        {query && (
          <button type="button" className="search-clear" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="Obriši">
            <X size={16} />
          </button>
        )}
        <button type="submit" className="search-submit">Traži</button>
      </form>

      {open && (
        <div className="search-dropdown" role="listbox">
          {trimmed.length < 2 ? (
            <div className="search-popular">
              <span>Popularne pretrage</span>
              <div className="chips">
                {POPULAR.map((p) => (
                  <button key={p} type="button" className="chip" onClick={() => goToSearch(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="search-empty">Nema rezultata za „{trimmed}”.</div>
          ) : (
            <>
              <ul>
                {results.map((p, i) => (
                  <li key={p.id}>
                    <Link
                      to={`/proizvod/${p.slug}`}
                      className={`search-item ${i === active ? 'is-active' : ''}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => setOpen(false)}
                      role="option"
                      aria-selected={i === active}
                    >
                      <ProductImage product={p} tint={getCategory(p.category)?.tint} className="pimg-xs" />
                      <span className="search-item-text">
                        <strong>{p.name}</strong>
                        <small>{getCategory(p.category)?.name}</small>
                      </span>
                      <span className="search-item-price">{formatPrice(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" className="search-all" onClick={() => goToSearch(trimmed)}>
                Prikaži sve rezultate ({allResults.length}) <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
