"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, Download, CheckCircle2, Copy, ArrowLeft, Save } from "lucide-react";
import { toJpeg, toBlob } from "html-to-image";
import Link from "next/link";
import { toast } from "sonner";
import { inventoryService, Product } from "@/lib/services/inventory";
import { InfoBox } from "@/components/ui/InfoBox";
import { Watermark } from "@/components/Watermark";

function ComboInner() {
    const searchParams = useSearchParams();
    const ids = searchParams.get('ids');

    const [products, setProducts] = useState<any[]>([]);
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [customPrice, setCustomPrice] = useState("");
    const [promoName, setPromoName] = useState("Promo Especial Combo");
    const canvasRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        async function fetchProducts() {
            try {
                if (!ids) return;
                const idArray = ids.split(',');
                if (idArray.length < 2) return;

                const prods = await inventoryService.getProductsByIds(idArray);

                if (prods && prods.length >= 2) {
                    setProducts(prods as Product[]);
                    const getPrice = (p: Product) => p.metadata_ia?.flash_sale_active ? p.metadata_ia?.flash_sale_price ?? p.precio_original : p.precio_original;
                    const totalPrice = (prods as Product[]).reduce((sum: number, p: Product) => sum + Number(getPrice(p)), 0);
                    setCustomPrice(totalPrice.toString());

                    const { data: prof } = await supabase
                        .from("perfiles_negocio")
                        .select("*")
                        .eq("id", (prods as Product[])[0].negocio_id)
                        .single();
                    if (prof) setProfile(prof);
                }
            } finally {
                setLoading(false);
            }
        }
        fetchProducts();
    }, [ids]);

    const handleDownload = async () => {
        if (!canvasRef.current) return;
        setDownloading(true);
        try {
            const image = await toJpeg(canvasRef.current, {
                quality: 0.95,
                pixelRatio: 2,
                backgroundColor: "#000000",
                style: { margin: "0", padding: "0" } // Clean reset
            });
            const link = document.createElement("a");
            link.href = image;
            link.download = `Promo_Combo_${Date.now()}.jpg`;
            link.click();
        } catch (e: any) {
            toast.error("Error: " + e.message);
        } finally {
            setDownloading(false);
        }
    };

    const handleCopyImage = async () => {
        if (!canvasRef.current) return;
        setDownloading(true);
        try {
            const blob = await toBlob(canvasRef.current, {
                pixelRatio: 2,
                backgroundColor: "#000000",
                style: { margin: "0", padding: "0" }
            });
            if (!blob) throw new Error("No se pudo generar el bloque de imagen");

            try {
                await navigator.clipboard.write([
                    new ClipboardItem({ "image/png": blob })
                ]);
                toast.success("¡Imagen del combo copiada al portapapeles! Lista para pegar.");
            } catch (e: any) {
                toast.error("Tu navegador no soporta copiado directo de imágenes. Por favor, usa descargar.");
            }
        } catch (e: any) {
            toast.error("Error: " + e.message);
        } finally {
            setDownloading(false);
        }
    };

    const handleSaveAsProduct = async () => {
        if (!canvasRef.current || products.length < 2) return;
        setSaving(true);
        try {
            const blob = await toBlob(canvasRef.current, {
                pixelRatio: 2,
                backgroundColor: "#000000",
                style: { margin: "0", padding: "0" }
            });
            if (!blob) throw new Error("No se pudo generar la imagen para guardar");

            const fileName = `promo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.png`;
            const filePath = `mvp/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("products")
                .upload(filePath, blob, { contentType: 'image/png', cacheControl: "3600", upsert: false });

            if (uploadError) throw new Error("Error subiendo imagen de promo a la nube: " + uploadError.message);

            const { data: publicData } = supabase.storage
                .from("products")
                .getPublicUrl(filePath);

            const publicUrl = publicData.publicUrl;
            const randomSlug = Math.random().toString(36).substring(2, 8);

            const { error: insertError } = await supabase
                .from("inventario_ia")
                .insert([{
                    negocio_id: products[0].negocio_id,
                    imagen_original_url: publicUrl,
                    precio_original: parseFloat(customPrice.replace(/[^0-9.-]+/g, "")) || 0,
                    copy_generado: "¡Lleva este increíble Combo a un precio inigualable! Oferta especial de Promoción.",
                    asset_renderizado_url: publicUrl,
                    landing_page_slug: randomSlug,
                    metadata_ia: { nombre_producto: promoName },
                    estado: 'completado'
                }]);

            if (insertError) throw new Error("Error guardando promo en la base de datos: " + insertError.message);

            toast.success("¡Promo guardada exitosamente en tu inventario como producto!");
        } catch (e: any) {
            toast.error("Error al guardar: " + e.message);
        } finally {
            setSaving(false);
        }
    };

    const [style, setStyle] = useState('modern');

    if (loading) return <div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    if (products.length < 2) return <div className="p-10 text-foreground bg-background h-screen">Selecciona al menos 2 productos para el combo.</div>;

    return (
        <div className="min-h-screen bg-background text-foreground p-6 md:p-12 flex flex-col items-center">

            <div className="w-full max-w-4xl flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
                <Link href="/inventory" className="flex items-center gap-2 text-gray-500 dark:text-white/50 hover:text-foreground transition-colors text-sm font-medium">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inventario
                </Link>

                <div className="flex gap-2 bg-gray-100 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10">
                    <button
                        onClick={() => setStyle('modern')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${style === 'modern' ? 'bg-brand text-white shadow-lg shadow-brand/40' : 'text-gray-500 dark:text-white/40 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        Moderno
                    </button>
                    <button
                        onClick={() => setStyle('grid')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${style === 'grid' ? 'bg-white text-black' : 'text-gray-500 dark:text-white/40 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        Cuadrícula
                    </button>
                    <button
                        onClick={() => setStyle('luxury')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${style === 'luxury' ? 'bg-marketing text-black shadow-lg shadow-marketing/20' : 'text-gray-500 dark:text-white/40 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        Luxury
                    </button>
                </div>
            </div>

            <div className="mb-8 text-center max-w-xl w-full">
                <h1 className="text-2xl md:text-3xl font-extrabold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-brand to-marketing">
                    Diseñador de Combos IA
                </h1>
                <InfoBox className="max-w-sm mx-auto p-4 flex flex-col items-start gap-4">
                    <div className="w-full">
                        <label className="text-xs text-secondary-foreground font-bold uppercase tracking-wider block mb-1.5 opacity-70">Nombre de la Promo</label>
                        <input
                            type="text"
                            value={promoName}
                            onChange={e => setPromoName(e.target.value)}
                            className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-foreground focus:outline-none focus:ring-2 focus:ring-brand transition-all font-medium"
                            placeholder="Ej. Promo Regreso a Clases"
                        />
                    </div>
                </InfoBox>
            </div>

            {/* Canvas Container */}
            <div className={`w-full max-w-[500px] aspect-square rounded-[2.5rem] overflow-hidden shadow-2xl border-4 mb-8 relative ${style === 'modern' ? 'border-brand/30' :
                    style === 'grid' ? 'border-gray-200 dark:border-white/10' : 'border-marketing/30'
                }`}>

                <div
                    ref={canvasRef}
                    className="w-full h-full relative flex bg-black overflow-hidden"
                >
                    {/* STYLE: MODERN (SPLIT) */}
                    {style === 'modern' && (
                        <>
                            {products.map((p, index) => (
                                <div key={p.id} className={`flex-1 h-full relative overflow-hidden ${index > 0 ? 'border-l-2 border-white/10' : ''}`}>
                                    <img src={p.asset_renderizado_url} crossOrigin="anonymous" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                                </div>
                            ))}
                            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
                                <div className="bg-brand text-white font-black text-4xl px-8 py-3 rounded-2xl shadow-2xl rotate-[-3deg] border-4 border-white mb-2">COMBO</div>
                                <div className="bg-black text-white font-bold text-lg px-4 py-1 rounded-full border border-white/20 tracking-tighter italic">"{promoName}"</div>
                            </div>
                        </>
                    )}

                    {/* STYLE: GRID */}
                    {style === 'grid' && (
                        <div className="w-full h-full grid grid-cols-2 gap-2 p-2 bg-white">
                            {products.slice(0, 4).map((p, index) => (
                                <div key={p.id} className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
                                    <img src={p.asset_renderizado_url} crossOrigin="anonymous" className="w-full h-full object-cover" />
                                </div>
                            ))}
                            <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                <div className="bg-white border-4 border-black text-black font-black text-3xl px-6 py-2 uppercase tracking-tighter">MEGAPACK</div>
                            </div>
                        </div>
                    )}

                    {/* STYLE: LUXURY */}
                    {style === 'luxury' && (
                        <>
                            <div className="absolute inset-0 grid grid-cols-1 opacity-40">
                                <img src={products[0].asset_renderizado_url} crossOrigin="anonymous" className="w-full h-full object-cover blur-sm" />
                            </div>
                            <div className="absolute inset-4 border border-marketing/50 rounded-3xl" />
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-12 gap-6">
                                <div className="flex gap-4">
                                    {products.slice(0, 2).map(p => (
                                        <div key={p.id} className="w-32 h-44 rounded-2xl overflow-hidden border-2 border-marketing/30 shadow-2xl transform rotate-[-5deg] first:rotate-[5deg]">
                                            <img src={p.asset_renderizado_url} crossOrigin="anonymous" className="w-full h-full object-cover" />
                                        </div>
                                    ))}
                                </div>
                                <div className="text-center">
                                    <h2 className="text-marketing font-serif italic text-3xl mb-1">Exclusive Combo</h2>
                                    <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-marketing to-transparent mb-4" />
                                    <p className="text-[10px] text-marketing/60 uppercase tracking-[0.4em] font-bold">{promoName}</p>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Pricing Overlay (Unified) */}
                    <div className="absolute bottom-8 w-full flex justify-center z-20 pointer-events-auto">
                        <div className={`px-8 py-4 rounded-[2rem] border-2 backdrop-blur-xl flex flex-col items-center shadow-2xl ${style === 'luxury' ? 'bg-black/80 border-marketing/50' : 'bg-black/80 border-white/20'
                            }`}>
                            <span className={`text-[10px] font-black tracking-widest ${style === 'luxury' ? 'text-marketing' : 'text-white/40'}`}>INVERSIÓN ESPECIAL</span>
                            <div className={`flex items-center text-5xl font-black ${style === 'luxury' ? 'text-marketing' : 'text-white'}`}>
                                <span>$</span>
                                <input
                                    type="number"
                                    value={customPrice}
                                    onChange={(e) => setCustomPrice(e.target.value)}
                                    className="bg-transparent outline-none w-28 text-center"
                                />
                            </div>
                        </div>
                    </div>
                    {profile && (
                        <Watermark
                            businessName={profile.nombre_negocio}
                            logoUrl={profile.logo_url}
                        />
                    )}
                </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4">
                <button
                    onClick={handleCopyImage}
                    disabled={downloading || saving}
                    className="bg-white hover:bg-slate-200 text-black font-bold py-4 px-8 rounded-full text-lg shadow-xl shadow-white/10 transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3 disabled:opacity-50"
                >
                    {downloading && !saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Copy className="w-6 h-6" />}
                    Copiar Imagen
                </button>
                <button
                    onClick={handleDownload}
                    disabled={downloading || saving}
                    className="marketing-button-primary py-4 px-8 text-lg"
                >
                    {downloading && !saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Download className="w-6 h-6" />}
                    DESCARGAR JPG
                </button>
                <button
                    onClick={handleSaveAsProduct}
                    disabled={downloading || saving}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-8 rounded-full text-lg shadow-xl shadow-green-500/20 transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3 disabled:opacity-50"
                >
                    {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                    Guardar Inventario
                </button>
            </div>

        </div>
    );
}

export default function ComboGenerator() {
    return (
        <Suspense fallback={<div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>}>
            <ComboInner />
        </Suspense>
    );
}
