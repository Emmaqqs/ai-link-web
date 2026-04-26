"use client";

import { useState, useEffect, useRef } from "react";
import {
    Upload, Sparkles, Image as ImageIcon, Loader2, ArrowRight,
    LayoutDashboard, History as HistoryIcon, LogOut, Link as LinkIcon,
    ExternalLink, Briefcase, MousePointerClick, Check, Edit3,
    PackageSearch, BarChart, Package, Settings as SettingsIcon, HelpCircle
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useInventory } from "@/hooks/useInventory";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallerySkeleton } from "@/components/ProductGallerySkeleton";
import { Product, inventoryService } from "@/lib/services/inventory";
import { aiService } from "@/lib/services/ai";
import { InfoBox } from "@/components/ui/InfoBox";
import { PriceInput } from "@/components/ui/PriceInput";
import { Sidebar } from "@/components/Sidebar";
import { GuidedTour, GuidedTourRef, CREATE_TOUR_STEPS } from "@/components/GuidedTour";

function sanitizeStoreUsername(value: string) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 24);
}

export default function Dashboard() {
    const router = useRouter();
    const tourRef = useRef<GuidedTourRef>(null);
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);

    // App state
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [price, setPrice] = useState("");
    const [productName, setProductName] = useState("");
    const [productDescription, setProductDescription] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);

    const {
        history,
        loading: loadingHistory,
        fetchHistory,
        addProduct,
        updateProductOptimistic
    } = useInventory(profile?.id);

    // Onboarding state
    const [businessName, setBusinessName] = useState("");
    const [whatsapp, setWhatsapp] = useState("");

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
        await loadProfile(session.user.id);
    };

    const loadProfile = async (userId: string) => {
        try {
            const { data, error } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .single();

            if (data) {
                setProfile(data);
                // History is now loaded via the useEffect and fetchHistory in the hook
            }
        } catch (err: any) {
            console.error("No profile yet", err);
        } finally {
            setLoadingInitial(false);
        }
    };

    useEffect(() => {
        if (profile?.id) {
            fetchHistory();
        }
    }, [profile?.id, fetchHistory]);

    const handleCreateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoadingInitial(true);
        try {
            const base = sanitizeStoreUsername(businessName) || "tienda";
            const uniqueSuffix = Math.random().toString(36).substring(2, 6);
            const { data, error } = await supabase
                .from("perfiles_negocio")
                .insert([{
                    owner_id: user.id,
                    nombre_negocio: businessName,
                    whatsapp_contacto: whatsapp,
                    store_username: `${base}_${uniqueSuffix}`,
                }])
                .select()
                .single();

            if (error) throw error;
            setProfile(data);
            toast.success("Perfil creado exitosamente");
        } catch (err: any) {
            toast.error("Error al crear perfil: " + err.message);
        } finally {
            setLoadingInitial(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setPreview(URL.createObjectURL(selectedFile));
            setResult(null);
        }
    };

    const handleGenerate = async () => {
        if (!file) {
            toast.warning("Por favor, sube una imagen espectacular de tu producto.");
            return;
        }
        if (!price) {
            toast.warning("Por favor, ingresa el precio de venta.");
            return;
        }
        setLoading(true);

        try {
            // 1. Upload to Supabase Storage
            const fileExt = file.name.split(".").pop();
            const fileName = `producto_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
            const filePath = `mvp/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("products")
                .upload(filePath, file, { cacheControl: "3600", upsert: false });

            if (uploadError) throw new Error("Error subiendo foto: " + uploadError.message);

            const { data: publicData } = supabase.storage
                .from("products")
                .getPublicUrl(filePath);

            const publicUrl = publicData.publicUrl;

            // 2. Call AI Service
            const analysis = await aiService.analyzeProduct({
                imageUrl: publicUrl,
                price,
                productName,
                productDescription,
                businessContext: {
                    name: profile.nombre_negocio,
                    location: profile.ubicacion,
                    aiContext: profile.contexto_ia
                }
            });

            // Use user-provided info if given, otherwise take AI-generated info
            const finalDescription = productDescription.trim() || analysis.description;
            const finalProductName = productName.trim() || analysis.inferredName || 'Producto';
            const randomSlug = Math.random().toString(36).substring(2, 8);

            // 3. Save to the Database via Service
            const insertData = await inventoryService.createProduct({
                negocio_id: profile.id,
                imagen_original_url: publicUrl,
                precio_original: parseFloat(price.replace(/[^0-9.-]+/g, "")),
                copy_generado: finalDescription,
                asset_renderizado_url: analysis.cloudinaryUrl,
                landing_page_slug: randomSlug,
                metadata_ia: {
                    nombre_producto: finalProductName,
                    brand_color: analysis.colorHex
                },
                estado: 'completado'
            });
            // Add to product history immediately
            addProduct(insertData);
            toast.success("¡Producto generado con éxito!");

            // Pre-populate edit fields so description/price are visible immediately
            setEditDescription(finalDescription);
            setEditPrice(price);
            setResult(insertData);
        } catch (err: any) {
            toast.error("Error al generar: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const [isEditing, setIsEditing] = useState(false);
    const [editPrice, setEditPrice] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const handleSaveEdit = async () => {
        if (!result) return;
        setIsSaving(true);
        try {
            // Execute optimistic update
            const updatedData = await updateProductOptimistic(result.id, {
                precio_original: parseFloat(editPrice.replace(/[^0-9.-]+/g, "")),
                copy_generado: editDescription
            });

            // Update local state visually
            setResult(updatedData);
            toast.success("Cambios guardados");
            setIsEditing(false);
        } catch (err: any) {
            toast.error("Error al actualizar: " + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    }

    // ONBOARDING VIEW
    if (user && !profile) {
        return (
            <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center relative overflow-hidden px-4">
                <div className="absolute inset-0 pointer-events-none z-0">
                    <div className="absolute top-[30%] left-[20%] w-[30%] h-[30%] rounded-full bg-brand/10 blur-[120px]" />
                </div>

                <div className="relative z-10 w-full max-w-md p-8 bg-white/[0.02] border border-white/10 rounded-3xl backdrop-blur-md shadow-2xl">
                    <div className="text-center mb-8">
                        <div className="inline-flex w-16 h-16 rounded-3xl bg-white/5 items-center justify-center mb-6">
                            <Briefcase className="w-8 h-8 text-white/80" />
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight mb-2">¡Bienvenido! 🎉</h2>
                        <p className="text-white/50 text-sm">Cuéntanos sobre tu negocio para personalizar todo a tu medida.</p>
                    </div>
                    <form onSubmit={handleCreateProfile} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-white/60 mb-2">¿Cómo se llama tu negocio?</label>
                            <input
                                type="text"
                                required
                                value={businessName}
                                onChange={(e) => setBusinessName(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-4 text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all font-bold"
                                placeholder="Ej. Tienda Nexus"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-white/60 mb-2">Tu número de WhatsApp (con código de país)</label>
                            <input
                                type="text"
                                required
                                value={whatsapp}
                                onChange={(e) => setWhatsapp(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-4 text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all font-bold"
                                placeholder="5500000000"
                            />
                        </div>

                        <button
                            type="submit"
                            className="marketing-button-primary w-full py-4 text-xl"
                        >
                            ¡EMPEZAR!
                            <ArrowRight className="w-6 h-6" />
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    // MAIN DASHBOARD VIEW
    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            <GuidedTour ref={tourRef} steps={CREATE_TOUR_STEPS} storageKey="ailink_create_tour_done" />
            <Sidebar profile={profile} user={user} />

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto relative pb-24 md:pb-8">
                <div className="absolute top-[-20%] left-[10%] w-[60%] h-[60%] rounded-full bg-brand/5 blur-[150px] pointer-events-none" />

                <div className="p-6 md:p-12 max-w-6xl mx-auto space-y-8 md:space-y-12 relative z-10">

                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 mb-16">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand/10 border border-brand/20 text-xs font-bold text-brand mb-2">
                                <Sparkles className="w-3 h-3" /> Crear producto nuevo
                            </div>
                            <h1 className="text-4xl md:text-5xl font-black tracking-tighter italic uppercase">Sube una foto, <span className="text-brand">vende más</span></h1>
                            <p className="text-white/40 font-medium max-w-lg">Toma una foto de tu producto y nosotros creamos todo: el anuncio, la página web y el link para que tus clientes te contacten por WhatsApp.</p>
                        </div>
                        <button
                            onClick={() => tourRef.current?.startTour()}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all text-sm font-medium group"
                            title="Ver tutorial"
                        >
                            <HelpCircle className="w-5 h-5 text-brand group-hover:scale-110 transition-transform" />
                            <span className="hidden sm:inline">¿Cómo funciona?</span>
                        </button>
                    </header>

                    {/* Simple Workflow Guide */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                        {[
                            { step: "01", title: "📸 Sube una Foto", desc: "Una foto de tu producto. No necesita ser profesional." },
                            { step: "02", title: "🤖 La IA trabaja", desc: "Creamos tu anuncio y tu página web automáticamente." },
                            { step: "03", title: "🚀 ¡Listo para vender!", desc: "Comparte tu link en WhatsApp o redes sociales." }
                        ].map((s, i) => (
                            <div key={i} className="premium-card p-8 rounded-[2rem] border-white/5 relative overflow-hidden group">
                                <div className="absolute -right-4 -top-4 text-8xl font-black text-white/[0.02] group-hover:text-brand/5 transition-colors">{s.step}</div>
                                <div className="relative z-10">
                                    <div className="text-brand font-bold mb-2 tracking-widest text-xs">{s.step}</div>
                                    <h3 className="text-xl font-black uppercase italic mb-2 tracking-tighter">{s.title}</h3>
                                    <p className="text-white/40 text-sm font-medium">{s.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Generator Workspace */}
                    <section className="grid md:grid-cols-2 gap-8">
                        {/* Left Column: Form */}
                        <InfoBox>
                            <div className="relative group mb-8">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                />
                                <div
                                    id="step-upload"
                                    className={`relative z-10 flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-[2.5rem] transition-all duration-500 bg-white/[0.02] ${preview ? 'border-brand/50 shadow-[0_0_50px_rgba(255,77,0,0.1)]' : 'border-white/10 group-hover:border-white/30 group-hover:bg-white/[0.04]'}`}>
                                    {preview ? (
                                        <div className="relative w-full aspect-[4/3] rounded-[2rem] overflow-hidden shadow-2xl">
                                            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <p className="text-white font-black uppercase tracking-widest text-xs">Cambiar Foto</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center space-y-6">
                                            <div className="w-20 h-20 bg-white/5 rounded-[2rem] flex items-center justify-center mx-auto text-white/30 group-hover:text-brand group-hover:scale-110 transition-all border border-white/5">
                                                <ImageIcon className="w-10 h-10" />
                                            </div>
                                            <div>
                                                <p className="text-white text-xl font-black italic uppercase tracking-tighter">Sube tu foto aquí</p>
                                                <p className="text-white/30 text-sm font-medium mt-2">Toca aquí o arrastra una foto de tu producto desde tu galería.</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div id="step-details" className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-white/40 px-1">Información del producto (opcional)</label>
                                    <div className="space-y-4">
                                        <input
                                            type="text"
                                            value={productName}
                                            onChange={(e) => setProductName(e.target.value)}
                                            placeholder="Nombre del Producto (Opcional)"
                                            className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white focus:outline-none focus:border-brand/50 transition-all font-bold"
                                        />
                                        <PriceInput
                                            label="Precio de Venta"
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
                                            placeholder="Ej. 299.00"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                id="step-generate"
                                onClick={handleGenerate}
                                disabled={loading || !file}
                                className={`w-full py-6 mt-10 rounded-[2rem] flex items-center justify-center gap-4 font-black text-xl transition-all duration-500 ${loading || !file
                                    ? 'bg-white/5 text-white/20 cursor-not-allowed border-white/10 border'
                                    : 'marketing-button-primary py-6 mt-10 text-xl'
                                    }`}
                            >
                                {loading ? <><Loader2 className="w-6 h-6 animate-spin" /> Creando tu anuncio...</> : <><Sparkles className="w-6 h-6" /> ¡Crear mi anuncio con IA!</>}
                            </button>
                        </InfoBox>

                        {/* Right Column: Active Output */}
                        <div
                            id="step-result"
                            className={`flex flex-col border border-white/10 rounded-3xl overflow-hidden transition-all duration-700 bg-white/[0.02] backdrop-blur-md ${result ? 'opacity-100' : 'opacity-40 grayscale pointer-events-none'}`}>
                            <div className="p-4 border-b border-white/5 bg-white/5 flex items-center">
                                <span className="text-sm font-medium text-white/60">✨ Tu anuncio y página web</span>
                            </div>

                            {result ? (
                                <div className="p-6 flex flex-col h-full space-y-6">
                                    {/* Cloudinary Render */}
                                    <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl group border border-white/10">
                                        <img src={result.asset_renderizado_url} alt="Rendered by Cloudinary" className="w-full object-cover" />
                                    </div>

                                    <div className="flex-1 bg-black/40 rounded-2xl p-5 border border-white/10 shadow-inner">
                                        {/* Product name */}
                                        {result.metadata_ia?.nombre_producto && (
                                            <p className="text-xs font-black text-brand uppercase tracking-widest mb-2 italic">
                                                {result.metadata_ia.nombre_producto}
                                            </p>
                                        )}
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex-1">
                                                <input
                                                    disabled={!isEditing}
                                                    value={editDescription}
                                                    onChange={(e) => setEditDescription(e.target.value)}
                                                    className={`w-full bg-transparent text-lg text-white font-serif italic leading-relaxed focus:outline-none focus:ring-1 focus:ring-brand rounded-lg p-1 transition-all ${isEditing ? 'border border-white/20 bg-white/5' : 'border border-transparent'}`}
                                                />
                                                <div className="flex items-center gap-2 mt-2">
                                                    <span className="text-sm text-white/50">$</span>
                                                    <input
                                                        disabled={!isEditing}
                                                        value={editPrice}
                                                        onChange={(e) => setEditPrice(e.target.value)}
                                                        className={`w-24 bg-transparent text-sm text-white font-bold focus:outline-none focus:ring-1 focus:ring-brand rounded-lg p-1 transition-all ${isEditing ? 'border border-white/20 bg-white/5' : 'border border-transparent'}`}
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                onClick={isEditing ? handleSaveEdit : () => {
                                                    setEditPrice(result.precio_original.toString());
                                                    setEditDescription(result.copy_generado);
                                                    setIsEditing(true);
                                                }}
                                                disabled={isSaving}
                                                className={`ml-2 p-2 rounded-lg flex items-center justify-center transition-all ${isEditing ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-white/10 text-white/50 hover:bg-white/20 hover:text-white'}`}
                                            >
                                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                                    isEditing ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>

                                        <div className="pt-4 border-t border-white/10 flex flex-col items-center justify-center space-y-4">
                                            <div className="flex items-center gap-2 w-full">
                                                <LinkIcon className="w-4 h-4 text-brand" />
                                                <span className="text-xs font-mono text-white/50 truncate w-full">
                                                    {typeof window !== 'undefined' ? window.location.origin : ''}/p/{result.landing_page_slug}
                                                </span>
                                            </div>

                                            <motion.div
                                                initial={{ scale: 0.8, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="flex w-full items-start gap-4 bg-white/5 p-4 rounded-xl border border-white/10"
                                            >
                                                <div className="bg-white p-2 rounded-lg shrink-0">
                                                    <QRCodeSVG value={`${typeof window !== 'undefined' ? window.location.origin : ''}/p/${result.landing_page_slug}`} size={64} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-white mb-2">¡Todo listo! 🎉</p>
                                                    <Link
                                                        href={`/p/${result.landing_page_slug}`}
                                                        target="_blank"
                                                        className="inline-flex items-center gap-2 text-xs font-bold bg-white text-black px-4 py-2 rounded-lg hover:opacity-80 transition-opacity"
                                                    >
                                                        <ExternalLink className="w-3 h-3" />
                                                        Ver mi página de producto
                                                    </Link>
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center h-full min-h-[400px]">
                                    <LayoutDashboard className="w-16 h-16 text-white/10 mb-6" />
                                    <h3 className="text-xl font-medium text-white/40 mb-2">Tu resultado aparecerá aquí</h3>
                                    <p className="text-sm text-white/20">Cuando subas una foto y hagas clic en "Crear", tu anuncio y página web aparecerán en este espacio.</p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* History Gallery */}
                    {(loadingHistory || history.length > 0) && (
                        <section className="mt-16 pt-16 border-t border-white/10">
                            <div className="flex items-center gap-3 mb-8">
                                <HistoryIcon className="w-6 h-6 text-brand" />
                                <h2 className="text-2xl font-bold tracking-tight">Tus productos creados</h2>
                            </div>

                            {loadingHistory && history.length === 0 ? (
                                <ProductGallerySkeleton />
                            ) : (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                    {history.map((item) => (
                                        <ProductCard key={item.id} product={item} />
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                </div>

                {/* Mobile Bottom Navigation */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[4.5rem] bg-black/90 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-4 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-white px-3 py-2">
                        <LayoutDashboard className="w-5 h-5 text-brand" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand">Crear</span>
                    </Link>
                    <Link href="/inventory" className="flex flex-col items-center gap-1 text-white/50 px-3 py-2">
                        <Package className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Productos</span>
                    </Link>
                    <Link href="/metrics" className="flex flex-col items-center gap-1 text-white/50 px-3 py-2">
                        <BarChart className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Ventas</span>
                    </Link>
                    <Link href="/settings" className="flex flex-col items-center gap-1 text-white/50 px-3 py-2">
                        <SettingsIcon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Ajustes</span>
                    </Link>
                </nav>
            </main>
        </div>
    );
}
