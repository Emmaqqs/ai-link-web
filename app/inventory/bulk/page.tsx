"use client";

import { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import {
    Upload, Sparkles, Loader2, CheckCircle, X,
    ArrowRight, LayoutGrid, AlertCircle, PackagePlus
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { aiService } from "@/lib/services/ai";
import { inventoryService } from "@/lib/services/inventory";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { toast } from "sonner";

interface QueuedProduct {
    file: File;
    preview: string;
    status: 'pending' | 'processing' | 'completed' | 'error';
    error?: string;
    result?: any;
}

export default function BulkUpload() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [queue, setQueue] = useState<QueuedProduct[]>([]);
    const [isProcessingAll, setIsProcessingAll] = useState(false);
    const [globalPrice, setGlobalPrice] = useState("");

    useEffect(() => {
        checkUser();
    }, []);

    const checkUser = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            router.push("/login");
            return;
        }
        setUser(session.user);
        const { data } = await supabase
            .from("perfiles_negocio")
            .select("*")
            .eq("owner_id", session.user.id)
            .single();
        if (data) setProfile(data);
        setLoadingInitial(false);
    };

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const newItems: QueuedProduct[] = acceptedFiles.map(file => ({
            file,
            preview: URL.createObjectURL(file),
            status: 'pending'
        }));
        setQueue(prev => [...prev, ...newItems]);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] }
    });

    const removeItem = (index: number) => {
        setQueue(prev => prev.filter((_, i) => i !== index));
    };

    const processItem = async (index: number) => {
        const item = queue[index];
        if (item.status === 'completed' || item.status === 'processing') return;

        setQueue(prev => {
            const next = [...prev];
            next[index].status = 'processing';
            return next;
        });

        try {
            // 1. Upload
            const fileExt = item.file.name.split(".").pop();
            const fileName = `bulk_${Date.now()}_${index}.${fileExt}`;
            const filePath = `mvp/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("products")
                .upload(filePath, item.file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from("products")
                .getPublicUrl(filePath);

            // 2. Analyze
            const analysis = await aiService.analyzeProduct({
                imageUrl: publicUrl,
                price: globalPrice || "0",
                productName: "",
                productDescription: "",
                businessContext: {
                    name: profile.nombre_negocio,
                    location: profile.ubicacion,
                    aiContext: profile.contexto_ia
                }
            });

            // 3. Save
            const res = await inventoryService.createProduct({
                negocio_id: profile.id,
                imagen_original_url: publicUrl,
                precio_original: parseFloat(globalPrice.replace(/[^0-9.-]+/g, "")) || 0,
                copy_generado: analysis.description,
                asset_renderizado_url: analysis.cloudinaryUrl,
                landing_page_slug: Math.random().toString(36).substring(2, 8),
                metadata_ia: {
                    nombre_producto: analysis.inferredName || 'Producto masivo',
                    brand_color: analysis.colorHex
                },
                estado: 'completado'
            });

            setQueue(prev => {
                const next = [...prev];
                next[index].status = 'completed';
                next[index].result = res;
                return next;
            });
        } catch (err: any) {
            setQueue(prev => {
                const next = [...prev];
                next[index].status = 'error';
                next[index].error = err.message;
                return next;
            });
        }
    };

    const processAll = async () => {
        if (!globalPrice) {
            toast.error("Por favor ingresa un precio base para los productos.");
            return;
        }
        setIsProcessingAll(true);
        for (let i = 0; i < queue.length; i++) {
            if (queue[i].status === 'pending' || queue[i].status === 'error') {
                await processItem(i);
            }
        }
        setIsProcessingAll(false);
        toast.success("Procesamiento masivo finalizado.");
    };

    if (loadingInitial) return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-brand" /></div>;

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
            <Sidebar profile={profile} user={user} />
            <main className="flex-1 p-6 md:p-12 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    <header className="mb-12">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-4">
                            <PackagePlus className="w-3 h-3" /> Modo Industrial
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black tracking-tighter italic uppercase">Carga <span className="text-brand">Masiva IA</span></h1>
                        <p className="text-gray-500 dark:text-white/55 mt-4 max-w-xl">Sube decenas de productos a la vez. Nuestra IA procesará cada uno, quitará el fondo, generará el copy y creará la landing page automáticamente.</p>
                    </header>

                    <div className="grid lg:grid-cols-3 gap-8">
                        {/* Dropzone & Config */}
                        <div className="lg:col-span-1 space-y-6">
                            <div
                                {...getRootProps()}
                                className={`border-2 border-dashed rounded-[2.5rem] p-12 text-center transition-all cursor-pointer ${isDragActive ? 'border-brand bg-brand/5' : 'border-gray-200 dark:border-white/10 hover:border-gray-200 dark:border-white/15'}`}
                            >
                                <input {...getInputProps()} />
                                <Upload className="w-12 h-12 text-gray-400 dark:text-white/35 mx-auto mb-4" />
                                <p className="font-bold uppercase italic tracking-tighter">Arrastra tus fotos</p>
                                <p className="text-xs text-gray-500 dark:text-white/45 mt-2">Soporta JPG, PNG y WEBP</p>
                            </div>

                            <div className="premium-card p-8 space-y-6 rounded-[2rem]">
                                <div>
                                    <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-3 block">Precio Base para todos</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-white/45 font-bold">$</span>
                                        <input
                                            type="text"
                                            value={globalPrice}
                                            onChange={(e) => setGlobalPrice(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-4 pl-10 pr-4 text-foreground font-bold outline-none focus:border-brand/50 transition-all font-mono"
                                        />
                                    </div>
                                </div>

                                <button
                                    onClick={processAll}
                                    disabled={isProcessingAll || queue.length === 0}
                                    className="marketing-button-primary w-full py-5"
                                >
                                    {isProcessingAll ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                    PROCESAR {queue.length} PRODUCTOS
                                </button>

                                {queue.filter(i => i.status === 'completed').length > 0 && (
                                    <button
                                        onClick={() => router.push("/inventory")}
                                        className="marketing-button-secondary w-full py-5"
                                    >
                                        VER INVENTARIO
                                        <ArrowRight className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Queue List */}
                        <div className="lg:col-span-2">
                            <div className="space-y-4">
                                {queue.length === 0 ? (
                                    <div className="h-64 rounded-[2.5rem] border border-gray-100 dark:border-white/5  dark:bg-white/[0.02] flex flex-col items-center justify-center text-gray-400 dark:text-white/25 italic">
                                        <LayoutGrid className="w-12 h-12 mb-4" />
                                        <p>La cola de carga está vacía</p>
                                    </div>
                                ) : (
                                    queue.map((item, i) => (
                                        <motion.div
                                            key={i}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="premium-card p-4 flex items-center gap-6 group rounded-3xl"
                                        >
                                            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-black shrink-0">
                                                <img src={item.preview} className="w-full h-full object-cover" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold text-sm truncate">{item.file.name}</p>
                                                <div className="flex items-center gap-2 mt-2">
                                                    {item.status === 'pending' && <span className="text-[10px] bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/55 px-2 py-1 rounded-md uppercase font-bold tracking-widest">En espera</span>}
                                                    {item.status === 'processing' && <span className="text-[10px] bg-brand/20 text-brand px-2 py-1 rounded-md uppercase font-bold tracking-widest flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Analizando...</span>}
                                                    {item.status === 'completed' && <span className="text-[10px] bg-success/20 text-success px-2 py-1 rounded-md uppercase font-bold tracking-widest flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Listado</span>}
                                                    {item.status === 'error' && <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-1 rounded-md uppercase font-bold tracking-widest flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Error</span>}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => removeItem(i)}
                                                className="p-3 text-gray-400 dark:text-white/35 hover:text-red-500 transition-colors"
                                            >
                                                <X className="w-5 h-5" />
                                            </button>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
