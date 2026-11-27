import { Link } from 'react-router-dom';
import { ArrowRight, Truck, ShieldCheck, CreditCard, Headphones, Sparkles, Zap } from 'lucide-react';
import { categories, products, getProductBySlug } from '../data/products';
import { discountPercent, formatPrice } from '../utils/format';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';

const BENEFITS = [
  { icon: Truck, title: 'Besplatna dostava', text: 'Za porudžbine preko 10.000 RSD' },
  { icon: ShieldCheck, title: 'Garancija do 5 godina', text: 'Ovlašćeni servisi širom Srbije' },
  { icon: CreditCard, title: 'Do 24 rate', text: 'Bez kamate, platnim karticama' },
  { icon: Headphones, title: 'Stručna podrška', text: 'Savetnici dostupni 6 dana u nedelji' },
];

export default function Home() {
  const deals = [...products].filter((p) => discountPercent(p) > 0).sort((a, b) => discountPercent(b) - discountPercent(a)).slice(0, 8);
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const hero = getProductBySlug('lg-gslv50pzxe-side-by-side-frizider') ?? products[0];
  const brands = [...new Set(products.map((p) => p.brand))];

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={16} /> Novembarske akcije – do -25%</span>
            <h1>
              Bela tehnika koja <span className="grad-text">radi za vas</span>
            </h1>
            <p>Frižideri, veš mašine, sudomašine i klime vodećih brendova. Brza dostava na kućnu adresu, ugradnja i plaćanje na rate.</p>
            <div className="hero-cta">
              <Link to="/proizvodi?akcija=1" className="btn btn-accent btn-lg">
                Pogledaj akcije <ArrowRight size={18} />
              </Link>
              <Link to="/proizvodi" className="btn btn-glass btn-lg">Svi proizvodi</Link>
            </div>
            <ul className="hero-stats">
              <li><strong>2.000+</strong><span>artikala</span></li>
              <li><strong>48h</strong><span>dostava</span></li>
              <li><strong>4,8★</strong><span>ocena kupaca</span></li>
            </ul>
          </div>

          <div className="hero-visual">
            <div className="hero-glow" />
            <ProductImage product={hero} className="hero-img" />
            <Link to={`/proizvod/${hero.slug}`} className="hero-card">
              <span className="hero-card-tag"><Zap size={14} /> Ponuda nedelje</span>
              <strong>{hero.name}</strong>
              <span className="hero-card-price">
                {hero.oldPrice && <s>{formatPrice(hero.oldPrice)}</s>}
                {formatPrice(hero.price)}
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* BENEFITI */}
      <section className="container benefits">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="benefit">
            <span className="benefit-icon"><Icon size={22} /></span>
            <div>
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          </div>
        ))}
      </section>

      {/* KATEGORIJE */}
      <section className="container section">
        <div className="section-head">
          <div>
            <h2>Kupujte po kategorijama</h2>
            <p>Sve što vašem domu treba, na jednom mestu.</p>
          </div>
        </div>
        <div className="category-grid">
          {categories.map((c) => {
            const count = products.filter((p) => p.category === c.id).length;
            return (
              <Link key={c.id} to={`/kategorija/${c.id}`} className="category-card" style={{ '--tint': c.tint }}>
                <ProductImage visual={c.visual} finish="white" tint={c.tint} label={c.name} className="category-img" />
                <span className="category-name">{c.name}</span>
                <span className="category-count">{count} proizvoda</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* AKCIJE */}
      <section className="container section">
        <div className="section-head">
          <div>
            <h2>🔥 Aktuelne akcije</h2>
            <p>Najveći popusti ove nedelje – dok traju zalihe.</p>
          </div>
          <Link to="/proizvodi?akcija=1" className="link-more">Sve akcije <ArrowRight size={16} /></Link>
        </div>
        <div className="product-grid">
          {deals.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* PROMO BANERI */}
      <section className="container promo-grid">
        <Link to="/kategorija/klime" className="promo promo-blue">
          <div>
            <span className="eyebrow eyebrow-light">Spremni za zimu</span>
            <h3>Inverter klime za grejanje do -15°C</h3>
            <span className="promo-link">Pogledaj ponudu <ArrowRight size={16} /></span>
          </div>
          <ProductImage visual="ac" finish="white" className="promo-img" label="Klima uređaj" />
        </Link>
        <Link to="/kategorija/ves-masine" className="promo promo-violet">
          <div>
            <span className="eyebrow eyebrow-light">Pranje bez brige</span>
            <h3>Veš mašine sa inverter motorom već od 34.999 RSD</h3>
            <span className="promo-link">Pogledaj ponudu <ArrowRight size={16} /></span>
          </div>
          <ProductImage visual="washer" finish="white" className="promo-img" label="Veš mašina" />
        </Link>
      </section>

      {/* IZDVOJENO */}
      <section className="container section">
        <div className="section-head">
          <div>
            <h2>Izdvojeno za vas</h2>
            <p>Najbolje ocenjeni modeli po izboru naših savetnika.</p>
          </div>
          <Link to="/proizvodi" className="link-more">Svi proizvodi <ArrowRight size={16} /></Link>
        </div>
        <div className="product-grid">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* BRENDOVI */}
      <section className="container section brands-section">
        <h2>Brendovi u ponudi</h2>
        <div className="brands">
          {brands.map((b) => (
            <Link key={b} to={`/pretraga?q=${encodeURIComponent(b)}`} className="brand-pill">{b}</Link>
          ))}
        </div>
      </section>
    </>
  );
}
