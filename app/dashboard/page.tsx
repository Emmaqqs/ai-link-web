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
import { MarketplaceLinksEditor } from "@/components/MarketplaceLinksEditor";
import { LayoutGenerator } from "./LayoutGenerator";
import type { MarketplaceLink, LayoutConfig } from "@/lib/services/inventory";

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
    const [profileLoadError, setProfileLoadError] = useState<string | null>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);

    // App state
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [price, setPrice] = useState("");
    const [productName, setProductName] = useState("");
    const [productDescription, setProductDescription] = useState("");
    const [itemType, setItemType] = useState<'producto' | 'servicio'>("producto");
    const [serviceDuration, setServiceDuration] = useState<string>("");
    const [serviceModality, setServiceModality] = useState<'presencial' | 'domicilio' | 'online' | 'mixto'>("presencial");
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
            setProfileLoadError(null);
            const { data, error } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .order("created_at", { ascending: true })
                .limit(1);

            if (error) throw error;

            if (data?.[0]) {
                setProfile(data[0]);
                // History is now loaded via the useEffect and fetchHistory in the hook
            } else {
                setProfile(null);
            }
        } catch (err: any) {
            console.error("Error loading profile", err);
            setProfile(null);
            setProfileLoadError("No se pudo cargar tu negocio. Intenta de nuevo.");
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
            const { data: existingProfile, error: existingError } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", user.id)
                .order("created_at", { ascending: true })
                .limit(1);

            if (existingError) throw existingError;

            if (existingProfile?.[0]) {
                setProfile(existingProfile[0]);
                toast.success("Ya encontramos tu negocio, continuamos con tu panel.");
                return;
            }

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
                tipo: itemType,
                businessContext: {
                    name: profile.nombre_negocio,
                    location: profile.ubicacion,
                    aiContext: profile.contexto_ia,
                    logoUrl: profile.logo_url,
                }
            });

            // Use user-provided info if given, otherwise take AI-generated info
            const finalDescription = productDescription.trim() || analysis.description;
            const finalProductName = productName.trim() || analysis.inferredName || (itemType === 'servicio' ? 'Servicio' : 'Producto');
            const randomSlug = Math.random().toString(36).substring(2, 8);

            // 3. Save to the Database via Service
            const metadata: any = {
                nombre_producto: finalProductName,
                brand_color: analysis.colorHex
            };
            if (itemType === 'servicio') {
                if (serviceDuration) metadata.duracion_min = parseInt(serviceDuration, 10);
                metadata.modalidad = serviceModality;
            }
            const insertData = await inventoryService.createProduct({
                negocio_id: profile.id,
                tipo: itemType,
                imagen_original_url: publicUrl,
                precio_original: parseFloat(price.replace(/[^0-9.-]+/g, "")),
                copy_generado: finalDescription,
                asset_renderizado_url: analysis.cloudinaryUrl,
                landing_page_slug: randomSlug,
                metadata_ia: metadata,
                marketplace_links: [],
                estado: 'completado'
            });
            // Add to product history immediately
            addProduct(insertData);
            toast.success(itemType === 'servicio' ? "¡Servicio publicado con éxito!" : "¡Producto generado con éxito!");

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
    const [editMarketplaceLinks, setEditMarketplaceLinks] = useState<MarketplaceLink[]>([]);
    const [editLayoutConfig, setEditLayoutConfig] = useState<LayoutConfig | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const handleSaveEdit = async () => {
        if (!result) return;
        setIsSaving(true);
        try {
            // Execute optimistic update
            const updatedData = await updateProductOptimistic(result.id, {
                precio_original: parseFloat(editPrice.replace(/[^0-9.-]+/g, "")),
                copy_generado: editDescription,
                marketplace_links: editMarketplaceLinks,
                layout_config: editLayoutConfig,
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
        return (
            <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
                <Loader2 className="w-10 h-10 animate-spin text-brand" aria-label="Cargando" />
            </div>
        );
    }

    // ONBOARDING VIEW
    if (user && !profile && profileLoadError) {
        return (
            <div className="min-h-screen bg-background text-foreground font-sans flex items-center justify-center px-4">
                <div className="w-full max-w-md p-8  dark:bg-white/2 border border-gray-200 dark:border-white/10 rounded-3xl text-center space-y-4">
                    <Briefcase className="w-10 h-10 text-brand mx-auto" />
                    <h2 className="text-2xl font-bold tracking-tight">No pudimos cargar tu negocio</h2>
                    <p className="text-sm text-gray-600 dark:text-white/65 leading-relaxed">Ya iniciaste sesión, pero la consulta del perfil falló. Puede haber un problema temporal con tus datos o con la conexión a Supabase.</p>
                    <button onClick={() => loadProfile(user.id)} className="marketing-button-primary w-full py-3">
                        Reintentar
                    </button>
                </div>
            </div>
        );
    }

    if (user && !profile) {
        return (
            <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
                <Sidebar profile={profile} user={user} />

                <main className="flex-1 overflow-y-auto relative pb-24 md:pb-8">
                    <div className="absolute top-[-20%] left-[10%] w-[60%] h-[60%] rounded-full bg-brand/5 blur-[150px] pointer-events-none" />

                    <div className="p-6 md:p-12 max-w-4xl mx-auto relative z-10">
                        <div className="rounded-[2rem] border border-brand/20 bg-brand/5 p-6 md:p-8 mb-8">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-4">
                                <Briefcase className="w-3 h-3" /> Perfil pendiente
                            </div>
                            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">Te falta crear tu negocio</h1>
                            <p className="text-gray-600 dark:text-white/65 max-w-2xl leading-relaxed">
                                Ya iniciaste sesión. Solo necesitamos el nombre de tu negocio y tu WhatsApp para activar el panel, el inventario y las opiniones.
                            </p>
                        </div>

                        <div className="w-full max-w-md p-8  dark:bg-white/[0.02] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl">
                            <div className="text-center mb-8">
                                <div className="inline-flex w-16 h-16 rounded-3xl bg-gray-100 dark:bg-white/5 items-center justify-center mb-6">
                                    <Briefcase className="w-8 h-8 text-gray-700 dark:text-white/80" />
                                </div>
                                <h2 className="text-3xl font-bold tracking-tight mb-2">¡Bienvenido!</h2>
                                <p className="text-gray-600 dark:text-white/65 text-sm leading-relaxed">
                                    Cuéntanos dos datos para personalizar tu negocio. Tarda menos de 30 segundos.
                                </p>
                            </div>
                            <form onSubmit={handleCreateProfile} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-600 dark:text-white/75 mb-2" htmlFor="ob-name">¿Cómo se llama tu negocio?</label>
                                    <input
                                        id="ob-name"
                                        type="text"
                                        required
                                        value={businessName}
                                        onChange={(e) => setBusinessName(e.target.value)}
                                        className="w-full bg-background/60 border border-gray-200 dark:border-white/10 rounded-xl py-4 px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all"
                                        placeholder="Ej. Tienda Nexus"
                                    />
                                    <p className="text-xs text-gray-500 dark:text-white/45 mt-2 pl-1">Aparecerá en tus páginas y mensajes a clientes.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-600 dark:text-white/75 mb-2" htmlFor="ob-whatsapp">WhatsApp de contacto</label>
                                    <input
                                        id="ob-whatsapp"
                                        type="tel"
                                        required
                                        value={whatsapp}
                                        onChange={(e) => setWhatsapp(e.target.value)}
                                        className="w-full bg-background/60 border border-gray-200 dark:border-white/10 rounded-xl py-4 px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all"
                                        placeholder="5500000000"
                                    />
                                    <p className="text-xs text-gray-500 dark:text-white/45 mt-2 pl-1">Ejemplo México: 52 + número de 10 dígitos, sin espacios.</p>
                                </div>

                                <button
                                    type="submit"
                                    className="marketing-button-primary w-full py-4 text-base"
                                >
                                    Empezar a crear mi primer producto
                                    <ArrowRight className="w-5 h-5" />
                                </button>
                            </form>
                        </div>
                    </div>

                    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[4.5rem] bg-background/95 backdrop-blur-xl border-t border-gray-200 dark:border-white/10 flex items-center justify-around px-4 z-50">
                        <Link href="/dashboard" className="flex flex-col items-center gap-1 text-foreground px-3 py-2">
                            <LayoutDashboard className="w-5 h-5 text-brand" />
                            <span className="text-[10px] font-bold uppercase tracking-wider text-brand">Crear</span>
                        </Link>
                        <Link href="/inventory" className="flex flex-col items-center gap-1 text-gray-600 dark:text-white/65 px-3 py-2">
                            <Package className="w-5 h-5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Productos</span>
                        </Link>
                        <Link href="/metrics" className="flex flex-col items-center gap-1 text-gray-600 dark:text-white/65 px-3 py-2">
                            <BarChart className="w-5 h-5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Ventas</span>
                        </Link>
                        <Link href="/settings" className="flex flex-col items-center gap-1 text-gray-600 dark:text-white/65 px-3 py-2">
                            <SettingsIcon className="w-5 h-5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Ajustes</span>
                        </Link>
                    </nav>
                </main>
            </div>
        );
    }

    // MAIN DASHBOARD VIEW
    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <GuidedTour ref={tourRef} steps={CREATE_TOUR_STEPS} storageKey="ailink_create_tour_done" />
            <Sidebar profile={profile} user={user} />

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto relative pb-24 md:pb-8">
                <div className="absolute top-[-20%] left-[10%] w-[60%] h-[60%] rounded-full bg-brand/5 blur-[150px] pointer-events-none" />

                <div className="p-6 md:p-12 max-w-6xl mx-auto space-y-8 md:space-y-12 relative z-10">

                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 mb-10">
                        <div className="space-y-3">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand/10 border border-brand/20 text-xs font-bold text-brand">
                                <Sparkles className="w-3 h-3" /> {history && history.length > 0 ? "Crear otro producto" : "Crear producto nuevo"}
                            </div>
                            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                                Sube una foto, <span className="text-brand">vende más</span>
                            </h1>
                            <p className="text-gray-600 dark:text-white/65 max-w-xl leading-relaxed">
                                Toma una foto, ponle precio y nosotros creamos el anuncio, la página web y un link para que tus clientes te escriban por WhatsApp.
                            </p>
                        </div>
                        <button
                            onClick={() => tourRef.current?.startTour()}
                            className="touch-target flex items-center gap-2 px-5 py-3 rounded-2xl bg-brand text-black hover:opacity-90 transition-all text-sm font-bold shadow-lg shadow-brand/20 group"
                            aria-label="Ver tutorial paso a paso"
                            title="Ver tutorial"
                        >
                            <HelpCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                            <span>Tutorial guiado (1 min)</span>
                        </button>
                    </header>

                    <button
                        onClick={() => tourRef.current?.startTour()}
                        className="md:hidden fixed right-4 bottom-24 z-40 touch-target flex items-center gap-2 rounded-full bg-brand text-black px-4 py-3 font-bold text-sm shadow-xl shadow-brand/30 animate-pulse"
                        aria-label="Abrir ayuda guiada"
                        title="Abrir ayuda"
                    >
                        <HelpCircle className="w-5 h-5" />
                        Ayuda
                    </button>

                    {history && history.length === 0 && !loadingHistory && (
                        <div className="rounded-3xl border border-brand/30 bg-brand/5 p-5 md:p-6 flex items-start gap-4">
                            <div className="shrink-0 w-10 h-10 rounded-2xl bg-brand/15 flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-brand" />
                            </div>
                            <div className="flex-1">
                                <p className="font-bold mb-1">¡Es tu primer producto!</p>
                                <p className="text-sm text-gray-600 dark:text-white/70 leading-relaxed">
                                    Sube una foto desde tu celular, agrega el precio y toca <span className="font-semibold text-foreground">“Crear mi anuncio con IA”</span>. En segundos tendrás tu página lista para compartir.
                                </p>
                            </div>
                            <button
                                onClick={() => tourRef.current?.startTour()}
                                className="hidden md:inline-flex shrink-0 items-center gap-2 text-xs font-bold text-brand hover:underline"
                                aria-label="Iniciar tour guiado"
                            >
                                Ver tutorial
                            </button>
                        </div>
                    )}

                    {/* Simple Workflow Guide — only for first-time users */}
                    {(!history || history.length === 0) && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-12">
                            {[
                                { step: "01", title: "Sube una foto", desc: "Una imagen de tu producto. No tiene que ser profesional — la IA la mejora." },
                                { step: "02", title: "La IA hace lo difícil", desc: "Crea tu anuncio, escribe la descripción y arma tu página web." },
                                { step: "03", title: "Comparte y vende", desc: "Pega el link en WhatsApp o redes. Cuando alguien quiere comprar te escribe." }
                            ].map((s, i) => (
                                <div key={i} className="premium-card p-6 md:p-8 rounded-[2rem] border-gray-100 dark:border-white/5 relative overflow-hidden group">
                                    <div className="absolute -right-4 -top-4 text-8xl font-black text-foreground/[0.02] group-hover:text-brand/5 transition-colors">{s.step}</div>
                                    <div className="relative z-10">
                                        <div className="text-brand font-bold mb-2 tracking-widest text-xs">PASO {s.step}</div>
                                        <h3 className="text-lg font-bold mb-2">{s.title}</h3>
                                        <p className="text-gray-500 dark:text-white/60 text-sm leading-relaxed">{s.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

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
                                    className={`relative z-10 flex flex-col items-center justify-center p-10 md:p-12 border-2 border-dashed rounded-[2.5rem] transition-all duration-500  dark:bg-white/[0.02] ${preview ? 'border-brand/50 shadow-[0_0_50px_rgba(255,77,0,0.1)]' : 'border-gray-200 dark:border-white/10 group-hover:border-foreground/30 group-hover: dark:bg-white/[0.04]'}`}>
                                    {preview ? (
                                        <div className="relative w-full aspect-[4/3] rounded-[2rem] overflow-hidden shadow-2xl">
                                            {/* preview is a local object URL — img is intentional */}
                                            <img src={preview} alt="Vista previa de tu producto" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <p className="text-white font-semibold text-sm">Cambiar foto</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center space-y-5">
                                            <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 rounded-[2rem] flex items-center justify-center mx-auto text-gray-500 dark:text-white/40 group-hover:text-brand group-hover:scale-110 transition-all border border-gray-100 dark:border-white/5">
                                                <ImageIcon className="w-10 h-10" />
                                            </div>
                                            <div>
                                                <p className="text-foreground text-lg font-bold">Toca para subir tu foto</p>
                                                <p className="text-gray-500 dark:text-white/55 text-sm mt-2 max-w-xs mx-auto leading-relaxed">
                                                    Elige una foto de tu producto desde la galería o tómala con la cámara.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Toggle producto / servicio */}
                            <div className="grid grid-cols-2 gap-3 mb-5">
                                <button
                                    type="button"
                                    onClick={() => setItemType('producto')}
                                    className={`py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest border transition-all ${itemType === 'producto' ? 'bg-brand/10 border-brand/40 text-brand' : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55'}`}
                                >
                                    Producto
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setItemType('servicio')}
                                    className={`py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest border transition-all ${itemType === 'servicio' ? 'bg-brand/10 border-brand/40 text-brand' : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55'}`}
                                >
                                    Servicio
                                </button>
                            </div>

                            <div id="step-details" className="space-y-4">
                                <div>
                                    <label htmlFor="product-name" className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-2">
                                        {itemType === 'servicio' ? 'Nombre del servicio' : 'Nombre del producto'} <span className="text-gray-500 dark:text-white/45 font-normal">(opcional)</span>
                                    </label>
                                    <input
                                        id="product-name"
                                        type="text"
                                        value={productName}
                                        onChange={(e) => setProductName(e.target.value)}
                                        placeholder="Ej. Bolsa artesanal mediana"
                                        className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-4 text-foreground focus:outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/30 transition-all"
                                    />
                                    <p className="text-xs text-gray-500 dark:text-white/45 mt-1.5 pl-1">Si lo dejas vacío, la IA inventa un nombre por ti.</p>
                                </div>
                                <PriceInput
                                    label={itemType === 'servicio' ? 'Precio del servicio' : 'Precio de venta'}
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                    placeholder="Ej. 299.00"
                                />

                                {itemType === 'servicio' && (
                                    <div className="grid grid-cols-2 gap-3 pt-2">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-2">Duración (min)</label>
                                            <input
                                                type="number"
                                                min={1}
                                                value={serviceDuration}
                                                onChange={(e) => setServiceDuration(e.target.value)}
                                                placeholder="Ej. 60"
                                                className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-4 text-foreground focus:outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/30 transition-all"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-2">Modalidad</label>
                                            <div className="select-shell">
                                                <select
                                                    value={serviceModality}
                                                    onChange={(e) => setServiceModality(e.target.value as any)}
                                                    className="select-control"
                                                >
                                                    <option value="presencial">Presencial</option>
                                                    <option value="domicilio">A domicilio</option>
                                                    <option value="online">Online</option>
                                                    <option value="mixto">Mixto</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                id="step-generate"
                                onClick={handleGenerate}
                                disabled={loading || !file}
                                aria-label="Crear mi anuncio con inteligencia artificial"
                                className={`w-full py-5 mt-8 rounded-[2rem] flex items-center justify-center gap-3 font-bold text-lg transition-all duration-500 ${loading || !file
                                    ? 'bg-gray-100 dark:bg-white/5 text-gray-400 dark:text-white/30 cursor-not-allowed border-gray-200 dark:border-white/10 border'
                                    : 'marketing-button-primary py-5 mt-8 text-lg'
                                    }`}
                            >
                                {loading ? <><Loader2 className="w-6 h-6 animate-spin" /> Creando tu anuncio…</> : <><Sparkles className="w-6 h-6" /> Crear mi anuncio con IA</>}
                            </button>
                        </InfoBox>

                        <div id="step-result" className="flex flex-col border border-gray-200 dark:border-white/10 rounded-3xl overflow-hidden transition-all duration-700  dark:bg-white/[0.02] backdrop-blur-md min-h-[500px]">
                            <div className="p-4 border-b border-gray-100 dark:border-white/5 bg-gray-100 dark:bg-white/5 flex items-center">
                                <span className="text-sm font-medium text-gray-600 dark:text-white/75">✨ Tu anuncio y página web</span>
                            </div>

                            {result ? (
                                <div className="p-6 flex flex-col h-full space-y-6">
                                    {/* Cloudinary Render */}
                                    <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl group border border-gray-200 dark:border-white/10">
                                        <img src={result.asset_renderizado_url} alt="Rendered by Cloudinary" className="w-full object-cover" />
                                    </div>

                                    <div className="flex-1 bg-gray-100 dark:bg-white/5 rounded-2xl p-5 border border-gray-200 dark:border-white/10 shadow-inner">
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
                                                    className={`w-full bg-transparent text-lg text-foreground font-serif italic leading-relaxed focus:outline-none focus:ring-1 focus:ring-brand rounded-lg p-1 transition-all ${isEditing ? 'border border-gray-200 dark:border-white/15 bg-gray-100 dark:bg-white/5' : 'border border-transparent'}`}
                                                />
                                                <div className="flex items-center gap-2 mt-2">
                                                    <span className="text-sm text-gray-600 dark:text-white/65">$</span>
                                                    <input
                                                        disabled={!isEditing}
                                                        value={editPrice}
                                                        onChange={(e) => setEditPrice(e.target.value)}
                                                        className={`w-24 bg-transparent text-sm text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-brand rounded-lg p-1 transition-all ${isEditing ? 'border border-gray-200 dark:border-white/15 bg-gray-100 dark:bg-white/5' : 'border border-transparent'}`}
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                onClick={isEditing ? handleSaveEdit : () => {
                                                    setEditPrice(result.precio_original.toString());
                                                    setEditDescription(result.copy_generado);
                                                    setEditMarketplaceLinks(result.marketplace_links ?? []);
                                                    setIsEditing(true);
                                                }}
                                                disabled={isSaving}
                                                className={`ml-2 p-2 rounded-lg flex items-center justify-center transition-all ${isEditing ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-white/65 hover:bg-gray-200 dark:hover:bg-white/15 hover:text-gray-900 dark:hover:text-white'}`}
                                            >
                                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                                    isEditing ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>

                                        {isEditing && (
                                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10 space-y-4">
                                                <MarketplaceLinksEditor
                                                    value={editMarketplaceLinks}
                                                    onChange={setEditMarketplaceLinks}
                                                />
                                                <LayoutGenerator
                                                    compact
                                                    currentRubro={profile?.rubro}
                                                    productName={result?.metadata_ia?.nombre_producto}
                                                    copy={editDescription}
                                                    brandColor={result?.metadata_ia?.brand_color}
                                                    contexto_ia={profile?.contexto_ia}
                                                    onApplyToProduct={setEditLayoutConfig}
                                                />
                                            </div>
                                        )}

                                        <div className="pt-4 border-t border-gray-200 dark:border-white/10 flex flex-col items-center justify-center space-y-4">
                                            <div className="flex items-center gap-2 w-full">
                                                <LinkIcon className="w-4 h-4 text-brand" />
                                                <span className="text-xs font-mono text-gray-600 dark:text-white/65 truncate w-full">
                                                    {typeof window !== 'undefined' ? window.location.origin : ''}/p/{result.landing_page_slug}
                                                </span>
                                            </div>

                                            <motion.div
                                                initial={{ scale: 0.8, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="flex w-full items-start gap-4 bg-gray-100 dark:bg-white/5 p-4 rounded-xl border border-gray-200 dark:border-white/10"
                                            >
                                                <div className="bg-white p-2 rounded-lg shrink-0">
                                                    <QRCodeSVG value={`${typeof window !== 'undefined' ? window.location.origin : ''}/p/${result.landing_page_slug}`} size={64} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-foreground mb-2">¡Todo listo! 🎉</p>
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
                                    <LayoutDashboard className="w-16 h-16 text-gray-400 dark:text-white/25 mb-6" />
                                    <h3 className="text-xl font-medium text-gray-500 dark:text-white/55 mb-2">Tu resultado aparecerá aquí</h3>
                                    <p className="text-sm text-gray-400 dark:text-white/35">Cuando subas una foto y hagas clic en "Crear", tu anuncio y página web aparecerán en este espacio.</p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* History Gallery */}
                    {(loadingHistory || history.length > 0) && (
                        <section className="mt-16 pt-16 border-t border-gray-200 dark:border-white/10">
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
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[4.5rem] bg-background/95 backdrop-blur-xl border-t border-gray-200 dark:border-white/10 flex items-center justify-around px-4 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-foreground px-3 py-2">
                        <LayoutDashboard className="w-5 h-5 text-brand" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand">Crear</span>
                    </Link>
                    <Link href="/inventory" className="flex flex-col items-center gap-1 text-gray-600 dark:text-white/65 px-3 py-2">
                        <Package className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Productos</span>
                    </Link>
                    <Link href="/metrics" className="flex flex-col items-center gap-1 text-gray-600 dark:text-white/65 px-3 py-2">
                        <BarChart className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Ventas</span>
                    </Link>
                    <Link href="/settings" className="flex flex-col items-center gap-1 text-gray-600 dark:text-white/65 px-3 py-2">
                        <SettingsIcon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Ajustes</span>
                    </Link>
                </nav>
            </main>
        </div>
    );
}
