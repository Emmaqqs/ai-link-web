"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, Download, CheckCircle2, Copy, ArrowLeft, Palette, Sparkles, Zap, Award, Save } from "lucide-react";
import { toJpeg, toBlob } from "html-to-image";
import Link from "next/link";
import { Watermark } from "@/components/Watermark";

function BannerInner() {
    const searchParams = useSearchParams();
    const productId = searchParams.get('id');
    const [style, setStyle] = useState(searchParams.get('style') || 'modern');

    const [product, setProduct] = useState<any>(null);
    const [businessProfile, setBusinessProfile] = useState<any>(null);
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
        if (data) {
            setProduct(data);
            const { data: prof } = await supabase
                .from("perfiles_negocio")
                .select("nombre_negocio, logo_url")
                .eq("id", data.negocio_id)
                .single();
            if (prof) setBusinessProfile(prof);
        }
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

    if (loading) return <div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    if (!product) return <div className="p-10 text-foreground bg-background h-screen">Producto no encontrado.</div>;

    const currentPrice = product.metadata_ia?.flash_sale_active ? product.metadata_ia.flash_sale_price : product.precio_original;

    return (
        <div className="min-h-screen bg-background text-foreground relative flex flex-col items-center overflow-hidden">
            {/* Background Mesh */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-brand/10 blur-[150px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-marketing/5 blur-[150px] animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            <main className="relative z-10 w-full max-w-7xl mx-auto p-6 md:p-12 flex flex-col min-h-screen">
                <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-16 gap-8">
                    <div className="space-y-4">
                        <Link href="/inventory" className="inline-flex items-center gap-2 text-brand hover:brightness-125 transition-all text-[10px] font-black uppercase tracking-[0.3em] group bg-brand/5 px-4 py-2 rounded-full border border-brand/10">
                            <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" /> Volver al Inventario
                        </Link>
                        <div>
                            <h1 className="text-6xl font-black tracking-tighter italic uppercase leading-none">Creative <span className="text-brand">Studio</span></h1>
                            <p className="text-gray-400 dark:text-white/30 text-xs font-bold uppercase tracking-widest mt-2 px-1">Diseño de activos de conversión para Social Ads.</p>
                        </div>
                    </div>

                    <div className="bg-gray-100 dark:bg-white/5 backdrop-blur-3xl p-2 rounded-[2.5rem] flex gap-1 border border-gray-200 dark:border-white/10 shadow-2xl">
                        {[
                            { id: 'modern', label: 'LUXE', color: 'bg-brand text-white shadow-xl shadow-brand/20' },
                            { id: 'minimal', label: 'ESSENTIAL', color: 'bg-white text-black' },
                            { id: 'flash', label: 'BOLD', color: 'bg-red-600 text-white' }
                        ].map((s) => (
                            <button
                                key={s.id}
                                onClick={() => setStyle(s.id)}
                                className={`px-8 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-500 ${style === s.id ? `${s.color} shadow-[0_10px_30px_rgba(0,0,0,0.3)] scale-105` : 'text-gray-400 dark:text-white/30 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:bg-white/5'}`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                </header>

                <div className="flex-1 grid lg:grid-cols-2 gap-16 items-start">
                    {/* Preview Section */}
                    <div className="flex flex-col items-center">
                        <div className="relative p-8 rounded-[4rem] bg-gradient-to-br from-gray-200 dark:from-white/10 to-gray-100 dark:to-white/5 border border-gray-200 dark:border-white/10 shadow-[0_100px_100px_rgba(0,0,0,0.5)] group/canvas">
                            {/* Decorative Grid Background */}
                            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

                            <div className={`w-full max-w-[420px] aspect-[4/5] rounded-[2.5rem] overflow-hidden relative shadow-2xl transition-all duration-700 bg-black ${style === 'modern' ? 'shadow-brand/30 border-brand/20' :
                                    style === 'minimal' ? 'shadow-white/10' : 'shadow-red-500/30 border-red-500/20'
                                }`}>
                                <div ref={canvasRef} className="w-full h-full relative flex flex-col bg-black overflow-hidden font-sans select-none">
                                    {/* STYLE: LUXE (Advanced Dark) */}
                                    {style === 'modern' && (
                                        <>
                                            <div className="absolute inset-0 bg-[#050505]">
                                                <img src={product.asset_renderizado_url} crossOrigin="anonymous" className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-luminosity scale-110" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent"></div>
                                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,77,0,0.15),transparent)]"></div>
                                            </div>

                                            <div className="relative h-full flex flex-col p-10">
                                                <div className="flex justify-between items-start mb-auto">
                                                    <div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-2xl px-5 py-2.5">
                                                        <span className="text-[9px] font-black tracking-[0.4em] text-white uppercase italic">Collection 2026</span>
                                                    </div>
                                                    <Zap className="w-8 h-8 text-white/20" />
                                                </div>

                                                <div className="space-y-8">
                                                    <div className="space-y-2">
                                                        <div className="h-1 w-12 bg-brand rounded-full"></div>
                                                        <h2 className="text-5xl font-black text-white leading-none tracking-tighter uppercase italic drop-shadow-2xl">
                                                            {editedName || "PRODUCT"}
                                                        </h2>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-6 border-l-2 border-white/10 pl-6">
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] font-black text-white/30 tracking-[0.2em] uppercase mb-1">Price Point</span>
                                                            <div className="text-5xl font-black text-white tracking-widest leading-none">${editedPrice}</div>
                                                        </div>
                                                        <Award className="w-12 h-12 text-white/10" />
                                                    </div>

                                                    <div className="relative group/btn">
                                                        <div className="absolute -inset-1 bg-white blur opacity-20 group-hover/btn:opacity-40 transition-opacity"></div>
                                                        <div className="relative bg-white text-black font-black py-6 rounded-2xl flex items-center justify-center gap-4 transition-transform active:scale-95 shadow-xl">
                                                            <span className="tracking-[0.3em] uppercase text-[10px]">Ver Detalles</span>
                                                            <ArrowLeft className="w-4 h-4 rotate-180 stroke-[3]" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    {/* STYLE: ESSENTIAL (High-End White) */}
                                    {style === 'minimal' && (
                                        <div className="w-full h-full bg-[#fcfcfc] flex flex-col items-center p-10 text-slate-900">
                                            <div className="w-full text-center space-y-4 mb-8">
                                                <p className="text-[10px] font-black tracking-[0.5em] text-slate-300 uppercase">Curated Style</p>
                                                <h2 className="text-4xl font-light text-slate-900 tracking-tight leading-none px-4 lowercase italic">
                                                    {editedName || "Minimal Object"}
                                                </h2>
                                            </div>

                                            <div className="flex-1 w-full relative group">
                                                <div className="absolute inset-0 bg-slate-100/50 rounded-[3rem] scale-95 opacity-0 group-hover:opacity-100 transition-all duration-700"></div>
                                                <img
                                                    src={product.asset_renderizado_url}
                                                    crossOrigin="anonymous"
                                                    className="w-full h-full object-contain relative z-10 transition-transform duration-700 hover:scale-105"
                                                    alt="Product"
                                                />
                                            </div>

                                            <div className="w-full pt-10 text-center">
                                                <div className="text-6xl font-light text-slate-900 mb-10 tracking-tighter">${editedPrice}</div>
                                                <div className="inline-flex items-center gap-6 group/shop cursor-pointer">
                                                    <span className="h-[1px] w-8 bg-slate-200 group-hover:w-12 transition-all"></span>
                                                    <span className="text-[9px] tracking-[0.4em] font-black uppercase">Purchase</span>
                                                    <span className="h-[1px] w-8 bg-slate-200 group-hover:w-12 transition-all"></span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* STYLE: BOLD (Action Oriented) */}
                                    {style === 'flash' && (
                                        <>
                                            <div className="absolute inset-0 bg-red-600">
                                                <img src={product.asset_renderizado_url} crossOrigin="anonymous" className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-40 scale-125" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/60"></div>
                                                {/* Pattern overlay */}
                                                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(45deg, #000 25%, transparent 25%, transparent 50%, #000 50%, #000 75%, transparent 75%, transparent)', backgroundSize: '40px 40px' }} />
                                            </div>

                                            <div className="relative h-full flex flex-col p-8 italic">
                                                <div className="flex justify-between items-start">
                                                    <div className="bg-yellow-400 text-black font-black text-5xl px-6 py-2 rounded-sm -rotate-3 border-4 border-black shadow-[10px_10px_0_rgba(0,0,0,1)] uppercase leading-none">
                                                        HOT!
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-white font-black text-2xl uppercase leading-none tracking-tighter">LIMITED</div>
                                                        <div className="text-yellow-400 font-black text-4xl uppercase leading-none tracking-tighter">OFFER</div>
                                                    </div>
                                                </div>

                                                <div className="mt-auto space-y-4">
                                                    <div className="bg-white p-8 rounded-[1rem] border-4 border-black shadow-[12px_12px_0_rgba(0,0,0,0.5)]">
                                                        <h2 className="text-4xl font-black text-black leading-[0.9] uppercase mb-4 tracking-tighter border-b-4 border-red-600 pb-2">
                                                            {editedName || "PRODUCT"}
                                                        </h2>
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex flex-col">
                                                                <span className="text-[10px] font-black text-red-600 uppercase mb-1">Special Price</span>
                                                                <div className="text-6xl font-black text-black tracking-tighter leading-none">${editedPrice}</div>
                                                            </div>
                                                            <div className="flex flex-col items-center">
                                                                <span className="text-[10px] font-black text-black/20 uppercase line-through mb-1">${product.precio_original}</span>
                                                                <div className="bg-red-600 text-white px-3 py-1 text-xs font-black rounded-full shadow-lg">-{product.metadata_ia?.flash_sale_discount || "35"}%</div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="bg-yellow-400 text-black font-black py-6 rounded-[1rem] text-center border-4 border-black text-xl tracking-widest shadow-[8px_8px_0_rgba(0,0,0,1)] hover:translate-x-1 hover:-translate-y-1 transition-all active:scale-95 cursor-pointer">
                                                        COMPRAR AHORA
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                    {businessProfile && (
                                        <Watermark
                                            businessName={businessProfile.nombre_negocio}
                                            logoUrl={businessProfile.logo_url}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                        <p className="mt-8 text-gray-400 dark:text-white/20 text-[10px] font-black uppercase tracking-[0.5em]">PREVIEW AD (4:5)</p>
                    </div>

                    {/* Sidebar Controls */}
                    <div className="space-y-8 lg:mt-8">
                        <section className="bg-white dark:bg-[#080808] border border-gray-200 dark:border-white/10 rounded-[3rem] p-10 space-y-8 backdrop-blur-3xl shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-10">
                                <Palette className="w-16 h-16" />
                            </div>

                            <div className="relative space-y-8">
                                <div className="flex items-center gap-3">
                                    <div className="w-1.5 h-6 bg-brand rounded-full"></div>
                                    <h3 className="text-xl font-black tracking-tighter uppercase italic">Configuración</h3>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-white/30 uppercase tracking-[0.3em] px-1">Título del Anuncio</label>
                                        <input
                                            type="text"
                                            value={editedName}
                                            onChange={(e) => setEditedName(e.target.value)}
                                            className="w-full bg-gray-100 dark:bg-white/5 p-6 rounded-[1.5rem] border border-gray-200 dark:border-white/10 text-xl font-black text-foreground focus:outline-none focus:border-brand/50 transition-all placeholder:text-gray-300 dark:text-white/10"
                                            placeholder="Introduce el nombre"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-white/30 uppercase tracking-[0.3em] px-1">Precio Principal</label>
                                        <div className="relative group">
                                            <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-black text-gray-400 dark:text-white/20 group-focus-within:text-green-400 transition-colors">$</span>
                                            <input
                                                type="text"
                                                value={editedPrice}
                                                onChange={(e) => setEditedPrice(e.target.value)}
                                                className="w-full bg-gray-100 dark:bg-white/5 pl-12 pr-6 py-6 rounded-[1.5rem] border border-gray-200 dark:border-white/10 text-4xl font-black text-green-400 focus:outline-none focus:border-green-500/50 transition-all tracking-tighter"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <button
                                onClick={handleDownload}
                                disabled={downloading || saving}
                                className="bg-white text-black font-black py-7 rounded-[2rem] flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 text-[10px] uppercase tracking-[0.2em] shadow-2xl"
                            >
                                {downloading && !saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5 stroke-[3]" />}
                                Descargar JPG
                            </button>
                            <button
                                onClick={handleCopyImage}
                                disabled={downloading || saving}
                                className={`font-black py-7 rounded-[2rem] flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all text-[10px] uppercase tracking-[0.2em] border-2 ${copySuccess ? 'bg-green-600 border-green-500 text-white shadow-[0_0_30px_rgba(22,163,74,0.4)]' : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-foreground hover:bg-gray-100 dark:bg-white/10'
                                    }`}
                            >
                                {copySuccess ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5 stroke-[2]" />}
                                {copySuccess ? '¡COPIADO!' : 'COPIAR ASSET'}
                            </button>
                            <button
                                onClick={handleSaveAsProduct}
                                disabled={downloading || saving}
                                className="col-span-1 sm:col-span-2 marketing-button-primary py-7 text-xl"
                            >
                                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                GUARDAR EN INVENTARIO IA
                            </button>
                        </div>

                        <div className="p-10 bg-brand/5 border border-brand/20 rounded-[3rem] relative overflow-hidden group">
                            <div className="absolute -right-4 -top-4 w-32 h-32 bg-brand/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000" />
                            <div className="relative">
                                <h4 className="text-[10px] font-black text-brand mb-6 flex items-center gap-2 uppercase tracking-[0.3em]"><Zap className="w-4 h-4 fill-brand" /> Studio Intelligence</h4>
                                <p className="text-sm text-brand-100/40 leading-relaxed italic font-medium">
                                    "Los formatos de <strong className="text-white font-black">4:5</strong> tienen un 30% más de tasa de clic en Instagram. El estilo <strong className="text-white font-black italic">Luxe</strong> es ideal para destacar la calidad percibida de tus productos premium."
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function BannerGenerator() {
    return (
        <Suspense fallback={<div className="h-screen bg-background flex items-center justify-center text-foreground"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>}>
            <BannerInner />
        </Suspense>
    );
}
