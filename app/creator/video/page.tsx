"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { Video, Play, Pause, RefreshCcw, Loader2, CheckCircle2, ArrowLeft, Plus, Download } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import Link from "next/link";

import { Watermark } from "@/components/Watermark";

export default function VideoCreator() {
    const router = useRouter();
    const videoRef = useRef<HTMLDivElement>(null);
    const [profile, setProfile] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [inventory, setInventory] = useState<any[]>([]);
    const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isRecording, setIsRecording] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
    const [isStudioMode, setIsStudioMode] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [config, setConfig] = useState({
        music: "Energetic",
        style: "Flash"
    });

    const loadProxiedImage = (src: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
            const img = document.createElement("img");
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = `/api/proxy-image?url=${encodeURIComponent(src)}`;
        });

    const drawImageCover = (
        ctx: CanvasRenderingContext2D,
        img: HTMLImageElement,
        x: number, y: number, w: number, h: number
    ) => {
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const sw = img.naturalWidth * scale;
        const sh = img.naturalHeight * scale;
        ctx.drawImage(img, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh);
    };

    // ctx.roundRect not supported in all browsers — manual fallback
    const fillRoundRect = (
        ctx: CanvasRenderingContext2D,
        x: number, y: number, w: number, h: number, r: number
    ) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.arcTo(x + w, y, x + w, y + r, r);
        ctx.lineTo(x + w, y + h - r);
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        ctx.lineTo(x + r, y + h);
        ctx.arcTo(x, y + h, x, y + h - r, r);
        ctx.lineTo(x, y + r);
        ctx.arcTo(x, y, x + r, y, r);
        ctx.closePath();
        ctx.fill();
    };

    const startRecording = async () => {
        if (!videoRef.current || selectedProducts.length === 0) return;

        setIsRecording(true);
        setExportProgress(0);
        setIsPlaying(false);

        try {
            const W = 1080;
            const H = 1920;
            const captureCanvas = document.createElement("canvas");
            captureCanvas.width = W;
            captureCanvas.height = H;
            const ctx = captureCanvas.getContext("2d");
            if (!ctx) return;

            toast("Cargando imágenes...");

            // Preload all product images through proxy (avoids CORS)
            const productImages: (HTMLImageElement | null)[] = await Promise.all(
                selectedProducts.map(async (prod) => {
                    const url = prod.asset_renderizado_url || prod.imagen_original_url;
                    try { return await loadProxiedImage(url); } catch { return null; }
                })
            );

            let logoImg: HTMLImageElement | null = null;
            if (profile?.logo_url) {
                try { logoImg = await loadProxiedImage(profile.logo_url); } catch { /* ignore */ }
            }

            const slideMs = config.music === "Energetic" ? 2500 : config.music === "Chill" ? 4500 : 3500;
            const closingMs = 2500;
            const productsTotalMs = selectedProducts.length * slideMs;
            const totalMs = productsTotalMs + closingMs;

            const chunks: Blob[] = [];
            const stream = captureCanvas.captureStream(30);
            const mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });

            mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: "video/webm" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `video-ad-${Date.now()}.webm`;
                a.click();
                setIsRecording(false);
                setExportProgress(0);
            };

            mediaRecorder.start();
            const startTime = Date.now();

            const drawClosingSlide = () => {
                // Dark background with brand gradient
                const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
                bgGrad.addColorStop(0, "#0a0a0a");
                bgGrad.addColorStop(1, "#1a0800");
                ctx.fillStyle = bgGrad;
                ctx.fillRect(0, 0, W, H);

                // Subtle brand glow circle behind logo
                const glowGrad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 340);
                glowGrad.addColorStop(0, "rgba(255,77,0,0.18)");
                glowGrad.addColorStop(1, "rgba(255,77,0,0)");
                ctx.fillStyle = glowGrad;
                ctx.fillRect(0, 0, W, H);

                // Logo centered (large circle)
                if (logoImg && logoImg.naturalWidth > 0) {
                    const r = 160;
                    const cx = W / 2;
                    const cy = H / 2 - 80;
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, 0, Math.PI * 2);
                    ctx.strokeStyle = "rgba(255,77,0,0.6)";
                    ctx.lineWidth = 8;
                    ctx.stroke();
                    ctx.clip();
                    ctx.drawImage(logoImg, cx - r, cy - r, r * 2, r * 2);
                    ctx.restore();
                }

                // Business name
                const bizName = (profile?.nombre_negocio || "").toUpperCase();
                ctx.save();
                ctx.font = "900 88px Arial, sans-serif";
                ctx.fillStyle = "#ffffff";
                ctx.textAlign = "center";
                ctx.shadowColor = "rgba(255,77,0,0.5)";
                ctx.shadowBlur = 30;
                ctx.fillText(bizName, W / 2, H / 2 + 140);
                ctx.restore();

                // Farewell line
                const farewell = "¡VISÍTANOS Y ENCUENTRA TU FAVORITO!";
                ctx.save();
                ctx.font = "bold 48px Arial, sans-serif";
                ctx.fillStyle = "#FF4D00";
                ctx.textAlign = "center";
                ctx.shadowColor = "rgba(0,0,0,0.8)";
                ctx.shadowBlur = 10;
                ctx.fillText(farewell, W / 2, H / 2 + 240);
                ctx.restore();

                // WhatsApp hint if available
                if (profile?.whatsapp_contacto) {
                    ctx.save();
                    ctx.font = "bold 44px Arial, sans-serif";
                    ctx.fillStyle = "rgba(255,255,255,0.5)";
                    ctx.textAlign = "center";
                    ctx.fillText(`WhatsApp: ${profile.whatsapp_contacto}`, W / 2, H / 2 + 330);
                    ctx.restore();
                }
            };

            let lastSlideIdx = -1;
            let frameCount = 0;
            const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

            const intervalId = setInterval(() => {
                try {
                    const elapsed = Date.now() - startTime;

                    if (frameCount % 10 === 0) {
                        setExportProgress(Math.min((elapsed / totalMs) * 100, 100));
                    }
                    frameCount++;

                    if (elapsed >= totalMs) {
                        clearInterval(intervalId);
                        mediaRecorder.stop();
                        return;
                    }

                    // Closing slide
                    if (elapsed >= productsTotalMs) {
                        drawClosingSlide();
                        return;
                    }

                    const slideIdx = Math.min(Math.floor(elapsed / slideMs), selectedProducts.length - 1);
                    if (slideIdx !== lastSlideIdx) {
                        lastSlideIdx = slideIdx;
                        setCurrentSlide(slideIdx);
                    }

                    const prod = selectedProducts[slideIdx];
                    const img = productImages[slideIdx];
                    const slideElapsed = elapsed - slideIdx * slideMs; // ms into this slide
                    const t = slideElapsed / slideMs;                  // 0..1 progress

                    // Global fade in (first 250ms) + fade out (last 300ms)
                    const fadeInA  = easeOut(slideElapsed / 250);
                    const fadeOutA = slideElapsed >= slideMs - 300 ? easeOut((slideMs - slideElapsed) / 300) : 1;
                    const globalA  = Math.min(fadeInA, fadeOutA);

                    // ── Background
                    ctx.fillStyle = "#000000";
                    ctx.fillRect(0, 0, W, H);

                    // ── Product image — Ken Burns (zooms out slowly over slide)
                    if (img && img.naturalWidth > 0) {
                        const baseScale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
                        const kbScale   = baseScale * (1 + 0.06 * (1 - t));
                        const sw = img.naturalWidth  * kbScale;
                        const sh = img.naturalHeight * kbScale;
                        ctx.save();
                        ctx.globalAlpha = globalA;
                        ctx.drawImage(img, (W - sw) / 2, (H - sh) / 2, sw, sh);
                        ctx.restore();
                    }

                    // ── Gradient overlay (always full alpha)
                    const grad = ctx.createLinearGradient(0, H * 0.35, 0, H);
                    grad.addColorStop(0, "rgba(0,0,0,0)");
                    grad.addColorStop(1, "rgba(0,0,0,0.88)");
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, W, H);

                    // ── Product name — slides up from 250px below (0ms delay, 600ms)
                    const nombre = (prod.metadata_ia?.nombre_producto || "").toUpperCase();
                    if (nombre) {
                        const nameP   = easeOut(slideElapsed / 600);
                        const nameOff = (1 - nameP) * 250;
                        ctx.save();
                        ctx.globalAlpha = globalA * nameP;
                        ctx.font = "900 72px Arial, sans-serif";
                        const nw = ctx.measureText(nombre).width;
                        ctx.translate(108, H - 560 + nameOff);
                        ctx.transform(1, 0, -0.21, 1, 0, 0);
                        ctx.fillStyle = "#FF4D00";
                        fillRoundRect(ctx, -20, -68, nw + 40, 92, 18);
                        ctx.fillStyle = "#ffffff";
                        ctx.fillText(nombre, 0, 0);
                        ctx.restore();
                    }

                    // ── Price — slides up (150ms delay, 600ms)
                    const priceP   = easeOut(Math.max(slideElapsed - 150, 0) / 600);
                    const priceOff = (1 - priceP) * 250;
                    const precio   = `$${prod.precio_original}`;
                    ctx.save();
                    ctx.globalAlpha = globalA * priceP;
                    ctx.font = "900 128px Arial, sans-serif";
                    const pw = ctx.measureText(precio).width;
                    ctx.translate(108, H - 420 + priceOff);
                    ctx.transform(1, 0, -0.21, 1, 0, 0);
                    ctx.fillStyle = "#ffffff";
                    fillRoundRect(ctx, -20, -110, pw + 40, 140, 18);
                    ctx.fillStyle = "#000000";
                    ctx.fillText(precio, 0, 0);
                    ctx.restore();

                    // ── Copy text — fades in (300ms delay, 400ms)
                    const copyA  = easeOut(Math.max(slideElapsed - 300, 0) / 400);
                    const copy   = (prod.copy_generado || "Consíguelo ahora en nuestra tienda.").toUpperCase();
                    ctx.save();
                    ctx.globalAlpha = globalA * copyA;
                    ctx.font = "bold 46px Arial, sans-serif";
                    ctx.fillStyle = "#ffffff";
                    ctx.shadowColor = "rgba(0,0,0,0.9)";
                    ctx.shadowBlur = 14;
                    const maxW = W - 216;
                    const words = copy.split(" ");
                    let line = "";
                    let lineY = H - 260;
                    for (const word of words) {
                        const test = line + word + " ";
                        if (ctx.measureText(test).width > maxW && line) {
                            ctx.fillText(line.trim(), 108, lineY);
                            line = word + " ";
                            lineY += 58;
                        } else { line = test; }
                    }
                    if (line.trim()) ctx.fillText(line.trim(), 108, lineY);
                    ctx.restore();

                    // ── Logo (top-left) — fades in over 300ms
                    if (logoImg && logoImg.naturalWidth > 0) {
                        const logoA = easeOut(slideElapsed / 300);
                        ctx.save();
                        ctx.globalAlpha = logoA;
                        ctx.beginPath();
                        ctx.arc(108 + 44, 108 + 44, 44, 0, Math.PI * 2);
                        ctx.clip();
                        ctx.drawImage(logoImg, 108, 108, 88, 88);
                        ctx.restore();
                    }

                    // ── Progress bar
                    const barPct = slideElapsed / slideMs;
                    ctx.fillStyle = "rgba(255,255,255,0.25)";
                    ctx.fillRect(108, H - 90, W - 216, 8);
                    ctx.fillStyle = "#FF4D00";
                    ctx.fillRect(108, H - 90, (W - 216) * barPct, 8);

                } catch (frameErr) {
                    console.error("renderFrame error:", frameErr);
                    clearInterval(intervalId);
                    try { mediaRecorder.stop(); } catch { /* ignore */ }
                    setIsRecording(false);
                    setExportProgress(0);
                    toast.error("Error al renderizar frame. Intenta de nuevo.");
                }
            }, 1000 / 30); // 30 fps
            toast.success("Generando video de alta calidad...");

        } catch (err) {
            console.error(err);
            setIsRecording(false);
            toast.error("Error al exportar video.");
        }
    };

    const stopRecordingManually = () => {
        // En este modo no es tan necesario, pero mantenemos por si acaso
        setIsRecording(false);
        setExportProgress(0);
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        let timer: any;
        const speed = config.music === "Energetic" ? 2500 : config.music === "Chill" ? 4500 : 3500;
        if (isPlaying && selectedProducts.length > 0) {
            timer = setInterval(() => {
                setCurrentSlide((prev) => (prev + 1) % selectedProducts.length);
            }, speed);
        }
        return () => clearInterval(timer);
    }, [isPlaying, selectedProducts, config.music]);

    const loadData = async () => {
        try {
            // Set a timeout to prevent infinite loading
            const timeout = setTimeout(() => setLoading(false), 8000);

            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (!session || sessionError) {
                console.warn("No session found for video creator");
                router.push("/login");
                setLoading(false);
                clearTimeout(timeout);
                return;
            }

            // Fetch profile and inventory in parallel for speed
            setUser(session.user);
            const { data: profRows, error: profError } = await supabase.from("perfiles_negocio").select("*").eq("owner_id", session.user.id).order("created_at", { ascending: true }).limit(1);
            if (profError) throw profError;
            const profData = profRows?.[0] || null;

            if (profData) {
                setProfile(profData);
                const invRes = await supabase
                    .from("inventario_ia")
                    .select("*")
                    .eq("negocio_id", profData.id)
                    .order('created_at', { ascending: false });

                if (invRes.data) {
                    setInventory(invRes.data);
                    if (invRes.data.length >= 3 && selectedProducts.length === 0) {
                        setSelectedProducts(invRes.data.slice(0, 3));
                    }
                }
            } else {
                router.push("/dashboard");
            }

            clearTimeout(timeout);
        } catch (error) {
            console.error("Critical error in loadData:", error);
            router.push("/dashboard");
        } finally {
            setLoading(false);
        }
    };

    const toggleProduct = (prod: any) => {
        if (selectedProducts.find(p => p.id === prod.id)) {
            setSelectedProducts(selectedProducts.filter(p => p.id !== prod.id));
        } else {
            if (selectedProducts.length >= 5) {
                toast.error("Máximo 5 productos");
                return;
            }
            setSelectedProducts([...selectedProducts, prod]);
        }
    };

    if (loading) return <div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;

    return (
        <div className={`min-h-screen bg-background text-foreground flex flex-col md:flex-row font-sans transition-all ${isStudioMode ? 'cursor-none' : ''}`}>
            {!isStudioMode && <Sidebar profile={profile} user={user} />}

            <main className={`flex-1 p-4 md:p-12 overflow-y-auto mb-20 md:mb-0 transition-all ${isStudioMode ? 'flex items-center justify-center p-0' : ''}`}>
                <div className={`max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 ${isStudioMode ? 'lg:grid-cols-1 max-w-none w-full' : ''}`}>

                    {/* LEFT: Selection & Info */}
                    {!isStudioMode && (
                        <div className="space-y-8">
                            <div>
                                <Link href="/inventory" className="text-gray-500 dark:text-white/40 hover:text-gray-900 dark:hover:text-white flex items-center gap-2 text-xs font-bold mb-4">
                                    <ArrowLeft className="w-4 h-4" /> VOLVER
                                </Link>
                                <h1 className="text-4xl font-black italic tracking-tighter">VIDEO ADS IA</h1>
                                <p className="text-gray-500 dark:text-white/40 mt-2 font-medium">Selecciona hasta 5 productos para generar un video automático.</p>
                            </div>
                            {/* ... more content ... */}

                            <div className="grid grid-cols-3 gap-2">
                                {inventory.map(prod => {
                                    const isSelected = selectedProducts.find(p => p.id === prod.id);
                                    return (
                                        <button
                                            key={prod.id}
                                            onClick={() => toggleProduct(prod)}
                                            className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all ${isSelected ? 'border-brand scale-95 shadow-xl shadow-brand/40' : 'border-white/5 opacity-40 hover:opacity-100'}`}
                                        >
                                            <Image src={prod.imagen_original_url} alt={prod.metadata_ia?.nombre_producto || "Producto"} fill className="object-cover" sizes="120px" />
                                            {isSelected && (
                                                <div className="absolute top-2 right-2 bg-brand rounded-full p-1 shadow-lg">
                                                    <CheckCircle2 className="w-3 h-3 text-white" />
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {!isStudioMode && (
                                <div className="premium-card p-6 space-y-4">
                                    <h3 className="font-black uppercase italic text-xs tracking-widest flex items-center gap-2"><Plus className="w-4 h-4 text-brand" /> Configuración</h3>
                                    <div className="flex gap-4">
                                        <button
                                            onClick={() => setConfig({ ...config, music: config.music === "Energetic" ? "Chill" : "Energetic" })}
                                            className={`flex-1 border py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${config.music === "Energetic" ? "bg-brand border-brand text-white shadow-lg shadow-brand/20" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-400 dark:text-white/40"}`}
                                        >
                                            Música: {config.music}
                                        </button>
                                        <button
                                            onClick={() => setConfig({ ...config, style: config.style === "Flash" ? "Smooth" : "Flash" })}
                                            className={`flex-1 border py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${config.style === "Flash" ? "bg-brand border-brand text-white shadow-lg shadow-brand/20" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-400 dark:text-white/40"}`}
                                        >
                                            Estilo: {config.style}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* RIGHT: Video Player */}
                    <div className="flex flex-col items-center">
                        <div ref={videoRef} className="w-full max-w-[340px] aspect-[9/16] bg-black rounded-[3rem] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-[12px] border-white/5 relative">
                            {selectedProducts.length > 0 ? (
                                <>
                                    <div className="absolute inset-0 transition-all duration-700 ease-in-out">
                                        <Image
                                            key={selectedProducts[currentSlide]?.id}
                                            src={selectedProducts[currentSlide]?.asset_renderizado_url || selectedProducts[currentSlide]?.imagen_original_url}
                                            alt={selectedProducts[currentSlide]?.metadata_ia?.nombre_producto || "Producto"}
                                            fill
                                            className="object-cover animate-in fade-in zoom-in duration-1000"
                                            sizes="340px"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                                    </div>

                                    {/* Text Overlays */}
                                    <div className="absolute inset-0 p-8 flex flex-col justify-end pointer-events-none">
                                        <div key={`text-${currentSlide}`} className="space-y-4 animate-in slide-in-from-bottom-8 duration-500">
                                            <div className="bg-brand text-white font-black text-2xl px-4 py-2 inline-block rounded-xl shadow-2xl skew-x-[-12deg]">
                                                {selectedProducts[currentSlide]?.metadata_ia?.nombre_producto?.toUpperCase()}
                                            </div>
                                            <div className="bg-white text-black font-black text-5xl px-4 py-2 inline-block rounded-xl shadow-2xl skew-x-[-12deg]">
                                                ${selectedProducts[currentSlide]?.precio_original}
                                            </div>
                                            <p className="text-white text-sm font-bold drop-shadow-lg leading-tight line-clamp-2 uppercase italic tracking-tighter">
                                                {selectedProducts[currentSlide]?.copy_generado || "Consíguelo ahora en nuestra tienda."}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Brand Logo Overlay */}
                                    {profile?.logo_url && (
                                        <div className="absolute top-6 left-6 w-12 h-12 rounded-full overflow-hidden border-2 border-white/20 shadow-2xl z-20 shadow-black">
                                            <Image src={profile.logo_url} alt="Logo" fill className="object-cover" sizes="48px" />
                                        </div>
                                    )}

                                    {/* Bottom Progress */}
                                    <div className="absolute bottom-4 left-6 right-6 h-1 bg-white/20 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-brand shadow-[0_0_10px_rgba(255,77,0,1)] transition-all duration-3000 ease-linear"
                                            style={{ width: isPlaying ? '100%' : '0%' }}
                                        />
                                    </div>
                                    {profile && (
                                        <Watermark
                                            businessName={profile.nombre_negocio}
                                            logoUrl={profile.logo_url}
                                        />
                                    )}
                                </>
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center text-white/20">
                                    <Video className="w-16 h-16 mb-4" />
                                    <p className="font-bold uppercase tracking-widest text-[10px]">Selecciona productos para previsualizar</p>
                                </div>
                            )}

                            {/* Player Controls Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/20 group">
                                <button
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className="w-20 h-20 bg-white text-black rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-2xl"
                                >
                                    {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 fill-current translate-x-1" />}
                                </button>
                            </div>
                        </div>

                        <div className="mt-8 space-y-4 w-full max-w-[340px]">
                            <button
                                onClick={isRecording ? stopRecordingManually : startRecording}
                                disabled={selectedProducts.length === 0}
                                className={`relative w-full font-black py-5 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl overflow-hidden active:scale-95 ${isRecording
                                    ? "bg-brand/10 text-brand border border-brand/20"
                                    : "bg-brand text-white hover:brightness-110 shadow-brand/20"
                                    }`}
                            >
                                {isRecording && (
                                    <div
                                        className="absolute inset-y-0 left-0 bg-brand/20 transition-all duration-300 ease-linear"
                                        style={{ width: `${exportProgress}%` }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-2">
                                    {isRecording ? (
                                        <> <Loader2 className="w-5 h-5 animate-spin" /> GENERANDO: {Math.round(exportProgress)}%</>
                                    ) : (
                                        <> <Download className="w-5 h-5" /> EXPORTAR VIDEO ALTA CALIDAD</>
                                    )}
                                </span>
                            </button>
                            <p className="text-[10px] text-center text-gray-400 dark:text-white/30 font-bold uppercase tracking-[0.2em] leading-relaxed">
                                Sin capturas de pantalla. Proceso 100% automático <br /> y en alta resolución.
                            </p>
                        </div>
                    </div>
                </div>
            </main>
            <MobileNavbar />
        </div>
    );
}
