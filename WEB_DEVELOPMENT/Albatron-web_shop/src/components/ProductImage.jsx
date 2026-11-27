import { useId } from 'react';

const FINISHES = {
  white: { c1: '#ffffff', c2: '#e2e8f0', edge: '#cbd5e1', detail: '#94a3b8' },
  inox: { c1: '#f8fafc', c2: '#b8c2cf', edge: '#94a3b8', detail: '#64748b' },
  black: { c1: '#475569', c2: '#1e293b', edge: '#0f172a', detail: '#94a3b8' },
};

const shapes = {
  fridge: ({ body, glass, edge, detail }) => (
    <>
      <rect x="58" y="14" width="84" height="172" rx="10" fill={body} stroke={edge} strokeWidth="1.5" />
      <line x1="58" y1="74" x2="142" y2="74" stroke={edge} strokeWidth="2" />
      <rect x="128" y="32" width="5" height="30" rx="2.5" fill={detail} />
      <rect x="128" y="86" width="5" height="46" rx="2.5" fill={detail} />
      <rect x="68" y="88" width="30" height="12" rx="3" fill={glass} />
      <circle cx="74" cy="94" r="1.8" fill="#38bdf8" />
      <rect x="61" y="18" width="8" height="164" rx="4" fill="#fff" opacity=".28" />
    </>
  ),
  'fridge-sbs': ({ body, glass, edge, detail }) => (
    <>
      <rect x="36" y="16" width="128" height="170" rx="10" fill={body} stroke={edge} strokeWidth="1.5" />
      <line x1="100" y1="16" x2="100" y2="186" stroke={edge} strokeWidth="2" />
      <rect x="90" y="50" width="5" height="64" rx="2.5" fill={detail} />
      <rect x="105" y="50" width="5" height="64" rx="2.5" fill={detail} />
      <rect x="54" y="40" width="26" height="34" rx="4" fill={glass} />
      <rect x="58" y="46" width="18" height="4" rx="2" fill="#38bdf8" opacity=".7" />
      <rect x="58" y="54" width="12" height="3" rx="1.5" fill="#fff" opacity=".4" />
      <rect x="39" y="20" width="8" height="162" rx="4" fill="#fff" opacity=".25" />
    </>
  ),
  washer: ({ body, glass, edge, detail, c1, c2, dryer }) => (
    <>
      <rect x="42" y="30" width="116" height="152" rx="12" fill={body} stroke={edge} strokeWidth="1.5" />
      <line x1="42" y1="62" x2="158" y2="62" stroke={edge} strokeWidth="1.5" />
      <rect x="52" y="40" width="28" height="12" rx="3" fill={detail} opacity=".45" />
      <rect x="88" y="41" width="30" height="10" rx="3" fill={glass} />
      <rect x="92" y="44" width="12" height="4" rx="2" fill="#38bdf8" opacity=".8" />
      <circle cx="140" cy="46" r="8" fill={c2} stroke={detail} strokeWidth="2" />
      <circle cx="100" cy="121" r="41" fill={c1} stroke={edge} strokeWidth="3" />
      <circle cx="100" cy="121" r="32" fill={dryer ? '#cbd5e1' : glass} />
      {dryer ? (
        <>
          <circle cx="100" cy="121" r="22" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3 5" />
          <circle cx="100" cy="121" r="8" fill="#e2e8f0" />
        </>
      ) : (
        <path d="M84 150 Q100 140 116 150 L116 152 Q100 160 84 152 Z" fill="#60a5fa" opacity=".5" />
      )}
      <path d="M78 108 a26 26 0 0 1 22 -15" stroke="#fff" strokeOpacity=".45" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  dishwasher: ({ body, glass, edge, detail }) => (
    <>
      <rect x="46" y="24" width="108" height="160" rx="10" fill={body} stroke={edge} strokeWidth="1.5" />
      <path d="M46 34 a10 10 0 0 1 10 -10 h88 a10 10 0 0 1 10 10 v14 h-108 z" fill={glass} />
      <circle cx="60" cy="36" r="3" fill="#22d3ee" />
      <rect x="80" y="32" width="40" height="8" rx="2" fill="#0ea5e9" opacity=".65" />
      <circle cx="136" cy="36" r="4" fill="#334155" stroke="#64748b" />
      <rect x="70" y="58" width="60" height="6" rx="3" fill={detail} />
      <rect x="56" y="74" width="88" height="100" rx="6" fill="none" stroke={edge} strokeOpacity=".7" />
      <rect x="49" y="50" width="6" height="130" rx="3" fill="#fff" opacity=".22" />
    </>
  ),
  oven: ({ body, glass, edge, detail, c2 }) => (
    <>
      <rect x="44" y="22" width="112" height="162" rx="8" fill={body} stroke={edge} strokeWidth="1.5" />
      <path d="M44 30 a8 8 0 0 1 8 -8 h96 a8 8 0 0 1 8 8 v4 h-112 z" fill="#1f2937" />
      <rect x="44" y="36" width="112" height="24" fill={c2} opacity=".8" />
      {[60, 76, 124, 140].map((x) => (
        <circle key={x} cx={x} cy="48" r="5" fill={detail} stroke="#fff" strokeOpacity=".4" />
      ))}
      <rect x="88" y="42" width="24" height="12" rx="2" fill={glass} />
      <rect x="92" y="46" width="10" height="4" rx="2" fill="#f97316" />
      <rect x="58" y="68" width="84" height="6" rx="3" fill={detail} />
      <rect x="56" y="82" width="88" height="68" rx="8" fill={glass} />
      <rect x="64" y="90" width="72" height="6" rx="3" fill="#fff" opacity=".12" />
      <rect x="70" y="128" width="60" height="4" rx="2" fill="#f97316" opacity=".45" />
      <rect x="56" y="158" width="88" height="18" rx="4" fill="none" stroke={edge} />
    </>
  ),
  ac: ({ body, glass, edge, detail }) => (
    <>
      <rect x="18" y="58" width="164" height="60" rx="16" fill={body} stroke={edge} strokeWidth="1.5" />
      <rect x="30" y="102" width="140" height="7" rx="3.5" fill={detail} opacity=".55" />
      <circle cx="160" cy="76" r="3" fill="#22c55e" />
      <rect x="86" y="72" width="28" height="11" rx="3" fill={glass} opacity=".85" />
      <rect x="90" y="75" width="12" height="5" rx="2" fill="#38bdf8" />
      <rect x="22" y="62" width="156" height="8" rx="4" fill="#fff" opacity=".35" />
      {[60, 100, 140].map((x) => (
        <path key={x} d={`M${x} 128 q8 10 0 20 t0 20`} stroke="#60a5fa" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".55" />
      ))}
    </>
  ),
  microwave: ({ body, glass, edge, detail }) => (
    <>
      <rect x="22" y="52" width="156" height="100" rx="10" fill={body} stroke={edge} strokeWidth="1.5" />
      <rect x="32" y="62" width="104" height="80" rx="6" fill={glass} />
      <rect x="38" y="68" width="44" height="6" rx="3" fill="#fff" opacity=".12" />
      <ellipse cx="84" cy="128" rx="30" ry="5" fill="#fbbf24" opacity=".35" />
      <rect x="144" y="64" width="26" height="12" rx="2" fill={glass} />
      <rect x="148" y="68" width="12" height="4" rx="2" fill="#22d3ee" />
      {[90, 104, 118].map((y) => (
        <g key={y}>
          <circle cx="151" cy={y} r="4" fill={detail} />
          <circle cx="163" cy={y} r="4" fill={detail} />
        </g>
      ))}
      <rect x="146" y="128" width="22" height="10" rx="5" fill={detail} />
    </>
  ),
  vacuum: ({ body, glass, edge, detail }) => (
    <>
      <rect x="96" y="20" width="8" height="112" rx="4" fill={detail} />
      <rect x="82" y="12" width="36" height="16" rx="8" fill={glass} />
      <rect x="78" y="56" width="44" height="64" rx="16" fill={body} stroke={edge} strokeWidth="1.5" />
      <rect x="86" y="66" width="28" height="38" rx="11" fill="#a78bfa" opacity=".55" />
      <circle cx="100" cy="112" r="4" fill="#ef4444" />
      <rect x="97" y="126" width="6" height="42" fill={detail} />
      <rect x="54" y="164" width="92" height="20" rx="10" fill={glass} />
      <rect x="60" y="178" width="80" height="3" rx="1.5" fill="#22c55e" opacity=".8" />
    </>
  ),
  boiler: ({ body, edge, detail, c2, dark }) => (
    <>
      <rect x="60" y="16" width="80" height="160" rx="36" fill={body} stroke={edge} strokeWidth="1.5" />
      <circle cx="100" cy="70" r="16" fill={c2} stroke={detail} strokeWidth="3" />
      <path d="M100 58 v12 l7 6" stroke={dark ? '#e2e8f0' : '#334155'} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="138" r="3.5" fill="#ef4444" />
      <circle cx="112" cy="138" r="3.5" fill="#22c55e" />
      <rect x="64" y="40" width="8" height="110" rx="4" fill="#fff" opacity=".3" />
      <rect x="82" y="176" width="7" height="12" fill={detail} />
      <rect x="111" y="176" width="7" height="12" fill={detail} />
    </>
  ),
};

export default function ProductImage({ product, visual, finish, tint, label, className = '', zoom = false }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  if (product?.image) {
    return (
      <div className={`pimg ${className}`}>
        <img src={product.image} alt={product.name} loading="lazy" />
      </div>
    );
  }

  const type = visual || product?.visual || 'fridge';
  const colors = FINISHES[finish || product?.finish] || FINISHES.white;
  const draw = type === 'dryer' ? shapes.washer : shapes[type] || shapes.fridge;
  const props = {
    ...colors,
    body: `url(#b${uid})`,
    glass: `url(#g${uid})`,
    dryer: type === 'dryer',
    dark: (finish || product?.finish) === 'black',
  };

  return (
    <div className={`pimg ${className}`} style={tint ? { '--tint': tint } : undefined}>
      <svg viewBox="0 0 200 200" role="img" aria-label={label || product?.name} className={zoom ? 'pimg-zoom' : ''}>
        <defs>
          <linearGradient id={`b${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={colors.c1} />
            <stop offset="1" stopColor={colors.c2} />
          </linearGradient>
          <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3b4a63" />
            <stop offset="1" stopColor="#0b1220" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="190" rx="64" ry="6" fill="rgba(15,23,42,.16)" />
        {draw(props)}
      </svg>
    </div>
  );
}
