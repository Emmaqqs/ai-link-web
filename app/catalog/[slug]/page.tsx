import { createClient } from "@supabase/supabase-js";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Download, MessageCircle, Package, ShoppingBag, Sparkles } from "lucide-react";
import {
    formatPrice,
    getActivePrice,
    getProductCategory,
    getProductName,
    getProductSku,
} from "@/lib/services/catalogs";
import { PrintButton } from "./PrintButton";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

type ProductRow = {
    id: string;
    asset_renderizado_url: string;
    landing_page_slug: string;
    precio_original: number;
    copy_generado?: string;
    metadata_ia?: {
        nombre_producto?: string;
        categoria?: string;
        sku?: string;
        precio_mayoreo?: number;
        min_mayoreo?: number;
        descripcion_larga?: string;
        flash_sale_active?: boolean;
        flash_sale_price?: number;
        flash_sale_expires_at?: string;
    };
};

type BusinessRow = {
    id: string;
    store_username?: string;
    nombre_negocio: string;
    whatsapp_contacto: string;
    color_marca?: string;
    eslogan?: string;
};

export default async function CatalogPage({ params }: { params: { slug: string } }) {
    const resolvedParams = await Promise.resolve(params);
    const { data: catalog } = await supabaseAdmin
        .from("catalogos")
        .select("*, perfiles_negocio(*)")
        .eq("slug", resolvedParams.slug)
        .eq("is_public", true)
        .single();

    if (!catalog) return notFound();

    const productIds = (catalog.product_ids || []) as string[];
    const { data: productRows } = productIds.length > 0
        ? await supabaseAdmin
            .from("inventario_ia")
            .select("*")
            .in("id", productIds)
            .eq("estado", "completado")
        : { data: [] as ProductRow[] };

    const productMap = new Map(((productRows || []) as ProductRow[]).map(product => [product.id, product]));
    const products = productIds.map(id => productMap.get(id)).filter((product): product is ProductRow => !!product);
    const business = catalog.perfiles_negocio as BusinessRow;
    const brandColor = catalog.config?.brandColor || business?.color_marca || "#FF4D00";
    const isWholesale = catalog.tipo === "wholesale";

    const whatsappText = encodeURIComponent(
        `Hola, quiero información del catálogo "${catalog.titulo}" de ${business.nombre_negocio}.`
    );

    const storePath = `/store/${business.store_username || business.id}`;

    return (
        <div
            className="min-h-screen bg-[#f7f4ef] text-slate-950 font-sans print:bg-white"
            style={{ "--catalog-brand": brandColor } as CSSProperties & Record<"--catalog-brand", string>}
        >
            <div className="print:hidden sticky top-0 z-40 bg-[#f7f4ef]/90 backdrop-blur-xl border-b border-black/10">
                <div className="max-w-7xl mx-auto px-5 md:px-10 py-4 flex items-center justify-between gap-4">
                    <Link href={storePath} className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500 hover:text-slate-950">
                        <ArrowLeft className="w-4 h-4" /> Tienda
                    </Link>
                    <div className="flex gap-2">
                        <PrintButton />
                        <a href={`https://wa.me/${business.whatsapp_contacto}?text=${whatsappText}`} className="px-4 py-3 rounded-2xl text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2" style={{ backgroundColor: brandColor }}>
                            <MessageCircle className="w-4 h-4" /> Pedir lista
                        </a>
                    </div>
                </div>
            </div>

            <header className="max-w-7xl mx-auto px-5 md:px-10 pt-12 md:pt-20 pb-10">
                <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-end border-b-4 border-slate-950 pb-10">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-widest mb-5" style={{ backgroundColor: brandColor }}>
                            {isWholesale ? <Package className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                            {isWholesale ? "Catálogo mayorista" : "Catálogo digital"}
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none">{catalog.titulo}</h1>
                        <p className="text-lg text-slate-500 font-semibold mt-4 max-w-2xl">
                            {business.nombre_negocio} {business.eslogan ? `- ${business.eslogan}` : ""}
                        </p>
                    </div>
                    <div className="rounded-3xl border border-slate-950/10 bg-white p-6 shadow-sm">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Resumen</p>
                        <div className="grid grid-cols-2 gap-4">
                            <Stat label="Productos" value={products.length.toString()} />
                            <Stat label="Tipo" value={isWholesale ? "B2B" : "Retail"} />
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-5 md:px-10 pb-20">
                {isWholesale ? (
                    <WholesaleCatalog products={products} business={business} catalogTitle={catalog.titulo} />
                ) : (
                    <DigitalCatalog products={products} />
                )}
            </main>
        </div>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
            <p className="text-2xl font-black uppercase tracking-tighter">{value}</p>
        </div>
    );
}

function DigitalCatalog({ products }: { products: ProductRow[] }) {
    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map(product => (
                <Link key={product.id} href={`/p/${product.landing_page_slug}`} className="group bg-white rounded-3xl overflow-hidden border border-slate-950/10 shadow-sm hover:-translate-y-1 transition-all">
                    <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden">
                        <Image src={product.asset_renderizado_url} alt={getProductName(product)} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 768px) 100vw, 33vw" />
                    </div>
                    <div className="p-6">
                        <p className="text-[10px] font-black uppercase tracking-widest text-[var(--catalog-brand)] mb-2">{getProductCategory(product)}</p>
                        <h2 className="text-2xl font-black uppercase italic tracking-tighter mb-3">{getProductName(product)}</h2>
                        <p className="text-sm text-slate-500 font-medium line-clamp-2 min-h-10">{product.metadata_ia?.descripcion_larga || product.copy_generado}</p>
                        <div className="mt-5 flex items-center justify-between">
                            <span className="text-3xl font-black tracking-tighter">{formatPrice(getActivePrice(product))}</span>
                            <span className="w-11 h-11 rounded-2xl text-white flex items-center justify-center" style={{ backgroundColor: "var(--catalog-brand)" }}>
                                <ShoppingBag className="w-5 h-5" />
                            </span>
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
}

function WholesaleCatalog({ products, business, catalogTitle }: { products: ProductRow[]; business: BusinessRow; catalogTitle: string }) {
    const orderText = encodeURIComponent(
        `Hola, quiero levantar pedido mayorista del catálogo "${catalogTitle}".`
    );

    return (
        <div className="bg-white border border-slate-950/10 rounded-3xl overflow-hidden shadow-sm">
            <div className="hidden md:grid grid-cols-[120px_1.4fr_0.7fr_0.7fr_0.5fr_160px] gap-4 px-6 py-4 bg-slate-950 text-white text-[10px] font-black uppercase tracking-widest">
                <span>Foto</span>
                <span>Producto</span>
                <span>Menudeo</span>
                <span>Mayoreo</span>
                <span>Mín.</span>
                <span>Acción</span>
            </div>
            {products.map(product => {
                const wholesalePrice = product.metadata_ia?.precio_mayoreo || getActivePrice(product);
                const productText = encodeURIComponent(
                    `Hola, quiero mayoreo de ${getProductName(product)} (${getProductSku(product)}) desde el catálogo "${catalogTitle}".`
                );

                return (
                    <div key={product.id} className="grid md:grid-cols-[120px_1.4fr_0.7fr_0.7fr_0.5fr_160px] gap-4 p-5 md:p-6 border-t border-slate-950/10 items-center">
                        <div className="relative w-full aspect-square rounded-2xl bg-slate-100 overflow-hidden">
                            <Image src={product.asset_renderizado_url} alt={getProductName(product)} fill className="object-cover" sizes="120px" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{getProductSku(product)}</p>
                            <h2 className="text-xl font-black uppercase italic tracking-tighter">{getProductName(product)}</h2>
                            <p className="text-sm text-slate-500 font-medium line-clamp-2 mt-1">{product.metadata_ia?.descripcion_larga || product.copy_generado}</p>
                        </div>
                        <PriceBlock label="Menudeo" value={formatPrice(getActivePrice(product))} />
                        <PriceBlock label="Mayoreo" value={formatPrice(wholesalePrice)} highlight />
                        <PriceBlock label="Mínimo" value={`${product.metadata_ia?.min_mayoreo || 1} pzs`} />
                        <a href={`https://wa.me/${business.whatsapp_contacto}?text=${productText}`} className="print:hidden px-4 py-3 rounded-2xl bg-[#25D366] text-black text-[10px] font-black uppercase tracking-widest text-center">
                            Pedir
                        </a>
                    </div>
                );
            })}
            <div className="print:hidden p-6 bg-slate-50 border-t border-slate-950/10 flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="text-sm font-bold text-slate-500">Solicita cotización de varios productos por WhatsApp.</p>
                <a href={`https://wa.me/${business.whatsapp_contacto}?text=${orderText}`} className="px-6 py-4 rounded-2xl bg-slate-950 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                    <Download className="w-4 h-4" /> Pedir lista completa
                </a>
            </div>
        </div>
    );
}

function PriceBlock({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
    return (
        <div>
            <p className="md:hidden text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{label}</p>
            <p className={`font-black tracking-tighter ${highlight ? "text-2xl text-[var(--catalog-brand)]" : "text-lg text-slate-900"}`}>{value}</p>
        </div>
    );
}
