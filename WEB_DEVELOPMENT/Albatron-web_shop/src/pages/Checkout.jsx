import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CheckCircle2, Truck, Store, Banknote, CreditCard } from 'lucide-react';
import { useCart, shippingFor } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { saveOrder } from '../utils/orders';
import { formatPrice } from '../utils/format';
import Breadcrumbs from '../components/Breadcrumbs';

export default function Checkout() {
  const { user } = useAuth();
  const { lines, subtotal, clearCart } = useCart();
  const [delivery, setDelivery] = useState('kurir');
  const [payment, setPayment] = useState('pouzecem');
  const [form, setForm] = useState({
    name: `${user.firstName} ${user.lastName}`,
    phone: user.phone ?? '',
    address: user.address ?? '',
    city: user.city ?? '',
    zip: user.zip ?? '',
    note: '',
  });
  const [errors, setErrors] = useState({});
  const [placed, setPlaced] = useState(null);

  if (placed) {
    return (
      <div className="container page">
        <div className="empty-state success-state">
          <CheckCircle2 size={64} />
          <h2>Hvala na kupovini, {user.firstName}!</h2>
          <p>Vaša porudžbina <strong>#{placed.id}</strong> u iznosu od <strong>{formatPrice(placed.total)}</strong> je uspešno primljena. Potvrdu smo poslali na {user.email}.</p>
          <div className="row-gap">
            <Link to="/profil" className="btn btn-primary">Moje porudžbine</Link>
            <Link to="/" className="btn btn-outline">Nazad na početnu</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!lines.length) return <Navigate to="/korpa" replace />;

  const shipping = delivery === 'radnja' ? 0 : shippingFor(subtotal);
  const total = subtotal + shipping;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 3) errs.name = 'Unesite ime i prezime.';
    if (!/^[0-9+\s/-]{6,}$/.test(form.phone.trim())) errs.phone = 'Unesite ispravan broj telefona.';
    if (delivery === 'kurir') {
      if (!form.address.trim()) errs.address = 'Unesite adresu.';
      if (!form.city.trim()) errs.city = 'Unesite grad.';
      if (!/^\d{5}$/.test(form.zip.trim())) errs.zip = 'Poštanski broj ima 5 cifara.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const order = saveOrder(user.id, {
      id: String(Date.now()).slice(-8),
      date: new Date().toISOString(),
      items: lines.map((l) => ({ id: l.id, name: l.product.name, slug: l.product.slug, qty: l.qty, price: l.product.price })),
      subtotal,
      shipping,
      total,
      delivery,
      payment,
      address: delivery === 'kurir' ? `${form.address}, ${form.zip} ${form.city}` : 'Preuzimanje u radnji',
    });
    clearCart();
    setPlaced(order);
    window.scrollTo({ top: 0 });
  };

  const Field = ({ k, label, ...rest }) => (
    <label className={`field ${errors[k] ? 'has-error' : ''}`}>
      <span>{label}</span>
      <input value={form[k]} onChange={set(k)} {...rest} />
      {errors[k] && <small className="field-error">{errors[k]}</small>}
    </label>
  );

  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Korpa', to: '/korpa' }, { label: 'Plaćanje' }]} />
      <h1>Završetak kupovine</h1>

      <form className="checkout" onSubmit={submit} noValidate>
        <div className="checkout-main">
          <section className="card">
            <h3><span className="step">1</span> Način isporuke</h3>
            <div className="options">
              <label className={`option ${delivery === 'kurir' ? 'is-active' : ''}`}>
                <input type="radio" name="delivery" checked={delivery === 'kurir'} onChange={() => setDelivery('kurir')} />
                <Truck size={22} />
                <span><strong>Kurirska dostava</strong><small>1–3 radna dana · {shippingFor(subtotal) ? formatPrice(shippingFor(subtotal)) : 'besplatno'}</small></span>
              </label>
              <label className={`option ${delivery === 'radnja' ? 'is-active' : ''}`}>
                <input type="radio" name="delivery" checked={delivery === 'radnja'} onChange={() => setDelivery('radnja')} />
                <Store size={22} />
                <span><strong>Preuzimanje u radnji</strong><small>Besplatno · istog dana</small></span>
              </label>
            </div>
          </section>

          <section className="card">
            <h3><span className="step">2</span> Podaci za isporuku</h3>
            <div className="form-grid">
              {Field({ k: 'name', label: 'Ime i prezime', autoComplete: 'name' })}
              {Field({ k: 'phone', label: 'Telefon', type: 'tel', autoComplete: 'tel' })}
              {delivery === 'kurir' && (
                <>
                  {Field({ k: 'address', label: 'Adresa', autoComplete: 'street-address', className: '' })}
                  {Field({ k: 'city', label: 'Grad', autoComplete: 'address-level2' })}
                  {Field({ k: 'zip', label: 'Poštanski broj', inputMode: 'numeric', autoComplete: 'postal-code' })}
                </>
              )}
              <label className="field field-full">
                <span>Napomena (opciono)</span>
                <textarea rows={3} value={form.note} onChange={set('note')} placeholder="npr. sprat, interfon, vreme isporuke…" />
              </label>
            </div>
          </section>

          <section className="card">
            <h3><span className="step">3</span> Način plaćanja</h3>
            <div className="options">
              <label className={`option ${payment === 'pouzecem' ? 'is-active' : ''}`}>
                <input type="radio" name="payment" checked={payment === 'pouzecem'} onChange={() => setPayment('pouzecem')} />
                <Banknote size={22} />
                <span><strong>Plaćanje pouzećem</strong><small>Gotovinom kuriru ili u radnji</small></span>
              </label>
              <label className={`option ${payment === 'kartica' ? 'is-active' : ''}`}>
                <input type="radio" name="payment" checked={payment === 'kartica'} onChange={() => setPayment('kartica')} />
                <CreditCard size={22} />
                <span><strong>Kartica pri preuzimanju</strong><small>Mogućnost plaćanja na rate</small></span>
              </label>
            </div>
          </section>
        </div>

        <aside className="summary">
          <h3>Vaša porudžbina</h3>
          <ul className="summary-lines">
            {lines.map((l) => (
              <li key={l.id}>
                <span>{l.qty} × {l.product.name}</span>
                <strong>{formatPrice(l.qty * l.product.price)}</strong>
              </li>
            ))}
          </ul>
          <dl>
            <div><dt>Međuzbir</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div><dt>Dostava</dt><dd>{shipping ? formatPrice(shipping) : 'Besplatno'}</dd></div>
            <div className="total"><dt>Ukupno</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          <button type="submit" className="btn btn-accent btn-lg btn-block">Potvrdi porudžbinu</button>
          <p className="muted small center">Potvrdom prihvatate uslove kupovine.</p>
        </aside>
      </form>
    </div>
  );
}
