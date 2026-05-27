import Link from "next/link";
import { MousePointerClick, ExternalLink } from "lucide-react";
import { Product } from "@/lib/services/inventory";

interface ProductCardProps {
  product: Product;
}

import { motion } from "framer-motion";

export function ProductCard({ product }: ProductCardProps) {
  const clicksCount = (product as any).metricas_clicks?.length || 0;
  const productName = product.metadata_ia?.nombre_producto || `P-${product.landing_page_slug.toUpperCase()}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3 }}
    >
      <Link
        href={`/p/${product.landing_page_slug}`}
        target="_blank"
        aria-label={`Ver página de ${productName}`}
        className="group flex flex-col items-start space-y-3 cursor-pointer"
      >
        <div className="relative w-full aspect-square rounded-[2rem] overflow-hidden border border-gray-100 dark:border-white/5 group-hover:border-brand/40 transition-all duration-500 shadow-xl group-hover:shadow-brand/20">
          <img
            src={product.asset_renderizado_url}
            alt={productName}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />

          {/* Metrics Badge */}
          <div className={`absolute top-3 right-3 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 shadow-2xl transition-all ${clicksCount > 0
              ? "bg-success/20 border border-success/30"
              : "bg-black/40 border border-white/10"
            }`}>
            <MousePointerClick className={`w-3.5 h-3.5 ${clicksCount > 0 ? "text-success" : "text-white/40"}`} />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${clicksCount > 0 ? "text-success" : "text-white/40"}`}>
              {clicksCount > 0 ? `${clicksCount} clicks` : "Sin visitas"}
            </span>
          </div>

          <div className="absolute inset-0 bg-brand/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
            <div className="w-12 h-12 bg-brand text-white rounded-full flex items-center justify-center shadow-xl">
              <ExternalLink className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="w-full px-1">
          <h4 className="text-foreground text-sm font-semibold truncate w-full mb-0.5">
            {productName}
          </h4>
          <p className="font-bold text-brand text-lg tracking-tight">${product.precio_original}</p>
        </div>
      </Link>
    </motion.div>
  );
}
