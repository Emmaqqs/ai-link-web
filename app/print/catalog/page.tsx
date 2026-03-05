"use client";

import { useEffect, useState, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { QRCodeSVG } from "qrcode.react";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";

function CatalogPrintInner() {
    const searchParams = useSearchParams();
    const ids = searchParams.get('ids');
    const [products, setProducts] = useState<any[]>([]);
    const [business, setBusiness] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchProducts() {
            try {
                if (!ids) return;
                const idArray = ids.split(',').slice(0, 20); // Cap at 20 products for safety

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
    }, [ids]);

    if (!ids) return <div className="p-10">No se detectaron productos seleccionados.</div>;
    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin" /></div>;
    if (products.length === 0) return <div className="p-10">No se encontraron productos.</div>;

    const chunkedProducts = [];
    for (let i = 0; i < products.length; i += 6) {
        chunkedProducts.push(products.slice(i, i + 6));
    }

    return (
        <div className="bg-white min-h-screen font-sans text-black pb-20 print:pb-0">
            {/* Admin Header */}
            <div className="w-full bg-slate-100 p-6 flex flex-col md:flex-row items-center justify-between border-b border-slate-300 print:hidden shadow-sm sticky top-0 z-50">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Modo Impresión "Menú QR Completo"</h1>
                    <p className="text-slate-500 text-sm">Se formatearon hasta 6 productos por página automáticamente. Desactiva cabeceras en Ajustes.</p>
                </div>
                <button onClick={() => window.print()} className="mt-4 md:mt-0 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-transform active:scale-95">
                    Imprimir Catálogo Físico
                </button>
            </div>

            {/* Print Pages Loop */}
            {chunkedProducts.map((chunk, pageIndex) => (
                <div key={pageIndex} className="w-[8.5in] h-[11in] bg-white border border-slate-200 mt-8 mx-auto box-border pt-8 px-10 pb-8 rounded-2xl print:m-0 print:border-none print:shadow-none print:break-after-page flex flex-col">

                    {/* Catalog Header */}
                    <div className="text-center mb-8 border-b-2 border-black pb-4">
                        <h1 className="text-4xl font-black uppercase tracking-tighter">{business.nombre_negocio}</h1>
                        <p className="text-sm font-bold tracking-widest uppercase mt-2">Menú Interactivo • Escanea tu favorito</p>
                    </div>

                    {/* Catalog Grid */}
                    <div className="grid grid-cols-2 gap-x-8 gap-y-10 flex-1 content-start">
                        {chunk.map(product => {
                            let isFlashSale = product.metadata_ia?.flash_sale_active;
                            if (isFlashSale && product.metadata_ia?.flash_sale_expires_at) {
                                if (new Date(product.metadata_ia.flash_sale_expires_at) <= new Date()) isFlashSale = false;
                            }
                            const price = isFlashSale ? product.metadata_ia.flash_sale_price : product.precio_original;
                            const url = process.env.NEXT_PUBLIC_SITE_URL + "/p/" + product.landing_page_slug;

                            return (
                                <div key={product.id} className="flex gap-4 border border-slate-200 rounded-2xl p-4 items-center bg-slate-50">
                                    <div className="w-24 h-24 flex-shrink-0 bg-black rounded-xl overflow-hidden relative">
                                        <img src={product.asset_renderizado_url} className="w-full h-full object-cover" alt="Product" />
                                        {isFlashSale && (
                                            <div className="absolute top-0 left-0 bg-red-600 text-[10px] text-white font-black px-1.5 py-0.5 rounded-br-lg z-10">
                                                -{product.metadata_ia.flash_sale_discount}%
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-bold text-sm text-slate-900 leading-tight mb-1 truncate">{product.metadata_ia?.nombre_producto || "Producto Especial"}</h3>
                                        <p className="font-serif italic text-[11px] text-slate-500 line-clamp-2 leading-tight mb-2">"{product.copy_generado}"</p>
                                        <div className="flex items-end justify-between">
                                            <div className="flex flex-col">
                                                {isFlashSale && <span className="text-[10px] text-red-500 line-through font-bold mb-[-2px]">${product.precio_original}</span>}
                                                <span className="font-black text-lg text-slate-900 leading-none">${price}</span>
                                            </div>
                                            <div className="bg-white p-1 rounded-lg border border-slate-200 ml-2 shadow-sm">
                                                <QRCodeSVG value={url} size={46} level="Q" />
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
