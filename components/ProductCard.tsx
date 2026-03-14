import Link from "next/link";
import { MousePointerClick, ExternalLink } from "lucide-react";
import { Product } from "@/lib/services/inventory";

interface ProductCardProps {
  product: Product;
}

import { motion } from "framer-motion";

export function ProductCard({ product }: ProductCardProps) {
  const clicksCount = (product as any).metricas_clicks?.length || 0;
  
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
        className="group flex flex-col items-start space-y-4 cursor-pointer"
      >
        <div className="relative w-full aspect-square rounded-[2rem] overflow-hidden border border-white/5 group-hover:border-brand/40 transition-all duration-500 shadow-xl group-hover:shadow-brand/20">
          <img 
            src={product.asset_renderizado_url} 
            alt={product.metadata_ia?.nombre_producto || "Producto"} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
          />

          {/* Metrics Badge */}
          <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2 shadow-2xl">
            <MousePointerClick className="w-3.5 h-3.5 text-brand" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{clicksCount} clicks</span>
          </div>

          <div className="absolute inset-0 bg-brand/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
            <div className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center">
              <ExternalLink className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="w-full px-1">
          <h4 className="text-white text-sm truncate w-full mb-1">
            {product.metadata_ia?.nombre_producto || `P-${product.landing_page_slug.toUpperCase()}`}
          </h4>
          <p className="font-black text-brand text-lg italic tracking-tighter">${product.precio_original}</p>
        </div>
      </Link>
    </motion.div>
  );
}
