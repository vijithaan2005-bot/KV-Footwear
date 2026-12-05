import { FaStar, FaRegStar, FaStarHalfAlt } from 'react-icons/fa';

export default function StarRating({ value = 0, count, size = 14 }) {
  const stars = [1, 2, 3, 4, 5].map((n) => {
    if (value >= n) return <FaStar key={n} size={size} />;
    if (value >= n - 0.5) return <FaStarHalfAlt key={n} size={size} />;
    return <FaRegStar key={n} size={size} />;
  });
  return (
    <span className="inline-flex items-center gap-1.5 text-gold" aria-label={`Rated ${value} out of 5`}>
      <span className="flex gap-0.5">{stars}</span>
      <span className="text-xs text-beige/70">{value ? value.toFixed(1) : 'New'}{count ? ` (${count})` : ''}</span>
    </span>
  );
}
