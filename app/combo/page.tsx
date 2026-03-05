"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, Download, CheckCircle2, Copy } from "lucide-react";
import { toJpeg, toBlob } from "html-to-image";

function ComboInner() {
    const searchParams = useSearchParams();
    const ids = searchParams.get('ids');

    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [customPrice, setCustomPrice] = useState("");
    const canvasRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        async function fetchProducts() {
            try {
                if (!ids) return;
                const idArray = ids.split(',');
                if (idArray.length !== 2) return;

                const { data: prods } = await supabase
                    .from("inventario_ia")
                    .select("*")
                    .in("id", idArray);

                if (prods && prods.length === 2) {
                    setProducts(prods);
                    const getPrice = (p: any) => p.metadata_ia?.flash_sale_active ? p.metadata_ia.flash_sale_price : p.precio_original;
                    setCustomPrice((Number(getPrice(prods[0])) + Number(getPrice(prods[1]))).toString());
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
            alert("Error: " + e.message);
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
                alert("¡Imagen del combo copiada al portapapeles! Lista para pegar.");
            } catch (e: any) {
                alert("Tu navegador no soporta copiado directo de imágenes. Por favor, usa descargar.");
            }
        } catch (e: any) {
            alert("Error: " + e.message);
        } finally {
            setDownloading(false);
        }
    };

    if (loading) return <div className="h-screen bg-black flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    if (products.length !== 2) return <div className="p-10 text-white bg-black h-screen">Invalid combo selection.</div>;

    const p1 = products[0];
    const p2 = products[1];

    return (
        <div className="min-h-screen bg-black text-white p-8 flex flex-col items-center">

            <div className="mb-8 text-center max-w-xl">
                <h1 className="text-3xl font-extrabold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                    Tu Combo Perfecto está Listo
                </h1>
                <p className="text-white/60 mb-6">
                    Mofifica el precio si lo deseas dando clic en él. Descarga la imagen o cópiala al portapapeles para publicarlo instantáneamente.
                </p>
            </div>

            {/* Canvas Container 1080x1080 Aspect Ratio Strict */}
            <div className="w-full max-w-[500px] aspect-square rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(168,85,247,0.2)] border-2 border-purple-500/20 mb-8 relative">

                {/* The element to be screenshotted */}
                <div
                    ref={canvasRef}
                    className="w-full h-full relative flex bg-black"
                >
                    {/* Left Product */}
                    <div className="w-1/2 h-full relative overflow-hidden">
                        <img
                            src={p1.asset_renderizado_url}
                            alt="P1"
                            crossOrigin="anonymous"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent"></div>
                    </div>

                    {/* Right Product */}
                    <div className="w-1/2 h-full relative overflow-hidden border-l-4 border-black">
                        <img
                            src={p2.asset_renderizado_url}
                            alt="P2"
                            crossOrigin="anonymous"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent"></div>
                    </div>

                    {/* Floating Center Content */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">

                        {/* Center Badge PROMO */}
                        <div className="absolute top-[35%] transform -translate-y-1/2 bg-black border-[6px] border-purple-600 px-8 py-3 rounded-full flex flex-col items-center shadow-2xl rotate-[-3deg]">
                            <span className="font-black text-4xl tracking-widest text-white uppercase italic">
                                PROMO
                            </span>
                        </div>

                        {/* Center Badge COMBO */}
                        <div className="absolute top-[45%] transform -translate-y-1/2 bg-purple-600 px-6 py-2 rounded-lg flex flex-col items-center shadow-2xl rotate-[-3deg]">
                            <span className="font-extrabold text-2xl tracking-widest text-white uppercase">
                                COMBO
                            </span>
                        </div>

                        {/* Footer Bottom Pricing */}
                        <div className="absolute bottom-8 w-full flex justify-center items-center gap-4 px-8 pointer-events-auto">
                            <div className="bg-black/80 backdrop-blur-xl px-8 py-4 rounded-3xl border-2 border-white/20 flex flex-col items-center uppercase tracking-wider relative transition-colors hover:border-purple-500">
                                <span className="text-white/60 text-sm font-bold">Lleva Ambos Por:</span>
                                <div className="flex items-center text-5xl font-black text-white">
                                    <span>$</span>
                                    <input
                                        type="number"
                                        value={customPrice}
                                        onChange={(e) => setCustomPrice(e.target.value)}
                                        className="bg-transparent text-white outline-none w-24 text-center placeholder-white/20"
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            <div className="flex gap-4">
                <button
                    onClick={handleCopyImage}
                    disabled={downloading}
                    className="bg-white hover:bg-slate-200 text-black font-bold py-4 px-8 rounded-full text-lg shadow-xl shadow-white/10 transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3 disabled:opacity-50"
                >
                    {downloading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Copy className="w-6 h-6" />}
                    Copiar Imagen
                </button>
                <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-8 rounded-full text-lg shadow-xl shadow-purple-500/20 transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3 disabled:opacity-50"
                >
                    {downloading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Download className="w-6 h-6" />}
                    Descargar JPG
                </button>
            </div>

        </div>
    );
}

export default function ComboGenerator() {
    return (
        <Suspense fallback={<div className="h-screen bg-black flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>}>
            <ComboInner />
        </Suspense>
    );
}
