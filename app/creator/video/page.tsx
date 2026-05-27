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
import { toCanvas } from "html-to-image";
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

    const startRecording = async () => {
        if (!videoRef.current || selectedProducts.length === 0) return;

        setIsRecording(true);
        setExportProgress(0);
        setCurrentSlide(0);
        setIsPlaying(true);

        try {
            // 1. Crear canvas de captura oculto
            const captureCanvas = document.createElement("canvas");
            const ctx = captureCanvas.getContext("2d");
            if (!ctx) return;

            // Medidas del video vertical
            captureCanvas.width = 1080;
            captureCanvas.height = 1920;

            const chunks: Blob[] = [];
            const stream = captureCanvas.captureStream(30); // 30 FPS
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'video/webm;codecs=vp9'
            });

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `video-ad-${Date.now()}.webm`;
                a.click();
                setIsRecording(false);
                setExportProgress(0);
                setIsPlaying(false);
            };

            mediaRecorder.start();

            // 2. Loop de captura fotograma por fotograma
            const totalDuration = selectedProducts.length * 3000;
            const startTime = Date.now();

            const captureFrame = async () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min((elapsed / totalDuration) * 100, 100);
                setExportProgress(progress);

                if (elapsed >= totalDuration) {
                    mediaRecorder.stop();
                    return;
                }

                // Capturar el elemento HTML y dibujarlo en el canvas
                const frameCanvas = await toCanvas(videoRef.current!, {
                    width: 340, // Match viewport width for better scaling
                    height: 604,
                    style: { transform: 'scale(1)', transformOrigin: 'top left' }
                });

                ctx.clearRect(0, 0, captureCanvas.width, captureCanvas.height);
                ctx.drawImage(frameCanvas, 0, 0, captureCanvas.width, captureCanvas.height);

                requestAnimationFrame(captureFrame);
            };

            captureFrame();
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
                                            src={selectedProducts[currentSlide]?.imagen_original_url}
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
