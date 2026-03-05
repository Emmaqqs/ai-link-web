"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, Download, CheckCircle2, Copy, ArrowLeft, Palette, Sparkles, Zap, Award, Save } from "lucide-react";
import { toJpeg, toBlob } from "html-to-image";
import Link from "next/link";

function BannerInner() {
    const searchParams = useSearchParams();
    const productId = searchParams.get('id');
    const [style, setStyle] = useState(searchParams.get('style') || 'modern');

    const [product, setProduct] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [copySuccess, setCopySuccess] = useState(false);
    const [editedName, setEditedName] = useState("");
    const [editedPrice, setEditedPrice] = useState("");
    const canvasRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (product) {
            setEditedName(product.metadata_ia?.nombre_producto || "");
            const price = product.metadata_ia?.flash_sale_active ? product.metadata_ia.flash_sale_price : product.precio_original;
            setEditedPrice(price?.toString() || "");
        }
    }, [product]);

    useEffect(() => {
        if (productId) loadProduct();
    }, [productId]);

    const loadProduct = async () => {
        const { data } = await supabase
            .from("inventario_ia")
            .select("*")
            .eq("id", productId)
            .single();
        if (data) setProduct(data);
        setLoading(false);
    };

    const handleDownload = async () => {
        if (!canvasRef.current) return;
        setDownloading(true);
        try {
            const dataUrl = await toJpeg(canvasRef.current, {
                quality: 0.95,
                pixelRatio: 2,
                backgroundColor: "#000"
            });
            const link = document.createElement('a');
            link.download = `AD-BANNER-${product.metadata_ia?.nombre_producto || 'product'}.jpg`;
            link.href = dataUrl;
            link.click();
        } catch (err) {
            console.error("Error generating image", err);
        } finally {
            setDownloading(false);
        }
    };

    const handleCopyImage = async () => {
        if (!canvasRef.current) return;
        try {
            const blob = await toBlob(canvasRef.current, { pixelRatio: 2 });
            if (blob) {
                await navigator.clipboard.write([
                    new ClipboardItem({ [blob.type]: blob })
                ]);
                setCopySuccess(true);
                setTimeout(() => setCopySuccess(false), 3000);
            }
        } catch (err) {
            alert("Tu navegador no soporta copiar imágenes directamente.");
        }
    };

    const handleSaveAsProduct = async () => {
        if (!canvasRef.current || !product) return;
        setSaving(true);
        try {
            const blob = await toBlob(canvasRef.current, {
                pixelRatio: 2,
                backgroundColor: "#000"
            });
            if (!blob) throw new Error("No se pudo generar la imagen para guardar");

            const fileName = `banner_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.png`;
            const filePath = `mvp/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("products")
                .upload(filePath, blob, { contentType: 'image/png', cacheControl: "3600", upsert: false });

            if (uploadError) throw new Error("Error subiendo imagen de banner a la nube: " + uploadError.message);

            const { data: publicData } = supabase.storage
                .from("products")
                .getPublicUrl(filePath);

            const publicUrl = publicData.publicUrl;
            const randomSlug = Math.random().toString(36).substring(2, 8);

            const { error: insertError } = await supabase
                .from("inventario_ia")
                .insert([{
                    negocio_id: product.negocio_id,
                    imagen_original_url: publicUrl,
                    precio_original: parseFloat(editedPrice.replace(/[^0-9.-]+/g, "")) || 0,
                    copy_generado: "¡Nuevo diseño disponible para " + editedName + "!",
                    asset_renderizado_url: publicUrl,
                    landing_page_slug: randomSlug,
                    metadata_ia: { nombre_producto: editedName || "Promo Banner" },
                    estado: 'completado'
                }]);

            if (insertError) throw new Error("Error guardando banner en la base de datos: " + insertError.message);

            alert("¡Banner guardado exitosamente en tu inventario como producto!");
        } catch (e: any) {
            alert("Error al guardar: " + e.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="h-screen bg-black flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    if (!product) return <div className="p-10 text-white bg-black h-screen">Producto no encontrado.</div>;

    const currentPrice = product.metadata_ia?.flash_sale_active ? product.metadata_ia.flash_sale_price : product.precio_original;

    return (
        <div className="min-h-screen bg-black text-white p-6 md:p-12 flex flex-col items-center">

            <div className="w-full max-w-4xl flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
                <Link href="/inventory" className="flex items-center gap-2 text-white/50 hover:text-white transition-colors text-sm font-medium">
                    <ArrowLeft className="w-4 h-4" /> Volver al Inventario
                </Link>

                <div className="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
                    <button
                        onClick={() => setStyle('modern')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${style === 'modern' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' : 'text-white/40 hover:text-white'}`}
                    >
                        Moderno
                    </button>
                    <button
                        onClick={() => setStyle('minimal')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${style === 'minimal' ? 'bg-white text-black shadow-lg shadow-white/10' : 'text-white/40 hover:text-white'}`}
                    >
                        Minimalista
                    </button>
                    <button
                        onClick={() => setStyle('flash')}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${style === 'flash' ? 'bg-red-600 text-white shadow-lg shadow-red-900/40' : 'text-white/40 hover:text-white'}`}
                    >
                        Oferta Flash
                    </button>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-start max-w-6xl w-full">

                {/* Canvas Container 1080x1350 Aspect Ratio (4:5) */}
                <div className={`w-full max-w-[450px] aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl relative border-4 ${style === 'modern' ? 'border-indigo-500/30' :
                    style === 'minimal' ? 'border-white/10' : 'border-red-500/30'
                    }`}>
                    <div ref={canvasRef} className="w-full h-full relative flex flex-col bg-black overflow-hidden font-sans">

                        {/* STYLE: MODERN (REPLACED CYBERPUNK) */}
                        {style === 'modern' && (
                            <>
                                <img src={product.asset_renderizado_url} crossOrigin="anonymous" className="absolute inset-0 w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>

                                <div className="absolute top-6 left-6">
                                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
                                        <Award className="w-4 h-4 text-indigo-400" />
                                        <span className="text-[9px] font-bold tracking-widest uppercase">Premium Quality</span>
                                    </div>
                                </div>

                                <div className="mt-auto p-10 relative z-10">
                                    <h2 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-4 tracking-tight line-clamp-3">
                                        {editedName || "PRODUCT X"}
                                    </h2>
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="text-5xl font-black text-indigo-400">${editedPrice}</div>
                                        <div className="text-right">
                                            <p className="text-white/50 text-[10px] uppercase font-bold tracking-tighter">Disponible <br /> Ahora</p>
                                        </div>
                                    </div>
                                    <div className="bg-indigo-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-xl hover:bg-indigo-500 transition-colors">
                                        <span>COMPRAR AHORA</span>
                                        <ArrowLeft className="w-5 h-5 rotate-180" />
                                    </div>
                                </div>
                            </>
                        )}

                        {/* STYLE: MINIMAL (FIXED IMAGE DISPLAY) */}
                        {style === 'minimal' && (
                            <div className="w-full h-full bg-white flex flex-col text-slate-900 p-4">
                                <div className="flex-1 w-full relative overflow-hidden bg-slate-50 rounded-2xl flex items-center justify-center">
                                    <img
                                        src={product.asset_renderizado_url}
                                        crossOrigin="anonymous"
                                        className="w-full h-full object-contain p-12"
                                        alt="Product"
                                    />
                                </div>
                                <div className="p-8 text-center bg-white">
                                    <h2 className="text-2xl font-serif italic mb-4 text-slate-900 leading-tight px-4 line-clamp-2">
                                        {editedName || "Quality Piece"}
                                    </h2>
                                    <div className="w-8 h-[1px] bg-slate-900 mx-auto mb-4"></div>
                                    <div className="text-3xl font-light text-slate-900 mb-6">${editedPrice}</div>
                                    <div className="inline-block border-b border-slate-900 pb-1 text-[10px] tracking-[0.2em] font-bold">
                                        VER DETALLES
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STYLE: FLASH SALE */}
                        {style === 'flash' && (
                            <>
                                <img src={product.asset_renderizado_url} crossOrigin="anonymous" className="absolute inset-0 w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-red-600 via-transparent to-black/40"></div>

                                <div className="absolute top-8 left-8">
                                    <div className="bg-yellow-400 text-black font-black text-4xl px-6 py-2 rounded-sm shadow-[8px_8px_0_rgba(0,0,0,1)] uppercase">
                                        -{product.metadata_ia?.flash_sale_discount || "30"}%
                                    </div>
                                </div>

                                <div className="mt-auto p-8 relative z-10">
                                    <div className="bg-black text-white p-6 rounded-t-3xl border-x-4 border-t-4 border-yellow-400">
                                        <p className="text-red-500 font-bold tracking-[0.2em] text-xs mb-2 animate-pulse">OFERTA POR TIEMPO LIMITADO</p>
                                        <h2 className="text-3xl font-black text-white leading-tight uppercase mb-4 line-clamp-2">
                                            {editedName || "BEST SELLER"}
                                        </h2>
                                        <div className="flex items-baseline gap-3">
                                            <span className="text-5xl font-black text-yellow-400">${editedPrice}</span>
                                            <span className="text-white/40 line-through text-xl">${product.precio_original}</span>
                                        </div>
                                    </div>
                                    <div className="bg-yellow-400 border-x-4 border-b-4 border-black text-black font-black px-6 py-4 text-2xl flex items-center justify-center gap-4 hover:bg-black hover:text-yellow-400 transition-colors cursor-pointer">
                                        PIDE POR WHATSAPP <ArrowLeft className="rotate-[180deg] w-8 h-8 stroke-[3]" />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Sidebar Controls */}
                <div className="flex-1 space-y-8 w-full">
                    <div>
                        <h1 className="text-3xl font-black mb-1">Banner Publicitario IA</h1>
                        <p className="text-white/50 text-sm">Optimizado para Meta Ads (Facebook & Instagram Stories/Feeds).</p>
                    </div>

                    <div className="space-y-4">
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                            <h3 className="font-bold mb-4 flex items-center gap-2"><Sparkles className="w-4 h-4 text-purple-400" /> Detalle del Producto</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs text-white/40 block mb-1">Nombre</label>
                                    <input
                                        type="text"
                                        value={editedName}
                                        onChange={(e) => setEditedName(e.target.value)}
                                        className="w-full bg-black/40 p-3 rounded-lg border border-white/10 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-white/40 block mb-1">Precio a Mostrar</label>
                                    <input
                                        type="text"
                                        value={editedPrice}
                                        onChange={(e) => setEditedPrice(e.target.value)}
                                        className="w-full bg-black/40 p-3 rounded-lg border border-white/10 text-sm font-bold text-green-400 focus:outline-none focus:border-purple-500 transition-colors"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <button
                                onClick={handleDownload}
                                disabled={downloading || saving}
                                className="bg-white text-black font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform disabled:opacity-50"
                            >
                                {downloading && !saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                                Descargar JPG
                            </button>
                            <button
                                onClick={handleCopyImage}
                                disabled={downloading || saving}
                                className={`font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform border ${copySuccess ? 'bg-green-600 border-green-500 text-white' : 'bg-transparent border-white/20 text-white'
                                    }`}
                            >
                                {copySuccess ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                                {copySuccess ? '¡Copiado!' : 'Copiar Imagen'}
                            </button>
                            <button
                                onClick={handleSaveAsProduct}
                                disabled={downloading || saving}
                                className="col-span-1 sm:col-span-2 bg-green-600 hover:bg-green-700 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform disabled:opacity-50"
                            >
                                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                Guardar como Producto
                            </button>
                        </div>
                    </div>

                    <div className="p-6 bg-purple-600/10 border border-purple-500/20 rounded-2xl">
                        <h4 className="text-sm font-bold text-purple-300 mb-2 flex items-center gap-2"><Palette className="w-4 h-4" /> Tip Experto</h4>
                        <p className="text-xs text-white/60 leading-relaxed italic">
                            "El estilo <strong className="text-purple-300">Moderno</strong> es infalible para cualquier negocio. El <strong className="text-purple-300">Minimalista</strong> resalta la estética del producto sobre fondo limpio, y <strong className="text-purple-300">Oferta Flash</strong> detiene el scroll mediante urgencia."
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function BannerGenerator() {
    return (
        <Suspense fallback={<div className="h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>}>
            <BannerInner />
        </Suspense>
    );
}
