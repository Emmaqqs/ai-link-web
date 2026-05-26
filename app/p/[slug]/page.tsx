import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { MessageCircle, Sparkles, CheckCircle, ShieldCheck, Store, Timer, Navigation } from "lucide-react";
import Image from "next/image";
import BuyButton from "./BuyButton";
import FlashSaleCountdown from "./FlashSaleCountdown";
import SocialProof from "./SocialProof";
import AIChatbot from "./AIChatbot";
import ProductOpinions from "./ProductOpinions";

// Server-side admin client to bypass RLS for public storefront views
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

async function getProduct(slug: string) {
    const { data: product } = await supabaseAdmin
        .from("inventario_ia")
        .select(`
          *,
          perfiles_negocio (
            nombre_negocio,
            whatsapp_contacto,
            ubicacion,
            latitude,
                        longitude,
                        store_username,
                        horarios_atencion
          )
        `)
        .eq("landing_page_slug", slug)
        .single();
    return product;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
    const resolvedParams = await Promise.resolve(params);
    const product = await getProduct(resolvedParams.slug);

    if (!product) return { title: "Producto No Encontrado" };

    const name = product.metadata_ia?.nombre_producto || "Producto Nuevo";
    const price = product.precio_original;
    const business = product.perfiles_negocio?.nombre_negocio || "AI-Link";

    return {
        title: `${name} | ${business}`,
        description: product.copy_generado || `Mira este producto increíble en ${business}.`,
        openGraph: {
            title: `${name} - $${price}`,
            description: product.copy_generado,
            images: [product.asset_renderizado_url],
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title: name,
            description: product.copy_generado,
            images: [product.asset_renderizado_url],
        }
    };
}

