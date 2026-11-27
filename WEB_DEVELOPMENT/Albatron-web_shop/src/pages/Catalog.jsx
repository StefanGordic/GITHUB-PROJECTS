import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, SearchX } from 'lucide-react';
import { categories, getCategory, products, searchProducts } from '../data/products';
import { discountPercent, formatPrice, pluralize } from '../utils/format';
import ProductCard from '../components/ProductCard';
import Breadcrumbs from '../components/Breadcrumbs';
import NotFound from './NotFound';

const SORTS = {
  relevant: { label: 'Preporučeno', fn: null },
  'price-asc': { label: 'Cena: od najniže', fn: (a, b) => a.price - b.price },
  'price-desc': { label: 'Cena: od najviše', fn: (a, b) => b.price - a.price },
  rating: { label: 'Najbolje ocenjeno', fn: (a, b) => b.rating - a.rating },
  discount: { label: 'Najveći popust', fn: (a, b) => discountPercent(b) - discountPercent(a) },
  name: { label: 'Naziv A–Z', fn: (a, b) => a.name.localeCompare(b.name, 'sr') },
};

export default function Catalog() {
  const { categoryId } = useParams();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() || '';
  const isSearch = pathname === '/pretraga';
  const category = categoryId ? getCategory(categoryId) : null;

  // Osnovni skup proizvoda za ovu stranicu (kategorija / pretraga / svi)
  const base = useMemo(() => {
    let list = isSearch ? searchProducts(query) : products;
    if (categoryId) list = list.filter((p) => p.category === categoryId);
    return list;
  }, [isSearch, query, categoryId]);

  const priceMax = useMemo(() => Math.max(0, ...base.map((p) => p.price)), [base]);
  const availableBrands = useMemo(() => [...new Set(base.map((p) => p.brand))].sort(), [base]);

  const [selectedBrands, setSelectedBrands] = useState([]);
  const [maxPrice, setMaxPrice] = useState(null);
  const [onlySale, setOnlySale] = useState(params.get('akcija') === '1');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('relevant');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Resetovanje filtera kada se promeni kategorija ili upit
  useEffect(() => {
    setSelectedBrands([]);
    setMaxPrice(null);
    setInStock(false);
    setOnlySale(params.get('akcija') === '1');
    setFiltersOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, query, params.get('akcija')]);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', filtersOpen);
    return () => document.body.classList.remove('no-scroll');
  }, [filtersOpen]);

  const filtered = useMemo(() => {
    let list = base.filter(
      (p) =>
        (!selectedBrands.length || selectedBrands.includes(p.brand)) &&
        (maxPrice == null || p.price <= maxPrice) &&
        (!onlySale || discountPercent(p) > 0) &&
        (!inStock || p.stock > 0),
    );
    const fn = SORTS[sort].fn;
    if (fn) list = [...list].sort(fn);
    return list;
  }, [base, selectedBrands, maxPrice, onlySale, inStock, sort]);

  if (categoryId && !category) return <NotFound />;

  const toggleBrand = (b) => setSelectedBrands((s) => (s.includes(b) ? s.filter((x) => x !== b) : [...s, b]));
  const activeFilters = selectedBrands.length + (maxPrice != null ? 1 : 0) + (onlySale ? 1 : 0) + (inStock ? 1 : 0);
  const resetFilters = () => {
    setSelectedBrands([]);
    setMaxPrice(null);
    setOnlySale(false);
    setInStock(false);
  };

  const title = isSearch ? `Rezultati pretrage: „${query}”` : category ? category.name : onlySale && params.get('akcija') === '1' ? 'Akcije' : 'Svi proizvodi';
  const crumbs = isSearch ? [{ label: 'Pretraga' }] : category ? [{ label: 'Proizvodi', to: '/proizvodi' }, { label: category.name }] : [{ label: 'Proizvodi' }];

  return (
    <div className="container page">
      <Breadcrumbs items={crumbs} />

      <div className="catalog-head">
        <div>
          <h1>{title}</h1>
          {category && <p className="muted">{category.description}</p>}
        </div>
      </div>

      <div className="catalog">
        <div className={`filters-backdrop ${filtersOpen ? 'is-open' : ''}`} onClick={() => setFiltersOpen(false)} />
        <aside className={`filters ${filtersOpen ? 'is-open' : ''}`}>
          <div className="filters-head">
            <h3>Filteri</h3>
            {activeFilters > 0 && <button className="btn-link" onClick={resetFilters}>Poništi sve</button>}
            <button className="icon-btn filters-close" onClick={() => setFiltersOpen(false)} aria-label="Zatvori filtere">
              <X size={22} />
            </button>
          </div>

          {!isSearch && (
            <div className="filter-group">
              <h4>Kategorija</h4>
              <ul className="filter-cats">
                <li><Link to="/proizvodi" className={!categoryId ? 'is-active' : ''}>Svi proizvodi</Link></li>
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link to={`/kategorija/${c.id}`} className={c.id === categoryId ? 'is-active' : ''}>{c.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {availableBrands.length > 0 && (
            <div className="filter-group">
              <h4>Brend</h4>
              {availableBrands.map((b) => (
                <label key={b} className="check">
                  <input type="checkbox" checked={selectedBrands.includes(b)} onChange={() => toggleBrand(b)} />
                  <span className="check-box" />
                  {b}
                  <span className="check-count">{base.filter((p) => p.brand === b).length}</span>
                </label>
              ))}
            </div>
          )}

          {priceMax > 0 && (
            <div className="filter-group">
              <h4>Cena do</h4>
              <input
                type="range"
                className="range"
                min={0}
                max={priceMax}
                step={1000}
                value={maxPrice ?? priceMax}
                onChange={(e) => setMaxPrice(Number(e.target.value) >= priceMax ? null : Number(e.target.value))}
              />
              <div className="range-values">
                <span>0 RSD</span>
                <strong>{formatPrice(maxPrice ?? priceMax)}</strong>
              </div>
            </div>
          )}

          <div className="filter-group">
            <h4>Ostalo</h4>
            <label className="check">
              <input type="checkbox" checked={onlySale} onChange={(e) => setOnlySale(e.target.checked)} />
              <span className="check-box" /> Samo na akciji
            </label>
            <label className="check">
              <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
              <span className="check-box" /> Samo na stanju
            </label>
          </div>

          <button className="btn btn-primary btn-block filters-apply" onClick={() => setFiltersOpen(false)}>
            Prikaži {filtered.length} {pluralize(filtered.length, 'proizvod', 'proizvoda', 'proizvoda')}
          </button>
        </aside>

        <section className="catalog-main">
          <div className="toolbar">
            <span className="muted">
              <strong>{filtered.length}</strong> {pluralize(filtered.length, 'proizvod', 'proizvoda', 'proizvoda')}
            </span>
            <div className="toolbar-right">
              <button className="btn btn-outline btn-sm filters-toggle" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal size={16} /> Filteri {activeFilters > 0 && <span className="pill-count">{activeFilters}</span>}
              </button>
              <label className="select">
                <span className="sr-only">Sortiraj</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  {Object.entries(SORTS).map(([k, s]) => (
                    <option key={k} value={k}>{s.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {filtered.length ? (
            <div className="product-grid product-grid-catalog">
              {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="empty-state">
              <SearchX size={48} />
              <h3>Nema proizvoda</h3>
              <p>
                {isSearch && !base.length
                  ? `Nismo pronašli proizvode za „${query}”. Pokušajte sa drugim pojmom.`
                  : 'Nijedan proizvod ne odgovara izabranim filterima.'}
              </p>
              {activeFilters > 0 ? (
                <button className="btn btn-primary" onClick={resetFilters}>Poništi filtere</button>
              ) : (
                <Link to="/proizvodi" className="btn btn-primary">Svi proizvodi</Link>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
