import { Star } from 'lucide-react';

export default function Rating({ value, count, size = 14 }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <div className="rating" aria-label={`Ocena ${value} od 5`}>
      <span className="rating-stars" style={{ '--size': `${size}px` }}>
        <span className="rating-base">
          {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} />)}
        </span>
        <span className="rating-fill" style={{ width: `${pct}%` }}>
          {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} fill="currentColor" />)}
        </span>
      </span>
      <span className="rating-value">{value.toFixed(1)}</span>
      {count != null && <span className="rating-count">({count})</span>}
    </div>
  );
}
