import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShoppingCart, Minus, Plus, Truck, ShieldCheck, RotateCcw, Store, Check, CreditCard } from 'lucide-react';
import { getCategory, getProductBySlug, getRelatedProducts } from '../data/products';
import { discountPercent, formatPrice } from '../utils/format';
import { useAddToCart } from '../hooks/useAddToCart';
import { useCart } from '../context/CartContext';
import ProductImage from '../components/ProductImage';
import ProductCard from '../components/ProductCard';
import Rating from '../components/Rating';
import Breadcrumbs from '../components/Breadcrumbs';
import NotFound from './NotFound';

const VIEWS = [
  { id: 0, label: 'Prednja strana', className: '' },
  { id: 1, label: 'Detalj', className: 'view-detail' },
  { id: 2, label: 'Ambijent', className: 'view-ambient' },
];

const TABS = [
  { id: 'opis', label: 'Opis' },
  { id: 'specifikacije', label: 'Specifikacije' },
  { id: 'isporuka', label: 'Isporuka i garancija' },
];

export default function ProductPage() {
  const { slug } = useParams();
  const product = getProductBySlug(slug);
  const addToCart = useAddToCart();
  const { getQty } = useCart();

  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [tab, setTab] = useState('opis');

  useEffect(() => {
    setQty(1);
    setView(0);
    setTab('opis');
    if (product) document.title = `${product.name} | Albatron`;
    return () => { document.title = 'Albatron | Bela tehnika online'; };
  }, [slug, product]);

  if (!product) return <NotFound />;

  const category = getCategory(product.category);
  const discount = discountPercent(product);
  const related = getRelatedProducts(product);
  const inCart = getQty(product.id);
  const maxQty = Math.max(0, product.stock - inCart);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="container page">
      <Breadcrumbs
        items={[
          { label: 'Proizvodi', to: '/proizvodi' },
          { label: category.name, to: `/kategorija/${category.id}` },
          { label: product.name },
        ]}
      />

      <div className="pdp">
        {/* GALERIJA */}
        <div className="pdp-gallery">
          <div className={`pdp-main-img ${VIEWS[view].className}`}>
            <ProductImage product={product} tint={category.tint} />
            <div className="pc-tags">
              {discount > 0 && <span className="tag tag-sale tag-lg">-{discount}%</span>}
              {product.badge && <span className="tag tag-badge tag-lg">{product.badge}</span>}
            </div>
          </div>
          <div className="pdp-thumbs">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                className={`pdp-thumb ${v.className} ${view === v.id ? 'is-active' : ''}`}
                onClick={() => setView(v.id)}
                aria-label={v.label}
              >
                <ProductImage product={product} tint={category.tint} />
              </button>
            ))}
          </div>
        </div>

        {/* INFO */}
        <div className="pdp-info">
          <div className="pdp-meta">
            <Link to={`/pretraga?q=${encodeURIComponent(product.brand)}`} className="pdp-brand">{product.brand}</Link>
            <span className="muted">Šifra: {product.sku}</span>
          </div>
          <h1 className="pdp-title">{product.name}</h1>
          <div className="pdp-rating">
            <Rating value={product.rating} count={product.reviews} size={16} />
            {product.energyClass && (
              <span className={`energy energy-inline energy-${product.energyClass.charAt(0)}`}>
                Energetska klasa {product.energyClass}
              </span>
            )}
          </div>
          <p className="pdp-short">{product.shortDescription}</p>

          <ul className="pdp-highlights">
            {product.features.slice(0, 4).map((f) => (
              <li key={f}><Check size={16} /> {f}</li>
            ))}
          </ul>

          <div className="pdp-buy">
            <div className="pdp-price">
              {product.oldPrice && (
                <div className="pdp-price-old">
                  <s>{formatPrice(product.oldPrice)}</s>
                  <span className="save">Ušteda {formatPrice(product.oldPrice - product.price)}</span>
                </div>
              )}
              <strong className={discount ? 'price-sale' : ''}>{formatPrice(product.price)}</strong>
              <span className="pdp-installments">
                <CreditCard size={15} /> ili 12 rata × {formatPrice(product.price / 12)}
              </span>
            </div>

            <div className={`stock ${outOfStock ? 'stock-out' : lowStock ? 'stock-low' : 'stock-in'}`}>
              <span className="stock-dot" />
              {outOfStock ? 'Trenutno nije na stanju' : lowStock ? `Poslednji komadi – još ${product.stock} na stanju` : 'Na stanju – isporuka za 1–3 radna dana'}
            </div>

            <div className="pdp-actions">
              <div className="qty" aria-label="Količina">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || outOfStock} aria-label="Smanji">
                  <Minus size={16} />
                </button>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, maxQty)}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(Number(e.target.value) || 1, Math.max(1, maxQty))))}
                  disabled={outOfStock}
                />
                <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty || outOfStock} aria-label="Povećaj">
                  <Plus size={16} />
                </button>
              </div>
              <button
                className="btn btn-accent btn-lg pdp-buy-btn"
                disabled={outOfStock || maxQty <= 0}
                onClick={() => {
                  addToCart(product, Math.min(qty, maxQty));
                  setQty(1);
                }}
              >
                <ShoppingCart size={20} /> {outOfStock ? 'Rasprodato' : maxQty <= 0 ? 'Maksimum u korpi' : 'Kupi'}
              </button>
            </div>
            {inCart > 0 && (
              <p className="pdp-incart">
                <Check size={15} /> U korpi: {inCart} kom. · <Link to="/korpa">Idi na korpu</Link>
              </p>
            )}
          </div>

          <ul className="pdp-perks">
            <li><Truck size={20} /><span><strong>Besplatna dostava</strong>na teritoriji cele Srbije</span></li>
            <li><ShieldCheck size={20} /><span><strong>{product.warranty} meseci garancije</strong>ovlašćeni servis</span></li>
            <li><RotateCcw size={20} /><span><strong>14 dana za povraćaj</strong>bez objašnjenja</span></li>
            <li><Store size={20} /><span><strong>Preuzimanje u radnji</strong>besplatno, istog dana</span></li>
          </ul>
        </div>
      </div>

      {/* TABOVI */}
      <section className="pdp-tabs">
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="tab-panel" role="tabpanel">
          {tab === 'opis' && (
            <div className="tab-desc">
              <div>
                <h3>O proizvodu</h3>
                {product.description.map((p, i) => <p key={i}>{p}</p>)}
              </div>
              <div className="feature-box">
                <h3>Ključne karakteristike</h3>
                <ul>
                  {product.features.map((f) => (
                    <li key={f}><Check size={18} /> {f}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'specifikacije' && (
            <table className="spec-table">
              <tbody>
                <tr><th>Brend</th><td>{product.brand}</td></tr>
                <tr><th>Kategorija</th><td>{category.name}</td></tr>
                {product.energyClass && <tr><th>Energetska klasa</th><td>{product.energyClass}</td></tr>}
                {Object.entries(product.specs).map(([k, v]) => (
                  <tr key={k}><th>{k}</th><td>{v}</td></tr>
                ))}
                <tr><th>Garancija</th><td>{product.warranty} meseci</td></tr>
              </tbody>
            </table>
          )}

          {tab === 'isporuka' && (
            <div className="tab-desc">
              <div>
                <h3>Isporuka</h3>
                <p>Porudžbine primljene do 14h šaljemo istog dana. Isporuka na teritoriji Srbije traje 1–3 radna dana. Za porudžbine preko 10.000 RSD dostava je besplatna, a kurir unosi uređaj u stan.</p>
                <p>Ugradnju i povezivanje uređaja možete naručiti uz porudžbinu – naši serviseri dolaze u dogovoreno vreme.</p>
              </div>
              <div>
                <h3>Garancija i povraćaj</h3>
                <p>Na ovaj proizvod važi garancija od {product.warranty} meseci uz servisnu mrežu u preko 40 gradova. Proizvod možete vratiti u roku od 14 dana od prijema, bez navođenja razloga.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Slični proizvodi</h2>
            <Link to={`/kategorija/${category.id}`} className="link-more">Sve iz kategorije</Link>
          </div>
          <div className="product-grid">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
