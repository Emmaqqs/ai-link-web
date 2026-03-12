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
        <div className="min-h-screen bg-black text-white relative flex flex-col items-center overflow-hidden">
            {/* Background Mesh */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-900/20 blur-[150px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[150px] animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            <main className="relative z-10 w-full max-w-7xl mx-auto p-6 md:p-12 flex flex-col min-h-screen">
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-8">
                    <div className="space-y-2">
                        <Link href="/inventory" className="inline-flex items-center gap-2 text-white/30 hover:text-white transition-all text-xs font-black uppercase tracking-[0.2em] group">
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Volver al Inventario
                        </Link>
                        <h1 className="text-5xl font-black tracking-tighter italic">AD GENERATOR <span className="text-purple-500">PRO</span></h1>
                        <p className="text-white/40 text-sm font-medium">Diseño de activos publicitarios de alto impacto mediante IA Generativa.</p>
                    </div>

                    <div className="glass p-1.5 rounded-[2rem] flex gap-1">
                        {[
                            { id: 'modern', label: 'MODERNO', color: 'bg-indigo-600' },
                            { id: 'minimal', label: 'MINIMAL', color: 'bg-white text-black' },
                            { id: 'flash', label: 'FLASH', color: 'bg-red-600' }
                        ].map((s) => (
                            <button
                                key={s.id}
                                onClick={() => setStyle(s.id)}
                                className={`px-6 py-3 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${style === s.id ? `${s.color} shadow-2xl` : 'text-white/40 hover:text-white'}`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                </header>

                <div className="flex-1 grid lg:grid-cols-2 gap-16 items-start">
                    {/* Preview Section */}
                    <div className="sticky top-12 flex flex-col items-center">
                        <div className={`w-full max-w-[480px] aspect-[4/5] rounded-[3.5rem] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)] relative border-8 transition-all duration-500 ${
                            style === 'modern' ? 'border-indigo-500/20' :
                            style === 'minimal' ? 'border-white/5' : 'border-red-500/20'
                        }`}>
                            <div ref={canvasRef} className="w-full h-full relative flex flex-col bg-black overflow-hidden font-sans">
                                {/* STYLE: MODERN */}
                                {style === 'modern' && (
                                    <>
                                        <img src={product.asset_renderizado_url} crossOrigin="anonymous" className="absolute inset-0 w-full h-full object-cover scale-105" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
                                        <div className="absolute top-10 left-10">
                                            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/20 shadow-2xl">
                                                <Award className="w-5 h-5 text-indigo-400" />
                                                <span className="text-[10px] font-black tracking-[0.3em] uppercase">PREMIUM QUALITY</span>
                                            </div>
                                        </div>
                                        <div className="mt-auto p-12 relative z-10">
                                            <h2 className="text-5xl font-black text-white leading-[1.1] mb-6 tracking-tight line-clamp-2 italic uppercase">
                                                {editedName || "PRODUCT NAME"}
                                            </h2>
                                            <div className="flex items-end justify-between mb-10">
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-indigo-400 tracking-[0.4em] uppercase mb-1">Precio Exclusivo</span>
                                                    <div className="text-6xl font-black text-white tracking-tighter">${editedPrice}</div>
                                                </div>
                                                <div className="text-right glass px-4 py-2 rounded-xl mb-1">
                                                    <p className="text-white font-black text-[10px] uppercase tracking-tighter">STOCK <br /> LIMITADO</p>
                                                </div>
                                            </div>
                                            <div className="bg-indigo-600 text-white font-black py-6 rounded-[2rem] flex items-center justify-center gap-4 shadow-[0_20px_50px_rgba(79,70,229,0.4)] group/btn cursor-pointer">
                                                <span className="tracking-widest uppercase text-xs">ADQUIRIR AHORA</span>
                                                <ArrowLeft className="w-6 h-6 rotate-180 transition-transform group-hover/btn:translate-x-2" />
                                            </div>
                                        </div>
                                    </>
                                )}

                                {/* STYLE: MINIMAL */}
                                {style === 'minimal' && (
                                    <div className="w-full h-full bg-[#f8f8f8] flex flex-col text-slate-900 p-8">
                                        <div className="flex-1 w-full relative bg-white rounded-[3rem] shadow-sm flex items-center justify-center overflow-hidden p-16">
                                            <img
                                                src={product.asset_renderizado_url}
                                                crossOrigin="anonymous"
                                                className="w-full h-full object-contain"
                                                alt="Product"
                                            />
                                        </div>
                                        <div className="py-12 px-6 text-center">
                                            <h2 className="text-3xl font-serif italic mb-6 text-slate-900 leading-tight px-4 line-clamp-1">
                                                {editedName || "The Collection"}
                                            </h2>
                                            <div className="w-12 h-[1px] bg-slate-300 mx-auto mb-8"></div>
                                            <div className="text-5xl font-light text-slate-900 mb-10 tracking-tighter">${editedPrice}</div>
                                            <div className="inline-block border border-slate-900 px-8 py-3 rounded-full text-[10px] tracking-[0.3em] font-black uppercase">
                                                SHOP NOW
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* STYLE: FLASH SALE */}
                                {style === 'flash' && (
                                    <>
                                        <img src={product.asset_renderizado_url} crossOrigin="anonymous" className="absolute inset-0 w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-red-600 via-transparent to-black/40"></div>
                                        <div className="absolute top-10 left-10 rotate-[-5deg]">
                                            <div className="bg-yellow-400 text-black font-black text-6xl px-10 py-4 rounded-xl shadow-[15px_15px_0_rgba(0,0,0,1)] uppercase italic tracking-tighter">
                                                -{product.metadata_ia?.flash_sale_discount || "30"}%
                                            </div>
                                        </div>
                                        <div className="mt-auto p-10 relative z-10">
                                            <div className="bg-black text-white p-10 rounded-[3rem] border-4 border-yellow-400 shadow-2xl">
                                                <p className="text-red-500 font-black tracking-[0.3em] text-[10px] mb-4 animate-pulse uppercase">OFERTA POR TIEMPO LIMITADO</p>
                                                <h2 className="text-4xl font-black text-white leading-none uppercase mb-8 line-clamp-2 italic tracking-tighter">
                                                    {editedName || "BEST SELLER"}
                                                </h2>
                                                <div className="flex items-baseline gap-6">
                                                    <span className="text-7xl font-black text-yellow-400 tracking-tighter">${editedPrice}</span>
                                                    <span className="text-white/30 line-through text-2xl font-bold italic">${product.precio_original}</span>
                                                </div>
                                            </div>
                                            <div className="mt-6 bg-yellow-400 border-4 border-black text-black font-black px-10 py-6 text-2xl flex items-center justify-center gap-4 hover:bg-black hover:text-yellow-400 transition-all rounded-[2rem] shadow-xl group/flash cursor-pointer">
                                                ORDENA YA <ArrowLeft className="rotate-[180deg] w-10 h-10 stroke-[4] transition-transform group-hover/flash:translate-x-2" />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                        <p className="mt-8 text-white/20 text-[10px] font-black uppercase tracking-[0.5em]">PREVIEW AD (4:5)</p>
                    </div>

                    {/* Sidebar Controls */}
                    <div className="space-y-10">
                        <section className="glass rounded-[2.5rem] p-10 space-y-8">
                            <div className="flex items-center gap-3 mb-2">
                                <Sparkles className="w-5 h-5 text-purple-400" />
                                <h3 className="text-lg font-black tracking-tighter uppercase italic">Configuración del Asset</h3>
                            </div>
                            
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] px-1">Nombre del Producto</label>
                                    <input
                                        type="text"
                                        value={editedName}
                                        onChange={(e) => setEditedName(e.target.value)}
                                        className="w-full bg-white/5 p-5 rounded-2xl border border-white/10 text-lg font-bold text-white focus:outline-none focus:border-purple-500/50 transition-all"
                                        placeholder="Ej. SNEAKERS PRO"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] px-1">Precio en Oferta</label>
                                    <input
                                        type="text"
                                        value={editedPrice}
                                        onChange={(e) => setEditedPrice(e.target.value)}
                                        className="w-full bg-white/5 p-5 rounded-2xl border border-white/10 text-3xl font-black text-green-400 focus:outline-none focus:border-purple-500/50 transition-all tracking-tighter"
                                    />
                                </div>
                            </div>
                        </section>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <button
                                onClick={handleDownload}
                                disabled={downloading || saving}
                                className="bg-white text-black font-black py-6 rounded-3xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 text-xs uppercase tracking-widest shadow-2xl"
                            >
                                {downloading && !saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5 stroke-[3]" />}
                                Descargar HQ
                            </button>
                            <button
                                onClick={handleCopyImage}
                                disabled={downloading || saving}
                                className={`font-black py-6 rounded-3xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all text-xs uppercase tracking-widest border-2 ${
                                    copySuccess ? 'bg-green-600 border-green-500 text-white shadow-[0_0_30px_rgba(22,163,74,0.4)]' : 'glass border-white/10 text-white'
                                }`}
                            >
                                {copySuccess ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5 stroke-[2]" />}
                                {copySuccess ? '¡COPIADO!' : 'COPIAR IMAGEN'}
                            </button>
                            <button
                                onClick={handleSaveAsProduct}
                                disabled={downloading || saving}
                                className="col-span-1 sm:col-span-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black py-6 rounded-3xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 text-xs uppercase tracking-widest shadow-2xl"
                            >
                                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                Guardar en Inventario IA
                            </button>
                        </div>

                        <div className="p-8 bg-purple-600/10 border-2 border-purple-500/20 rounded-[2.5rem] relative overflow-hidden group">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                            <h4 className="text-xs font-black text-purple-400 mb-4 flex items-center gap-2 uppercase tracking-[0.2em]"><Zap className="w-4 h-4" /> RECOMENDACIÓN IA</h4>
                            <p className="text-sm text-purple-100/60 leading-relaxed italic font-medium">
                                "El algoritmo de Meta favorece creativos con <strong className="text-white font-black">contraste alto</strong> y <strong className="text-white font-black">llamadas a la acción claras</strong>. Usa el estilo Moderno para Brand Awareness y Oferta Flash para campañas de Retargeting."
                            </p>
                        </div>
                    </div>
                </div>
            </main>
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