export default async function ProductLandingPage({ params }: { params: { slug: string } }) {

    const resolvedParams = await Promise.resolve(params);
    const slug = resolvedParams.slug;
    const product = await getProduct(slug);

    if (!product) return notFound();

    const businessInfo = product.perfiles_negocio;

    // Check Flash Sale Expiration
    let isFlashSaleActive = product.metadata_ia?.flash_sale_active;
    if (isFlashSaleActive && product.metadata_ia?.flash_sale_expires_at) {
        if (new Date(product.metadata_ia.flash_sale_expires_at) <= new Date()) {
            isFlashSaleActive = false;
        }
    }

    const currentPrice = isFlashSaleActive ? product.metadata_ia.flash_sale_price : product.precio_original;
    const brandColor = product.metadata_ia?.brand_color || '#A855F7'; // Base color
    const isBusinessOpen = calculateOpenStatus(businessInfo.horarios_atencion);
    const storePath = `/store/${businessInfo.store_username || product.negocio_id}`;

    // Build WhatsApp pre-filled message
    const message = `Hola, vi un producto en la página de ${businessInfo.nombre_negocio} y me interesa.%0A%0A*Producto:* ${slug.toUpperCase()}%0A*Precio:* $${currentPrice}`;
    const whatsappUrl = `https://wa.me/${businessInfo.whatsapp_contacto}?text=${message}`;

    return (
        <div
            className="min-h-screen bg-background text-foreground font-sans flex flex-col items-center py-0 md:py-12 selection:bg-brand/30"
            style={{
                '--brand-color': brandColor,
                '--brand-bg': `${brandColor}10`, // 10% opacity
                '--brand-border': `${brandColor}30`, // 20% opacity
            } as any}
        >
            {/* Background Decor */}
            <div className="fixed inset-0 pointer-events-none opacity-30">
                <div
                    className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px]"
                    style={{ backgroundColor: brandColor }}
                />
            </div>

            {/* Dynamic Cover / Cloudinary Render */}
            <div className={`w-full max-w-md bg-foreground/[0.02] backdrop-blur-3xl border-x md:border md:rounded-3xl overflow-hidden shadow-2xl relative ${isFlashSaleActive ? 'border-red-500 shadow-red-500/10' : 'border-foreground/10'}`}>
                <div className={`w-full aspect-[4/5] relative bg-background ${isFlashSaleActive ? 'border-b-4 border-red-500' : 'border-b border-foreground/10'}`}>
                    {isFlashSaleActive && (
                        <div className="absolute top-4 left-4 z-10 bg-red-600 text-white font-black text-3xl px-4 py-2 rounded-xl shadow-2xl transform -rotate-2">
                            HOY -{product.metadata_ia.flash_sale_discount}%
                        </div>
                    )}
                    <Image
                        src={product.asset_renderizado_url}
                        alt="Product Render"
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 448px"
                        priority
                    />
                </div>

                {/* AI Persuasion Box */}
                <div className="px-6 py-8 relative">

                    <div className="absolute -top-10 right-6 bg-background/90 backdrop-blur-xl p-4 rounded-3xl shadow-2xl flex flex-col items-center justify-center border border-foreground/20">
                        {isFlashSaleActive && (
                            <span className="text-sm font-bold text-red-400 line-through mb-1">
                                ${product.precio_original}
                            </span>
                        )}
                        <span className="text-3xl font-extrabold tracking-tighter text-foreground" style={{ borderBottom: `2px solid ${brandColor}` }}>
                            ${currentPrice}
                        </span>
                    </div>

                    <div className="flex flex-col gap-3 mb-6">
                        <div
                            className="flex items-center gap-2 px-3 py-1.5 rounded-full w-fit border"
                            style={{
                                backgroundColor: 'var(--brand-bg)',
                                borderColor: 'var(--brand-border)',
                                color: brandColor
                            }}
                        >
                            <Sparkles className="w-4 h-4" />
                            <span className="text-xs font-bold tracking-widest uppercase">Verificado con IA</span>
                        </div>
                        {isFlashSaleActive && (
                            <FlashSaleCountdown
                                expiresAt={product.metadata_ia.flash_sale_expires_at}
                                discountPercent={product.metadata_ia.flash_sale_discount}
                            />
                        )}
                    </div>

                    {product.metadata_ia?.nombre_producto && (
                        <h2 className="text-xl font-bold text-foreground mb-2">{product.metadata_ia.nombre_producto}</h2>
                    )}

                    <h1 className="text-xl font-medium italic tracking-tight mb-8 leading-relaxed font-serif text-foreground/70">
                        "{product.copy_generado}"
                    </h1>

                    <SocialProof />

                    <div className="space-y-4 my-8 text-sm text-foreground/60 bg-foreground/5 backdrop-blur-md p-5 rounded-2xl border border-foreground/5">
                        <div className="flex items-center gap-3">
                            <CheckCircle className="w-5 h-5" style={{ color: brandColor }} />
                            <span>Producto oficial de <strong className="text-foreground">{businessInfo.nombre_negocio}</strong></span>
                        </div>
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="w-5 h-5 text-marketing" />
                            <span>Compra segura y directa al vendedor</span>
                        </div>
                        {!isBusinessOpen && (
                            <div className="flex items-center gap-3 text-red-300">
                                <Timer className="w-5 h-5" />
                                <span>Tienda cerrada ahora. Intenta en un día hábil o deja mensaje.</span>
                            </div>
                        )}
                    </div>

                    {/* Call To Action with Tracking Tracker */}
                    <div className="flex flex-col gap-3">
                        <BuyButton
                            inventarioId={product.id}
                            whatsappUrl={whatsappUrl}
                            disabled={!isBusinessOpen}
                            disabledMessage="La tienda no está disponible ahora. Intenta en día hábil de la tienda."
                        />

                        {!isBusinessOpen && (
                            <a
                                href={`${storePath}/contact`}
                                className="w-full bg-foreground/5 text-foreground/80 border border-foreground/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
                            >
                                <MessageCircle className="w-4 h-4" />
                                Enviar mensaje a la tienda
                            </a>
                        )}

                        <a
                            href={storePath}
                            className="w-full bg-foreground/5 text-foreground/70 border border-foreground/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-foreground/10 hover:text-foreground transition-colors"
                        >
                            <Store className="w-4 h-4" />
                            Ver todos los productos de {businessInfo.nombre_negocio}
                        </a>

                        {businessInfo.latitude && businessInfo.longitude && (
                            <a
                                href={`https://www.google.com/maps/search/?api=1&query=${businessInfo.latitude},${businessInfo.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full bg-white/5 text-white/70 border border-white/10 rounded-2xl py-4 font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-all font-bold"
                                style={{
                                    backgroundColor: 'var(--brand-bg)',
                                    borderColor: 'var(--brand-border)',
                                    color: brandColor
                                }}
                            >
                                <Navigation className="w-4 h-4" />
                                ¿Cómo llegar? Ubicación
                            </a>
                        )}
                    </div>
                </div>

                {/* Footer Brand */}
                <div className="bg-foreground/5 text-center py-6 text-xs text-foreground/40 font-medium border-t border-foreground/5">
                    Página creada con AI-Link · Compra segura
                </div>

                <ProductOpinions
                    negocioId={product.negocio_id}
                    inventarioId={product.id}
                    brandColor={brandColor}
                />
            </div>

            <AIChatbot
                productName={product.metadata_ia?.nombre_producto || "Producto"}
                metadata={product.metadata_ia}
                brandColor={brandColor}
            />
        </div>
    );
}

function calculateOpenStatus(schedule?: Record<string, { open: string; close: string } | null>) {
    if (!schedule) return true;
    const now = new Date();
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const slot = schedule[days[now.getDay()]];
    if (!slot) return false;

    const [openH, openM] = slot.open.split(":").map(Number);
    const [closeH, closeM] = slot.close.split(":").map(Number);
    const openTime = new Date(now);
    const closeTime = new Date(now);
    openTime.setHours(openH, openM, 0, 0);
    closeTime.setHours(closeH, closeM, 0, 0);
    return now >= openTime && now <= closeTime;
}
