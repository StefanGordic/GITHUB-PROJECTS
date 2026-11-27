import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Mail, Phone, MapPin, Package, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getOrders } from '../utils/orders';
import { formatPrice } from '../utils/format';
import Breadcrumbs from '../components/Breadcrumbs';

export default function Profile() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const orders = getOrders(user.id);

  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Moj nalog' }]} />
      <div className="profile">
        <aside className="card profile-card">
          <div className="avatar">{user.firstName[0]}{user.lastName[0]}</div>
          <h2>{user.firstName} {user.lastName}</h2>
          <span className="muted">@{user.username}</span>
          <ul className="profile-info">
            <li><Mail size={16} /> {user.email}</li>
            <li><Phone size={16} /> {user.phone}</li>
            <li><MapPin size={16} /> {user.address}, {user.zip} {user.city}</li>
          </ul>
          <button className="btn btn-outline btn-block" onClick={() => { logout(); navigate('/'); }}>
            <LogOut size={16} /> Odjavi se
          </button>
        </aside>

        <section className="profile-main">
          <div className="stat-row">
            <div className="stat"><Package size={22} /><strong>{orders.length}</strong><span>porudžbina</span></div>
            <div className="stat"><ShoppingBag size={22} /><strong>{count}</strong><span>u korpi</span></div>
            <div className="stat"><strong>{formatPrice(orders.reduce((s, o) => s + o.total, 0))}</strong><span>ukupno potrošeno</span></div>
          </div>

          <div className="card">
            <h3>Moje porudžbine</h3>
            {orders.length === 0 ? (
              <div className="empty-inline">
                <p className="muted">Još uvek nemate porudžbina.</p>
                <Link to="/proizvodi" className="btn btn-primary btn-sm">Započni kupovinu</Link>
              </div>
            ) : (
              <ul className="orders">
                {orders.map((o) => (
                  <li key={o.id} className="order">
                    <div className="order-head">
                      <strong>#{o.id}</strong>
                      <span className="muted small">{new Date(o.date).toLocaleString('sr-RS')}</span>
                      <span className="badge-status">U obradi</span>
                    </div>
                    <ul className="order-items">
                      {o.items.map((it) => (
                        <li key={it.id}>
                          <Link to={`/proizvod/${it.slug}`}>{it.qty} × {it.name}</Link>
                          <span>{formatPrice(it.qty * it.price)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="order-foot">
                      <span className="muted small">{o.address}</span>
                      <strong>{formatPrice(o.total)}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
