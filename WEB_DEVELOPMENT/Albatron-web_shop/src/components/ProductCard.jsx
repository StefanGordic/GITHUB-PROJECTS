import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import ProductImage from './ProductImage';
import Rating from './Rating';
import { getCategory } from '../data/products';
import { discountPercent, formatPrice } from '../utils/format';
import { useAddToCart } from '../hooks/useAddToCart';

export default function ProductCard({ product }) {
  const addToCart = useAddToCart();
  const discount = discountPercent(product);
  const category = getCategory(product.category);
  const url = `/proizvod/${product.slug}`;
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <Link to={url} className="pc-media" tabIndex={-1} aria-hidden="true">
        <ProductImage product={product} tint={category?.tint} />
        <div className="pc-tags">
          {discount > 0 && <span className="tag tag-sale">-{discount}%</span>}
          {product.badge && <span className="tag tag-badge">{product.badge}</span>}
        </div>
        {product.energyClass && (
          <span className={`energy energy-${product.energyClass.charAt(0)}`}>{product.energyClass}</span>
        )}
      </Link>

      <div className="pc-body">
        <span className="pc-brand">{product.brand}</span>
        <Link to={url} className="pc-title">
          {product.name}
        </Link>
        <Rating value={product.rating} count={product.reviews} />

        <div className="pc-bottom">
          <div className="price-block">
            {product.oldPrice && <s className="price-old">{formatPrice(product.oldPrice)}</s>}
            <strong className={`price ${discount ? 'price-sale' : ''}`}>{formatPrice(product.price)}</strong>
          </div>
          <button
            className="btn btn-primary btn-icon-only-sm"
            onClick={() => addToCart(product)}
            disabled={outOfStock}
            aria-label={`Kupi ${product.name}`}
          >
            <ShoppingCart size={18} />
            <span>{outOfStock ? 'Rasprodato' : 'Kupi'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
