"use client";

import { useEffect, useState, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { QRCodeSVG } from "qrcode.react";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { formatPrice, getActivePrice, getProductCategory, getProductName } from "@/lib/services/catalogs";

interface PrintProduct {
    id: string;
    asset_renderizado_url: string;
    landing_page_slug: string;
    precio_original: number;
    copy_generado?: string;
    perfiles_negocio?: PrintBusiness;
    metadata_ia?: {
        nombre_producto?: string;
        categoria?: string;
        descripcion_larga?: string;
        flash_sale_active?: boolean;
        flash_sale_price?: number;
        flash_sale_discount?: number;
        flash_sale_expires_at?: string;
    };
}

interface PrintBusiness {
    nombre_negocio: string;
    logo_url?: string;
}

interface PrintCatalog {
    titulo: string;
    template?: string;
    product_ids?: string[];
    perfiles_negocio?: PrintBusiness;
}

function CatalogPrintInner() {
    const searchParams = useSearchParams();
    const ids = searchParams.get("ids");
    const catalogSlug = searchParams.get("catalog");
    const templateParam = searchParams.get("template");
    const [products, setProducts] = useState<PrintProduct[]>([]);
    const [business, setBusiness] = useState<PrintBusiness | null>(null);
    const [catalog, setCatalog] = useState<PrintCatalog | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchProducts() {
            setLoading(true);
            try {
                if (catalogSlug) {
                    const { data: cat } = await supabase
                        .from("catalogos")
                        .select("*, perfiles_negocio(*)")
                        .eq("slug", catalogSlug)
                        .single();

                    if (cat) {
                        setCatalog(cat);
                        setBusiness(cat.perfiles_negocio);

                        const productIds = ((cat.product_ids || []) as string[]).slice(0, 36);
                        if (productIds.length > 0) {
                            const { data: prods } = await supabase
                                .from("inventario_ia")
                                .select("*")
                                .in("id", productIds);

                            const map = new Map(((prods || []) as PrintProduct[]).map(product => [product.id, product]));
                            setProducts(productIds.map(id => map.get(id)).filter((product): product is PrintProduct => !!product));
                        }
                    }
                    return;
                }

                if (!ids) return;
                const idArray = ids.split(",").slice(0, 36);

                const { data: prods } = await supabase
                    .from("inventario_ia")
                    .select("*, perfiles_negocio(*)")
                    .in("id", idArray);

                if (prods && prods.length > 0) {
                    setProducts(prods);
                    setBusiness(prods[0].perfiles_negocio);
                }
            } finally {
                setLoading(false);
            }
        }
        fetchProducts();
    }, [ids, catalogSlug]);

    if (!ids && !catalogSlug) return <div className="p-10">No se detectaron productos seleccionados.</div>;
    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin" /></div>;
    if (products.length === 0 || !business) return <div className="p-10">No se encontraron productos.</div>;

    const activeTemplate = templateParam || catalog?.template || "premium";
    const itemsPerPage = activeTemplate === "offers" ? 6 : 9;
    const chunkedProducts = [];
    for (let i = 0; i < products.length; i += itemsPerPage) {
        chunkedProducts.push(products.slice(i, i + itemsPerPage));
    }

    return (
        <div className={`bg-white min-h-screen text-black pb-20 print:pb-0 ${activeTemplate === "minimal" ? "font-serif" : "font-sans"}`}>
            <div className="w-full bg-slate-100 p-6 flex flex-col md:flex-row items-center justify-between border-b border-slate-300 print:hidden shadow-sm sticky top-0 z-50">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Modo Impresión &quot;Catálogo Pro&quot;</h1>
                    <p className="text-sm text-slate-500">Plantilla: {activeTemplate}</p>
                </div>
                <button onClick={() => window.print()} className="mt-4 md:mt-0 marketing-button-primary py-3 px-8 text-sm">
                    IMPRIMIR CATÁLOGO FÍSICO
                </button>
            </div>

            {chunkedProducts.map((chunk, pageIndex) => (
                <div key={pageIndex} className="w-[8.5in] min-h-[11in] bg-white border border-slate-200 mt-8 mx-auto box-border pt-8 px-10 pb-8 rounded-2xl print:m-0 print:border-none print:shadow-none print:break-after-page flex flex-col">
                    <div className={`flex items-center justify-center gap-4 mb-6 pb-4 ${activeTemplate === "offers" ? "border-b-4 border-red-600" : "border-b-2 border-black"}`}>
                        {business.logo_url && (
                            <img
                                src={business.logo_url}
                                alt="Logo"
                                className={`w-14 h-14 object-cover border-2 flex-shrink-0 ${activeTemplate === "minimal" ? "rounded-none border-black" : "rounded-full border-slate-300"}`}
                            />
                        )}
                        <div className="text-center">
                            <h1 className="text-4xl font-black uppercase tracking-tighter">{catalog?.titulo || business.nombre_negocio}</h1>
                            <p className="text-sm font-bold tracking-widest uppercase mt-1">
                                {activeTemplate === "offers" ? "Ofertas listas para pedir" : "Menú interactivo - escanea tu favorito"}
                            </p>
                        </div>
                    </div>

                    <div className={`grid grid-cols-3 flex-1 content-start ${activeTemplate === "offers" ? "gap-6" : "gap-x-5 gap-y-5"}`}>
                        {chunk.map(product => {
                            const isFlashSale = product.metadata_ia?.flash_sale_active &&
                                (!product.metadata_ia?.flash_sale_expires_at || new Date(product.metadata_ia.flash_sale_expires_at) > new Date());
                            const url = `${process.env.NEXT_PUBLIC_SITE_URL || ""}/p/${product.landing_page_slug}`;

                            return (
                                <div key={product.id} className={`flex flex-col border overflow-hidden bg-slate-50 ${activeTemplate === "minimal" ? "rounded-none border-slate-300" : "rounded-xl border-slate-200"} ${activeTemplate === "offers" && isFlashSale ? "ring-2 ring-red-600" : ""}`}>
                                    <div className="w-full aspect-square bg-black relative">
                                        <img src={product.asset_renderizado_url} className="w-full h-full object-cover" alt={getProductName(product)} />
                                        {isFlashSale && (
                                            <div className="absolute top-0 left-0 bg-red-600 text-[10px] text-white font-black px-1.5 py-0.5 rounded-br-lg z-10">
                                                -{product.metadata_ia?.flash_sale_discount || 0}%
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-2.5 flex flex-col gap-1 flex-1">
                                        <p className="font-black text-[8px] text-slate-400 uppercase tracking-widest leading-none">{getProductCategory(product)}</p>
                                        <h3 className="font-bold text-[11px] text-slate-900 leading-tight truncate">{getProductName(product)}</h3>
                                        <p className="font-serif italic text-[9px] text-slate-500 line-clamp-2 leading-tight">&quot;{product.metadata_ia?.descripcion_larga || product.copy_generado}&quot;</p>
                                        <div className="flex items-end justify-between mt-auto pt-1">
                                            <div className="flex flex-col">
                                                {isFlashSale && <span className="text-[9px] text-red-500 line-through font-bold">{formatPrice(product.precio_original)}</span>}
                                                <span className="font-black text-base text-slate-900 leading-none">{formatPrice(getActivePrice(product))}</span>
                                            </div>
                                            <div className="bg-white p-0.5 rounded-md border border-slate-200 shadow-sm">
                                                <QRCodeSVG value={url} size={38} level="Q" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function CatalogPrint() {
    return (
        <Suspense fallback={<div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin" /></div>}>
            <CatalogPrintInner />
        </Suspense>
    );
}
