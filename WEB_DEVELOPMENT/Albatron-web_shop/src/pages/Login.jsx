import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Loader2, ShieldCheck, Truck, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/Header';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/profil';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Unesite korisničko ime i lozinku.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(identifier, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page auth-page">
      <div className="auth">
        <aside className="auth-aside">
          <Logo />
          <h2>Dobro došli nazad!</h2>
          <p>Prijavite se i iskoristite sve pogodnosti Albatron naloga.</p>
          <ul>
            <li><Truck size={18} /> Brže naručivanje sa sačuvanom adresom</li>
            <li><Heart size={18} /> Pregled istorije porudžbina</li>
            <li><ShieldCheck size={18} /> Ekskluzivne ponude za članove</li>
          </ul>
        </aside>

        <form className="auth-form" onSubmit={submit} noValidate>
          <h1>Prijava</h1>
          <p className="muted">Unesite korisničko ime ili email adresu.</p>

          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <label className="field">
            <span>Korisničko ime ili email</span>
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus />
          </label>

          <label className="field">
            <span>Lozinka</span>
            <div className="input-wrap">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button type="button" className="input-icon" onClick={() => setShowPass((s) => !s)} aria-label={showPass ? 'Sakrij lozinku' : 'Prikaži lozinku'}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? <Loader2 size={18} className="spin" /> : <LogIn size={18} />} Prijavi se
          </button>

          <div className="demo-box">
            <div><strong>Demo nalozi</strong> (iz <code>public/data/users.json</code>)</div>
            <span>marko / marko123</span>
            <span>jelena / jelena123</span>
          </div>

          <p className="muted small center">
            Nemate nalog? <Link to="/proizvodi">Nastavite kao gost</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
