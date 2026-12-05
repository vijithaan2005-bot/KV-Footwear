import { motion } from 'framer-motion';
import { FiAlertTriangle, FiCheckCircle, FiXCircle } from 'react-icons/fi';

const STYLES = {
  in_stock: { cls: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30', Icon: FiCheckCircle },
  low_stock: { cls: 'text-amber-300 bg-amber-400/10 border-amber-400/40', Icon: FiAlertTriangle },
  out_of_stock: { cls: 'text-red-300 bg-red-400/10 border-red-400/40', Icon: FiXCircle },
};

export default function StockBadge({ product, compact = false, short = false }) {
  const { cls, Icon } = STYLES[product.stockStatus] || STYLES.in_stock;
  const text = !short ? product.stockMessage : product.stockStatus === 'out_of_stock' ? 'Out of stock' : product.stockStatus === 'low_stock' ? `Only ${product.availableQty} left` : 'In stock';
  return (
    <motion.span
      key={product.stockStatus}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${cls} ${compact ? 'text-[11px]' : 'text-sm'}`}
    >
      <Icon className={product.stockStatus === 'low_stock' ? 'animate-pulse' : ''} />
      {text}
    </motion.span>
  );
}
