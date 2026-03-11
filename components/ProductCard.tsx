import Link from "next/link";
import { MousePointerClick, ExternalLink } from "lucide-react";
import { Product } from "@/lib/services/inventory";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const clicksCount = (product as any).metricas_clicks?.length || 0;
  
  return (
    <Link 
      href={`/p/${product.landing_page_slug}`} 
      target="_blank" 
      className="group flex flex-col items-start space-y-3 cursor-pointer"
    >
      <div className="relative w-full aspect-square rounded-2xl overflow-hidden border border-white/10 group-hover:border-purple-500/50 transition-colors">
        <img 
          src={product.asset_renderizado_url} 
          alt={product.metadata_ia?.nombre_producto || "Producto"} 
          className="w-full h-full object-cover" 
        />

        {/* Metrics Badge */}
        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5 shadow-lg">
          <MousePointerClick className="w-3 h-3 text-green-400" />
          <span className="text-xs font-bold text-white">{clicksCount}</span>
        </div>

        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
          <ExternalLink className="w-8 h-8 text-white" />
        </div>
      </div>
      <div className="w-full">
        <p className="text-xs font-medium text-white/60 truncate w-full">
          {product.metadata_ia?.nombre_producto || `ID P-${product.landing_page_slug.toUpperCase()}`}
        </p>
        <p className="font-bold text-white text-sm">${product.precio_original}</p>
      </div>
    </Link>
  );
}
