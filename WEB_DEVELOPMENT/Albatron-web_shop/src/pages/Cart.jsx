import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck, ShieldCheck } from 'lucide-react';
import { useCart, shippingFor, FREE_SHIPPING_LIMIT } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { getCategory } from '../data/products';
import { formatPrice, pluralize } from '../utils/format';
import ProductImage from '../components/ProductImage';
import Breadcrumbs from '../components/Breadcrumbs';

export default function Cart() {
  const { lines, count, subtotal, savings, setQty, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;
  const toFree = Math.max(0, FREE_SHIPPING_LIMIT - subtotal);

  if (!lines.length) {
    return (
      <div className="container page">
        <Breadcrumbs items={[{ label: 'Korpa' }]} />
        <div className="empty-state empty-cart">
          <ShoppingBag size={56} />
          <h2>Vaša korpa je prazna</h2>
          <p>Pogledajte našu ponudu i pronađite uređaj po svojoj meri.</p>
          <Link to="/proizvodi" className="btn btn-primary btn-lg">Započni kupovinu <ArrowRight size={18} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Korpa' }]} />
      <div className="cart-head">
        <h1>Korpa <span className="muted">({count} {pluralize(count, 'artikal', 'artikla', 'artikala')})</span></h1>
        <button className="btn-link danger" onClick={clearCart}><Trash2 size={15} /> Isprazni korpu</button>
      </div>

      <div className="cart">
        <ul className="cart-lines">
          {lines.map(({ id, qty, product }) => (
            <li key={id} className="cart-line">
              <Link to={`/proizvod/${product.slug}`} className="cart-thumb">
                <ProductImage product={product} tint={getCategory(product.category)?.tint} />
              </Link>
              <div className="cart-info">
                <span className="pc-brand">{product.brand}</span>
                <Link to={`/proizvod/${product.slug}`} className="cart-name">{product.name}</Link>
                <span className="muted small">Šifra: {product.sku} · {product.stock <= 5 ? `još ${product.stock} na stanju` : 'na stanju'}</span>
              </div>
              <div className="qty qty-sm">
                <button onClick={() => setQty(id, qty - 1)} disabled={qty <= 1} aria-label="Smanji"><Minus size={14} /></button>
                <input
                  type="number"
                  min={1}
                  max={product.stock}
                  value={qty}
                  onChange={(e) => setQty(id, Number(e.target.value) || 1)}
                  aria-label="Količina"
                />
                <button onClick={() => setQty(id, qty + 1)} disabled={qty >= product.stock} aria-label="Povećaj"><Plus size={14} /></button>
              </div>
              <div className="cart-price">
                <strong>{formatPrice(product.price * qty)}</strong>
                {qty > 1 && <span className="muted small">{formatPrice(product.price)} / kom</span>}
                {product.oldPrice && <s className="muted small">{formatPrice(product.oldPrice * qty)}</s>}
              </div>
              <button className="icon-btn cart-remove" onClick={() => removeItem(id)} aria-label={`Ukloni ${product.name}`}>
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>

        <aside className="summary">
          <h3>Pregled porudžbine</h3>
          {toFree > 0 ? (
            <div className="ship-progress">
              <span>Još <strong>{formatPrice(toFree)}</strong> do besplatne dostave</span>
              <div className="progress"><span style={{ width: `${(subtotal / FREE_SHIPPING_LIMIT) * 100}%` }} /></div>
            </div>
          ) : (
            <div className="ship-progress ship-free"><Truck size={16} /> Ostvarili ste besplatnu dostavu!</div>
          )}
          <dl>
            <div><dt>Međuzbir</dt><dd>{formatPrice(subtotal)}</dd></div>
            {savings > 0 && <div className="saving"><dt>Ušteda</dt><dd>-{formatPrice(savings)}</dd></div>}
            <div><dt>Dostava</dt><dd>{shipping ? formatPrice(shipping) : 'Besplatno'}</dd></div>
            <div className="total"><dt>Ukupno</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          <p className="muted small">PDV je uračunat u cenu.</p>
          <button className="btn btn-accent btn-lg btn-block" onClick={() => navigate('/placanje')}>
            {user ? 'Nastavi na plaćanje' : 'Prijavi se i plati'} <ArrowRight size={18} />
          </button>
          <Link to="/proizvodi" className="btn btn-ghost btn-block">Nastavi kupovinu</Link>
          <div className="summary-trust"><ShieldCheck size={16} /> Sigurna kupovina · 14 dana za povraćaj</div>
        </aside>
      </div>
    </div>
  );
}
