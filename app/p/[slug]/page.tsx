import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { MessageCircle, Sparkles, CheckCircle, ShieldCheck, Store, Timer, Navigation } from "lucide-react";
import BuyButton from "./BuyButton";
import FlashSaleCountdown from "./FlashSaleCountdown";

// Server-side admin client to bypass RLS for public storefront views
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export default async function ProductLandingPage({ params }: { params: { slug: string } }) {

    // Wait for params in NextJS 15+ 
    // params might be a promise depending on nextjs version, let's await it to be safe.
    const resolvedParams = await Promise.resolve(params);
    const slug = resolvedParams.slug;

    const { data: product, error } = await supabaseAdmin
        .from("inventario_ia")
        .select(`
      *,
      perfiles_negocio (
        nombre_negocio,
        whatsapp_contacto,
        ubicacion,
        latitude,
        longitude
      )
    `)
        .eq("landing_page_slug", slug)
        .single();

    if (error || !product) return notFound();

    const businessInfo = product.perfiles_negocio;

    // Check Flash Sale Expiration
    let isFlashSaleActive = product.metadata_ia?.flash_sale_active;
    if (isFlashSaleActive && product.metadata_ia?.flash_sale_expires_at) {
        if (new Date(product.metadata_ia.flash_sale_expires_at) <= new Date()) {
            isFlashSaleActive = false;
        }
    }

    const currentPrice = isFlashSaleActive ? product.metadata_ia.flash_sale_price : product.precio_original;

    // Build WhatsApp pre-filled message
    const urlBase = process.env.NEXT_PUBLIC_SITE_URL || 'https://tu-sitio.com';
    const message = `Hola de ${businessInfo.nombre_negocio}, estoy interesado en este producto que vi en su catálogo O2O.%0A%0A*Ref:* ${slug.toUpperCase()}%0A*Precio:* $${currentPrice}`;
    const whatsappUrl = `https://wa.me/${businessInfo.whatsapp_contacto}?text=${message}`;

    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col items-center py-0 md:py-12">
            {/* Dynamic Cover / Cloudinary Render */}
            <div className={`w-full max-w-md bg-white/[0.02] border-x md:border md:rounded-3xl overflow-hidden shadow-2xl relative ${isFlashSaleActive ? 'border-red-500 shadow-red-500/10' : 'border-white/10'}`}>
                <div className={`w-full aspect-[4/5] relative bg-black ${isFlashSaleActive ? 'border-b-4 border-red-500' : 'border-b border-white/10'}`}>
                    {isFlashSaleActive && (
                        <div className="absolute top-4 left-4 z-10 bg-red-600 text-white font-black text-3xl px-4 py-2 rounded-xl shadow-2xl transform -rotate-2">
                            HOY -{product.metadata_ia.flash_sale_discount}%
                        </div>
                    )}
                    <img
                        src={product.asset_renderizado_url}
                        alt="Product Render"
                        className="w-full h-full object-cover"
                    />
                </div>

                {/* AI Persuasion Box */}
                <div className="px-6 py-8 relative">

                    <div className="absolute -top-10 right-6 bg-black/80 backdrop-blur-xl p-4 rounded-3xl shadow-2xl flex flex-col items-center justify-center border border-white/20">
                        {isFlashSaleActive && (
                            <span className="text-sm font-bold text-red-400 line-through mb-1">
                                ${product.precio_original}
                            </span>
                        )}
                        <span className="text-3xl font-extrabold tracking-tighter text-white">
                            ${currentPrice}
                        </span>
                    </div>

                    <div className="flex flex-col gap-3 mb-6">
                        <div className="flex items-center gap-2 text-purple-400 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-full w-fit">
                            <Sparkles className="w-4 h-4" />
                            <span className="text-xs font-bold tracking-widest uppercase">Escáner de IA AI-Link</span>
                        </div>
                        {isFlashSaleActive && (
                            <FlashSaleCountdown
                                expiresAt={product.metadata_ia.flash_sale_expires_at}
                                discountPercent={product.metadata_ia.flash_sale_discount}
                            />
                        )}
                    </div>

                    {product.metadata_ia?.nombre_producto && (
                        <h2 className="text-xl font-bold text-white mb-2">{product.metadata_ia.nombre_producto}</h2>
                    )}

                    <h1 className="text-xl font-medium italic tracking-tight mb-8 leading-relaxed font-serif text-white/70">
                        "{product.copy_generado}"
                    </h1>

                    <div className="space-y-4 mb-8 text-sm text-white/50 bg-black/40 p-5 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-3">
                            <CheckCircle className="w-5 h-5 text-green-400" />
                            <span>Producto oficial de <strong className="text-white">{businessInfo.nombre_negocio}</strong></span>
                        </div>
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="w-5 h-5 text-blue-400" />
                            <span>Compra segura y directa al vendedor</span>
                        </div>
                    </div>

                    {/* Call To Action with Tracking Tracker */}
                    <div className="flex flex-col gap-3">
                        <BuyButton
                            inventarioId={product.id}
                            whatsappUrl={whatsappUrl}
                        />

                        <a
                            href={`/store/${product.negocio_id}`}
                            className="w-full bg-white/5 text-white/70 border border-white/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10 hover:text-white transition-colors"
                        >
                            <Store className="w-4 h-4" />
                            Ver catálogo de {businessInfo.nombre_negocio}
                        </a>

                        {businessInfo.latitude && businessInfo.longitude && (
                            <a
                                href={`https://www.google.com/maps/search/?api=1&query=${businessInfo.latitude},${businessInfo.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-purple-500/20 transition-colors"
                            >
                                <Navigation className="w-4 h-4" />
                                ¿Cómo llegar? Ubicación
                            </a>
                        )}
                    </div>
                </div>

                {/* Footer Brand */}
                <div className="bg-black/50 text-center py-6 text-xs text-white/30 font-medium border-t border-white/5">
                    Generado automáticamente por AI-Link Marketing Suite
                </div>
            </div>
        </div>
    );
}
