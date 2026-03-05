"use client";

import { useState, useEffect } from "react";
import { Upload, Sparkles, Image as ImageIcon, Loader2, ArrowRight, LayoutDashboard, History, LogOut, Link as LinkIcon, ExternalLink, Briefcase, MousePointerClick, Check, Edit3, PackageSearch, BarChart, Package, Settings as SettingsIcon } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

export default function Dashboard() {
    const router = useRouter();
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
    const [error, setError] = useState<string | null>(null);
    const [history, setHistory] = useState<any[]>([]);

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
                await loadHistory(data.id);
            }
        } catch (err: any) {
            console.error("No profile yet", err);
        } finally {
            setLoadingInitial(false);
        }
    };

    const loadHistory = async (negocioId: string) => {
        const { data } = await supabase
            .from("inventario_ia")
            .select(`
        *,
        metricas_clicks (*)
      `)
            .eq("negocio_id", negocioId)
            .order("created_at", { ascending: false });

        if (data) {
            setHistory(data);
        }
    };

    const handleCreateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoadingInitial(true);
        try {
            const { data, error } = await supabase
                .from("perfiles_negocio")
                .insert([{
                    owner_id: user.id,
                    nombre_negocio: businessName,
                    whatsapp_contacto: whatsapp,
                }])
                .select()
                .single();

            if (error) throw error;
            setProfile(data);
        } catch (err: any) {
            alert("Error al crear perfil: " + err.message);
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
            setError(null);
        }
    };

    const handleGenerate = async () => {
        if (!file) {
            setError("Por favor, sube una imagen espectacular de tu producto.");
            return;
        }
        if (!price) {
            setError("Por favor, ingresa el precio de venta.");
            return;
        }
        setError(null);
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

            // 2. Call our API Route processing Gemini
            const res = await fetch("/api/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    imageUrl: publicUrl,
                    price,
                    productName,
                    productDescription,
                    businessContext: {
                        name: profile.nombre_negocio,
                        location: profile.ubicacion,
                        aiContext: profile.contexto_ia
                    }
                }),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Ocurrió un error al analizar la imagen con AI.");

            // Use user-provided description if given, otherwise take AI-generated one
            const finalDescription = productDescription.trim() || json.description;
            const cloudinaryRender = json.cloudinaryUrl;
            const finalProductName = productName.trim() || json.inferredName || 'Producto';
            const randomSlug = Math.random().toString(36).substring(2, 8);

            // 3. Save to the Database!
            const { data: insertData, error: insertError } = await supabase
                .from("inventario_ia")
                .insert([{
                    negocio_id: profile.id,
                    imagen_original_url: publicUrl,
                    precio_original: parseFloat(price.replace(/[^0-9.-]+/g, "")),
                    copy_generado: finalDescription,
                    asset_renderizado_url: cloudinaryRender,
                    landing_page_slug: randomSlug,
                    metadata_ia: { nombre_producto: finalProductName },
                    estado: 'completado'
                }])
                .select()
                .single();

            if (insertError) throw new Error("No se pudo guardar en la base de datos: " + insertError.message);

            // Pre-populate edit fields so description/price are visible immediately
            setEditDescription(finalDescription);
            setEditPrice(price);
            setResult(insertData);

            // Update history
            setHistory([insertData, ...history]);

        } catch (err: any) {
            setError(err.message);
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
            const res = await fetch("/api/update-product", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: result.id,
                    newPrice: editPrice,
                    newDescription: editDescription,
                    imageUrl: result.imagen_original_url
                }),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Ocurrió un error al actualizar.");

            // Update local state visually
            setResult({
                ...result,
                precio_original: editPrice.replace(/[^0-9.-]+/g, ""),
                copy_generado: editDescription,
                asset_renderizado_url: json.data.asset_renderizado_url || result.asset_renderizado_url
            });

            // Update history locally so it renders immediately
            setHistory(history.map(item => item.id === result.id ? json.data : item));

            setIsEditing(false);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }

    // ONBOARDING VIEW
    if (user && !profile) {
        return (
            <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center relative overflow-hidden px-4">
                <div className="absolute inset-0 pointer-events-none z-0">
                    <div className="absolute top-[30%] left-[20%] w-[30%] h-[30%] rounded-full bg-purple-900/30 blur-[120px]" />
                </div>

                <div className="relative z-10 w-full max-w-md p-8 bg-white/[0.02] border border-white/10 rounded-3xl backdrop-blur-md shadow-2xl">
                    <div className="text-center mb-8">
                        <div className="inline-flex w-16 h-16 rounded-3xl bg-white/5 items-center justify-center mb-6">
                            <Briefcase className="w-8 h-8 text-white/80" />
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight mb-2">Configura tu Negocio</h2>
                        <p className="text-white/50 text-sm">El primer paso para tu ecosistema inteligente.</p>
                    </div>

                    <form onSubmit={handleCreateProfile} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-white/60 mb-2">Nombre de la Empresa</label>
                            <input
                                type="text"
                                required
                                value={businessName}
                                onChange={(e) => setBusinessName(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                placeholder="Ej. Tienda Nexus"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-white/60 mb-2">WhatsApp de Ventas (Con código de país)</label>
                            <input
                                type="text"
                                required
                                value={whatsapp}
                                onChange={(e) => setWhatsapp(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                placeholder="5500000000"
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full py-4 rounded-xl flex items-center justify-center gap-2 font-semibold text-lg bg-white text-black hover:bg-gray-100 hover:scale-[1.02] transition-all shadow-[0_0_40px_rgba(255,255,255,0.15)]"
                        >
                            Comenzar a Crear
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    // MAIN DASHBOARD VIEW
    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">

            {/* Mobile Header - Only visible on small screens */}
            <div className="md:hidden flex items-center justify-between p-4 border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                        <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <span className="font-bold tracking-tight text-lg">AI-Link</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden">
                        {profile?.logo_url ? <img src={profile.logo_url} className="w-full h-full object-cover" /> : <span className="font-bold text-white/50 text-xs">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>}
                    </div>
                    <button onClick={handleLogout} className="p-2 text-white/50 hover:text-white">
                        <LogOut className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Desktop Sidebar - Hidden on mobile */}
            <aside className="hidden md:flex w-64 border-r border-white/10 bg-black/50 backdrop-blur-xl p-6 flex-col sticky top-0 h-screen">
                <div className="flex items-center gap-3 mb-12">
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold tracking-tight text-xl">AI-Link</span>
                </div>

                <nav className="flex-1 space-y-2">
                    <Link href="/dashboard" className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-white font-medium transition-colors">
                        <LayoutDashboard className="w-5 h-5" />
                        Nuevo Producto
                    </Link>
                    <Link href="/inventory" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <Package className="w-5 h-5" />
                        Inventario
                    </Link>
                    <Link href="/metrics" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <BarChart className="w-5 h-5" />
                        Métricas IA
                    </Link>
                    <Link href="/settings" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <SettingsIcon className="w-5 h-5" />
                        Configuración
                    </Link>
                </nav>

                <div className="mt-8 pt-8 border-t border-white/10">
                    <div className="flex items-center gap-3 mb-6 font-medium">
                        <div className="w-10 h-10 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {profile?.logo_url ? <img src={profile.logo_url} className="w-full h-full object-cover" /> : <span className="font-bold text-white/50">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm text-white truncate">{profile?.nombre_negocio}</p>
                            <p className="text-xs text-white/40 truncate">{user?.email}</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-white/50 hover:bg-white/5 rounded-xl transition-colors text-sm font-medium">
                        <LogOut className="w-4 h-4" />
                        Cerrar Sesión
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto relative pb-24 md:pb-8">
                <div className="absolute top-[-20%] left-[10%] w-[60%] h-[60%] rounded-full bg-purple-900/10 blur-[150px] pointer-events-none" />

                <div className="p-6 md:p-12 max-w-6xl mx-auto space-y-8 md:space-y-12 relative z-10">

                    <header className="flex justify-between items-end mb-8">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight mb-2">Workspace Central</h1>
                            <p className="text-white/50">Crea campañas rentables partiendo de una fotografía.</p>
                        </div>
                    </header>

                    {/* Generator Workspace */}
                    <section className="grid md:grid-cols-2 gap-8">
                        {/* Left Column: Form */}
                        <div className="flex flex-col space-y-6 bg-white/[0.02] border border-white/10 rounded-3xl p-6 backdrop-blur-md">
                            <div className="relative group">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                />
                                <div className={`relative z-10 flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl transition-colors duration-300 ${preview ? 'border-purple-500/50 bg-purple-500/5' : 'border-white/20 bg-white/5 group-hover:border-white/40'}`}>
                                    {preview ? (
                                        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-2xl">
                                            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                        </div>
                                    ) : (
                                        <div className="text-center space-y-4 py-12">
                                            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto text-white/70 group-hover:bg-purple-500/20 group-hover:text-purple-400 transition-colors">
                                                <ImageIcon className="w-8 h-8" />
                                            </div>
                                            <div>
                                                <p className="text-white/80 font-medium text-lg">Suelta tu foto aquí</p>
                                                <p className="text-sm text-white/40 mt-1">JPEG, PNG o WebP, max 10MB</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-5">
                                <div>
                                    <label className="block text-sm font-medium text-white/60 mb-2">Nombre del Producto <span className="text-white/30">(Opcional — la IA lo inferirá)</span></label>
                                    <input
                                        type="text"
                                        value={productName}
                                        onChange={(e) => setProductName(e.target.value)}
                                        placeholder="Ej. Flan de chocolate"
                                        className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-white/60 mb-2">Descripción <span className="text-white/30">(Opcional — la IA la generará)</span></label>
                                    <textarea
                                        value={productDescription}
                                        onChange={(e) => setProductDescription(e.target.value)}
                                        placeholder="Ej. Delicioso flan hecho con receta artesanal, cremoso y lleno de sabor."
                                        rows={3}
                                        className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-white/60 mb-2">Precio de Venta</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/40">$</div>
                                        <input
                                            type="text"
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
                                            placeholder="299.00"
                                            className="w-full bg-black/50 border border-white/10 rounded-xl py-4 pl-8 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">{error}</div>}

                            <button
                                onClick={handleGenerate}
                                disabled={loading || !file}
                                className={`w-full py-4 rounded-xl flex items-center justify-center gap-2 font-semibold text-lg transition-all duration-300 ${loading || !file
                                    ? 'bg-white/5 text-white/40 cursor-not-allowed border-white/10 border'
                                    : 'bg-white text-black hover:bg-gray-100 hover:scale-[1.02] shadow-[0_0_40px_rgba(255,255,255,0.2)]'
                                    }`}
                            >
                                {loading ? <><Loader2 className="w-6 h-6 animate-spin" /> Procesando Edge AI...</> : <><Sparkles className="w-5 h-5" /> Generar Activo Completo</>}
                            </button>
                        </div>

                        {/* Right Column: Active Output */}
                        <div className={`flex flex-col border border-white/10 rounded-3xl overflow-hidden transition-all duration-700 bg-white/[0.02] backdrop-blur-md ${result ? 'opacity-100' : 'opacity-40 grayscale pointer-events-none'}`}>
                            <div className="p-4 border-b border-white/5 bg-white/5 flex items-center">
                                <span className="text-sm font-medium text-white/60">Anuncio Dinámico & Landing</span>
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
                                            <p className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-2">
                                                {result.metadata_ia.nombre_producto}
                                            </p>
                                        )}
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex-1">
                                                <input
                                                    disabled={!isEditing}
                                                    value={editDescription}
                                                    onChange={(e) => setEditDescription(e.target.value)}
                                                    className={`w-full bg-transparent text-lg text-white font-serif italic leading-relaxed focus:outline-none focus:ring-1 focus:ring-purple-500 rounded-lg p-1 transition-all ${isEditing ? 'border border-white/20 bg-white/5' : 'border border-transparent'}`}
                                                />
                                                <div className="flex items-center gap-2 mt-2">
                                                    <span className="text-sm text-white/50">$</span>
                                                    <input
                                                        disabled={!isEditing}
                                                        value={editPrice}
                                                        onChange={(e) => setEditPrice(e.target.value)}
                                                        className={`w-24 bg-transparent text-sm text-white font-bold focus:outline-none focus:ring-1 focus:ring-purple-500 rounded-lg p-1 transition-all ${isEditing ? 'border border-white/20 bg-white/5' : 'border border-transparent'}`}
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
                                                <LinkIcon className="w-4 h-4 text-purple-400" />
                                                <span className="text-xs font-mono text-white/50 truncate w-full">
                                                    {typeof window !== 'undefined' ? window.location.origin : ''}/p/{result.landing_page_slug}
                                                </span>
                                            </div>

                                            <div className="flex w-full items-start gap-4 bg-white/5 p-4 rounded-xl border border-white/10">
                                                <div className="bg-white p-2 rounded-lg shrink-0">
                                                    <QRCodeSVG value={`${typeof window !== 'undefined' ? window.location.origin : ''}/p/${result.landing_page_slug}`} size={64} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-white mb-2">Ecosistema Listo</p>
                                                    <Link
                                                        href={`/p/${result.landing_page_slug}`}
                                                        target="_blank"
                                                        className="inline-flex items-center gap-2 text-xs font-bold bg-white text-black px-4 py-2 rounded-lg hover:opacity-80 transition-opacity"
                                                    >
                                                        <ExternalLink className="w-3 h-3" />
                                                        Visitar Landing O2O
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center h-full min-h-[400px]">
                                    <LayoutDashboard className="w-16 h-16 text-white/10 mb-6" />
                                    <h3 className="text-xl font-medium text-white/40 mb-2">Panel Virtual en Espera</h3>
                                    <p className="text-sm text-white/20">Tu activo optimizado aparecerá aquí con su landing page y QR en segundos.</p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* History Gallery */}
                    {history.length > 0 && (
                        <section className="mt-16 pt-16 border-t border-white/10">
                            <div className="flex items-center gap-3 mb-8">
                                <History className="w-6 h-6 text-purple-400" />
                                <h2 className="text-2xl font-bold tracking-tight">Galería de Inventario</h2>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                {history.map((item) => {
                                    const clicksCount = item.metricas_clicks?.length || 0;
                                    return (
                                        <Link href={`/p/${item.landing_page_slug}`} target="_blank" key={item.id} className="group flex flex-col items-start space-y-3 cursor-pointer">
                                            <div className="relative w-full aspect-square rounded-2xl overflow-hidden border border-white/10 group-hover:border-purple-500/50 transition-colors">
                                                <img src={item.asset_renderizado_url} alt="Historic render" className="w-full h-full object-cover" />

                                                {/* Metrics Badge */}
                                                <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5 shadow-lg">
                                                    <MousePointerClick className="w-3 h-3 text-green-400" />
                                                    <span className="text-xs font-bold text-white">{clicksCount}</span>
                                                </div>

                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                                                    <ExternalLink className="w-8 h-8 text-white" />
                                                </div>
                                            </div>
                                            <div className="w-full">
                                                <p className="text-xs font-medium text-white/60 truncate w-full">ID P-{item.landing_page_slug.toUpperCase()}</p>
                                                <p className="font-bold text-white text-sm">${item.precio_original}</p>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                </div>

                {/* Mobile Bottom Navigation */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-6 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-white">
                        <LayoutDashboard className="w-5 h-5 text-purple-400" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Nuevo</span>
                    </Link>
                    <Link href="/inventory" className="flex flex-col items-center gap-1 text-white/50">
                        <Package className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Inventario</span>
                    </Link>
                    <Link href="/metrics" className="flex flex-col items-center gap-1 text-white/50">
                        <BarChart className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Métricas</span>
                    </Link>
                    <Link href="/settings" className="flex flex-col items-center gap-1 text-white/50">
                        <SettingsIcon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Ajustes</span>
                    </Link>
                </nav>
            </main>
        </div>
    );
}
