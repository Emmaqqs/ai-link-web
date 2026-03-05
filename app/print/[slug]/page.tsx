"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { QRCodeSVG } from "qrcode.react";
import { Loader2 } from "lucide-react";
import { useParams } from "next/navigation";

export default function PrintDisplay() {
    const { slug } = useParams();
    const [product, setProduct] = useState<any>(null);
    const [business, setBusiness] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchInitial() {
            try {
                const { data: prod } = await supabase
                    .from("inventario_ia")
                    .select("*, perfiles_negocio(*)")
                    .eq("landing_page_slug", slug)
                    .single();

                if (prod) {
                    setProduct(prod);
                    setBusiness(prod.perfiles_negocio);
                }
            } finally {
                setLoading(false);
            }
        }
        if (slug) fetchInitial();
    }, [slug]);

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin" /></div>;
    if (!product) return <div>Producto no encontrado</div>;

    const url = process.env.NEXT_PUBLIC_SITE_URL + "/p/" + slug;

    // Evaluate if Flash Sale is active
    let isFlashSale = product.metadata_ia?.flash_sale_active;
    if (isFlashSale && product.metadata_ia?.flash_sale_expires_at) {
        if (new Date(product.metadata_ia.flash_sale_expires_at) <= new Date()) {
            isFlashSale = false;
        }
    }

    const currentPrice = isFlashSale ? product.metadata_ia.flash_sale_price : product.precio_original;

    return (
        <div className="min-h-screen bg-white text-black font-sans flex flex-col items-center print:bg-white pb-20">
            {/* Header / Admin Info */}
            <div className="w-full bg-slate-100 p-6 flex flex-col md:flex-row items-center justify-between border-b border-slate-300 print:hidden shadow-sm sticky top-0 z-50">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Modo de Impresión "Print-O2O"</h1>
                    <p className="text-slate-500 text-sm">Asegúrate de configurar tamaño Carta (Letter) y desactivar cabeceras/pies de página.</p>
                </div>
                <button onClick={() => window.print()} className="mt-4 md:mt-0 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-transform active:scale-95">
                    Imprimir Código QR de Mesa
                </button>
            </div>

            {/* Print Friendly Canvas Area (Approx Letter ratio setup) */}
            <div className="w-full max-w-[210mm] bg-white border border-slate-200 mt-8 mx-auto pt-8 px-8 pb-4 flex flex-col items-center rounded-3xl print:border-none print:shadow-none print:m-0 print:p-0 print:w-full print:h-[270mm] print:overflow-hidden box-border">

                <h1 className="text-4xl font-black tracking-tighter mb-2 text-center text-slate-900 uppercase">
                    {business.nombre_negocio}
                </h1>

                <div className="bg-slate-900 text-white px-4 py-1.5 rounded-full mb-6 shadow-lg">
                    <p className="text-xs font-bold uppercase tracking-widest text-center">Escanea y Ordena Inmediatamente</p>
                </div>

                <div className="w-full aspect-[4/5] max-w-[260px] rounded-[1.5rem] overflow-hidden shadow-xl relative mb-6 border-4 border-slate-100 bg-black">
                    {isFlashSale && (
                        <div className="absolute top-4 left-4 z-10 bg-red-600 text-white font-black text-xl px-3 py-1.5 rounded-xl shadow-2xl transform -rotate-3 border-4 border-white">
                            -{product.metadata_ia.flash_sale_discount}% HOY
                        </div>
                    )}
                    <img src={product.asset_renderizado_url} className="w-full h-full object-cover" alt="Product" />
                </div>

                <div className="text-center w-full max-w-md mb-6">
                    <h2 className="text-2xl font-bold mb-2">{product.metadata_ia?.nombre_producto || "Oferta Especial"}</h2>
                    <p className="text-lg text-slate-600 italic font-serif leading-tight line-clamp-3">"{product.copy_generado}"</p>

                    <div className="mt-4 flex justify-center items-end gap-3 border-t-2 border-slate-100 pt-4 w-max mx-auto px-8">
                        {isFlashSale && (
                            <span className="text-2xl font-bold text-red-500 line-through mb-1">${product.precio_original}</span>
                        )}
                        <span className="text-5xl font-black text-slate-900 tracking-tighter">
                            ${currentPrice}
                        </span>
                    </div>
                </div>

                <div className="mt-auto flex items-center gap-6 w-full justify-center">
                    <div className="flex-1 max-w-[200px] text-right hidden sm:block">
                        <h4 className="font-extrabold text-xl mb-1">¡Pídelo Ahora!</h4>
                        <p className="text-xs text-slate-500 leading-snug font-medium">Abre tu cámara y enfoca el código. Se enviará directamente por WhatsApp sin intermediarios.</p>
                    </div>

                    <div className="bg-white p-4 rounded-[1.5rem] border border-slate-200">
                        <QRCodeSVG value={url} size={140} level="H" className="mx-auto" />
                    </div>
                </div>

                <div className="mt-6 text-center w-full">
                    <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase">ID de Menú: {slug}</p>
                </div>
            </div>
        </div>
    );
}
