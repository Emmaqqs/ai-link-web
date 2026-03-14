import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { Sparkles, ArrowLeft, PackageSearch, Navigation } from "lucide-react";
import Link from "next/link";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export default async function StorePage({ params }: { params: { id: string } }) {
    const resolvedParams = await Promise.resolve(params);
    const negocioId = resolvedParams.id;

    // Fetch Business Info
    const { data: business, error: businessError } = await supabaseAdmin
        .from("perfiles_negocio")
        .select("*")
        .eq("id", negocioId)
        .single();

    if (businessError || !business) return notFound();

    // Fetch all completed products for this business
    const { data: products } = await supabaseAdmin
        .from("inventario_ia")
        .select("*")
        .eq("negocio_id", negocioId)
        .eq("estado", "completado")
        .order("created_at", { ascending: false });

    return (
        <div className="min-h-screen bg-black text-white font-sans pb-12">
            {/* Header */}
            <div className="bg-black/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-brand flex items-center justify-center text-white font-bold text-2xl shadow-xl border-4 border-white shadow-brand/20 overflow-hidden relative z-10">
                            {business.logo_url ? <img src={business.logo_url} className="w-full h-full object-cover" /> : business.nombre_negocio.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h1 className="font-bold text-xl leading-tight">{business.nombre_negocio}</h1>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-xs text-brand flex items-center gap-1 font-black uppercase tracking-widest italic">
                                    <Sparkles className="w-3 h-3" />
                                    Catálogo Digital
                                </p>
                                {business.ubicacion && (
                                    <p className="text-[10px] text-white/30 font-medium">
                                        📍 {business.ubicacion}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {business.latitude && business.longitude && (
                        <a
                            href={`https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-3 bg-brand/10 hover:bg-brand/20 border border-brand/20 rounded-2xl transition-all group flex items-center gap-2 shadow-lg shadow-brand/10"
                            title="Ver ubicación en Google Maps"
                        >
                            <Navigation className="w-4 h-4 text-brand group-hover:scale-110 transition-transform" />
                            <span className="text-xs font-black uppercase tracking-widest text-brand hidden sm:inline">¿Cómo llegar?</span>
                        </a>
                    )}
                </div>
            </div>

            {/* Grid of Products */}
            <div className="max-w-4xl mx-auto px-6 mt-8">
                {products && products.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                        {products.map(product => {
                            let isFlashSaleActive = product.metadata_ia?.flash_sale_active;
                            if (isFlashSaleActive && product.metadata_ia?.flash_sale_expires_at) {
                                if (new Date(product.metadata_ia.flash_sale_expires_at) <= new Date()) {
                                    isFlashSaleActive = false;
                                }
                            }
                            const currentPrice = isFlashSaleActive ? product.metadata_ia.flash_sale_price : product.precio_original;

                            return (
                                <Link href={`/p/${product.landing_page_slug}`} key={product.id} className={`group bg-white/5 rounded-2xl overflow-hidden shadow-lg border hover:-translate-y-2 transition-all duration-300 flex flex-col ${isFlashSaleActive ? 'border-red-500/50 hover:shadow-red-500/30' : 'border-white/10 hover:border-brand/50 hover:shadow-brand/20'}`}>
                                    <div className={`relative w-full aspect-[4/5] bg-black ${isFlashSaleActive ? 'border-b-2 border-red-500' : ''}`}>
                                        {isFlashSaleActive && (
                                            <div className="absolute top-2 left-2 z-10 bg-red-600/90 backdrop-blur-sm text-white font-black text-xs md:text-sm px-2 py-1 rounded-md shadow-lg transform -rotate-2 border border-red-400">
                                                -{product.metadata_ia.flash_sale_discount}% HOY
                                            </div>
                                        )}
                                        <img src={product.asset_renderizado_url} alt="Product" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-4">
                                            <div className="flex flex-col">
                                                {isFlashSaleActive && (
                                                    <span className="text-xs text-red-400 font-bold line-through mb-0.5">${product.precio_original}</span>
                                                )}
                                                <p className="font-bold text-lg text-white">${currentPrice}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4 flex flex-col flex-1 bg-black/40">
                                        {product.metadata_ia?.nombre_producto ? (
                                            <h2 className="font-bold text-white text-base mb-1 truncate">{product.metadata_ia.nombre_producto}</h2>
                                        ) : null}
                                        <p className="text-white/60 text-xs italic line-clamp-2 leading-relaxed mt-auto">"{product.copy_generado}"</p>
                                    </div>
                                </Link>
                            )
                        })}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/10 shadow-lg mt-12 backdrop-blur-md">
                        <PackageSearch className="w-16 h-16 text-white/20 mx-auto mb-4" />
                        <p className="text-white/60 font-medium">Esta tienda aún no tiene productos públicos.</p>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="max-w-4xl mx-auto text-center mt-16 text-sm text-white/30 font-medium">
                Experiencia patrocinada por AI-Link Marketing Suite
            </div>
        </div>
    );
}
