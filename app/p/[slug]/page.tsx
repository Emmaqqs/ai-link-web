import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { DEFAULT_LAYOUT, renderSection } from "./renderSection";

// ISR: regenerate the page at most every 60 seconds in the background.
// PageSpeed measures TTFB — serving from CDN cache vs. live SSR is the single
// biggest server-side win (400ms+ → <30ms).
export const revalidate = 60;

// Server-side admin client to bypass RLS for public storefront views
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

function getContrastText(hex?: string) {
    const value = (hex || "#A855F7").replace("#", "");
    const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return luminance > 0.45 ? "#0A0A0A" : "#FFFFFF";
}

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
            horarios_atencion,
            layout_config,
            propuesta_valor,
            publico_objetivo,
            tono_marca,
            rubro,
            contexto_ia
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
    // layout_config.accent overrides product brand_color when set by AI layout
    const layoutConfig = product.layout_config ?? businessInfo.layout_config ?? null;
    const brandColor = layoutConfig?.accent || product.metadata_ia?.brand_color || '#A855F7';
    const brandContrast = getContrastText(brandColor);
    const sections = Array.isArray(layoutConfig?.sections) && layoutConfig.sections.length > 0
        ? layoutConfig.sections
        : DEFAULT_LAYOUT.sections;
    const isBusinessOpen = calculateOpenStatus(businessInfo.horarios_atencion);
    const storePath = `/store/${businessInfo.store_username || product.negocio_id}`;

    // Build WhatsApp pre-filled message
    const isService = product.tipo === 'servicio';
    const label = isService ? 'servicio' : 'producto';
    const labelCap = isService ? 'Servicio' : 'Producto';
    const message = `Hola, vi un ${label} en la página de ${businessInfo.nombre_negocio} y me interesa.%0A%0A*${labelCap}:* ${slug.toUpperCase()}%0A*Precio:* $${currentPrice}`;
    const whatsappUrl = `https://wa.me/${businessInfo.whatsapp_contacto}?text=${message}`;

    // Build brain context string for chatbot
    const brainLines: string[] = [];
    if (businessInfo.nombre_negocio) brainLines.push(`Negocio: ${businessInfo.nombre_negocio}`);
    if (businessInfo.rubro) brainLines.push(`Rubro: ${businessInfo.rubro}`);
    if (businessInfo.propuesta_valor) brainLines.push(`Propuesta de valor: ${businessInfo.propuesta_valor}`);
    if (businessInfo.publico_objetivo) brainLines.push(`Público objetivo: ${businessInfo.publico_objetivo}`);
    if (businessInfo.tono_marca) brainLines.push(`Tono de marca: ${businessInfo.tono_marca}`);
    const businessBrainPrompt = brainLines.join('\n') || undefined;

    const ctx = {
        product,
        businessInfo,
        isFlashSaleActive,
        currentPrice,
        brandColor,
        isBusinessOpen,
        storePath,
        whatsappUrl,
        businessBrainPrompt,
    };

    return (
        <div
            className="min-h-screen bg-background text-foreground font-sans flex flex-col items-center py-0 md:py-12 selection:bg-brand/30"
            style={{
                '--brand-color': brandColor,
                '--brand-contrast': brandContrast,
                '--brand-bg': `${brandColor}10`,
                '--brand-border': `${brandColor}30`,
            } as any}
        >
            {/* Background Decor — radial-gradient is GPU-compositor-native, avoids expensive blur filter layers */}
            <div
                className="fixed inset-0 pointer-events-none"
                aria-hidden="true"
                style={{
                    background: `radial-gradient(ellipse 65% 55% at 85% -5%, ${brandColor}40, transparent 70%)`,
                }}
            />

            <div className={`w-full max-w-md  dark:bg-white/[0.02] backdrop-blur-3xl border-x md:border md:rounded-3xl overflow-hidden shadow-2xl relative ${isFlashSaleActive ? 'border-red-500 shadow-red-500/10' : 'border-gray-200 dark:border-white/10'}`}>
                {sections.map((section: string) => renderSection(section, ctx))}
            </div>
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
