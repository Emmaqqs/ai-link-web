"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, LogOut, PackageSearch, Sparkles, MousePointerClick, Edit3, ExternalLink, Loader2, Check, BarChart, MessageSquare, Timer } from "lucide-react";

export default function Inventory() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [loadingInitial, setLoadingInitial] = useState(true);

    // Edit Management
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editPrice, setEditPrice] = useState("");
    const [editDesc, setEditDesc] = useState("");
    const [editName, setEditName] = useState("");
    const [isSaving, setIsSaving] = useState(false);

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
            console.error(err);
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

        if (data) setHistory(data);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
    };

    const handleStartEdit = (item: any) => {
        setEditingId(item.id);
        setEditPrice(item.precio_original.toString());
        setEditDesc(item.copy_generado);
        setEditName(item.metadata_ia?.nombre_producto || "");
    };

    const handleSaveEdit = async (item: any) => {
        setIsSaving(true);
        try {
            const res = await fetch("/api/update-product", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: item.id,
                    newPrice: editPrice,
                    newDescription: editDesc,
                    imageUrl: item.imagen_original_url,
                    newName: editName
                }),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Ocurrió un error al actualizar.");

            // Mantener sus conteos de clicks existentes durante el re-render
            const prevClickData = history.find(i => i.id === item.id)?.metricas_clicks || [];
            const updatedElement = { ...json.data, metricas_clicks: prevClickData };

            setHistory(history.map(i => i.id === item.id ? updatedElement : i));
            setEditingId(null);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    // Flash Sale Logic
    const [configuringFlashSaleId, setConfiguringFlashSaleId] = useState<string | null>(null);
    const [flashDiscount, setFlashDiscount] = useState("20");
    const [flashDuration, setFlashDuration] = useState("24");
    const [flashSaleId, setFlashSaleId] = useState<string | null>(null);

    const handleFlashSale = async (item: any) => {
        setFlashSaleId(item.id);
        try {
            const res = await fetch("/api/action-flash-sale", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: item.id,
                    discountPercent: flashDiscount,
                    durationHours: flashDuration
                }),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Error al aplicar Oferta Flash");

            // Update UI State instantly preserving clicks
            setHistory(history.map(i => i.id === item.id && json.data ? { ...i, metadata_ia: json.data.metadata_ia } : i));

            setConfiguringFlashSaleId(null);
        } catch (error: any) {
            alert(error.message);
        } finally {
            setFlashSaleId(null);
        }
    };

    // Social Media AI Generator
    const [generatingPostId, setGeneratingPostId] = useState<string | null>(null);
    const [generatedPosts, setGeneratedPosts] = useState<Record<string, string>>({});

    const handleGeneratePost = async (item: any) => {
        setGeneratingPostId(item.id);
        const currentPrice = item.metadata_ia?.flash_sale_active ? item.metadata_ia.flash_sale_price : item.precio_original;

        try {
            const res = await fetch('/api/generate-post', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageUrl: item.imagen_original_url,
                    price: currentPrice,
                    productName: item.metadata_ia?.nombre_producto,
                    businessName: profile?.nombre_negocio,
                    slug: item.landing_page_slug
                })
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Error al generar el copy");

            setGeneratedPosts(prev => ({ ...prev, [item.id]: json.postCopy }));
        } catch (error: any) {
            alert(error.message);
        } finally {
            setGeneratingPostId(null);
        }
    }

    const handleCopyPost = (postId: string) => {
        navigator.clipboard.writeText(generatedPosts[postId]);
        alert("¡Copiado al portapapeles! Listo para pegar en Instagram/Facebook.");
    }

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }

    // Calcular Métricas Globales
    const totalProducts = history.length;
    const totalClicks = history.reduce((acc, item) => acc + (item.metricas_clicks?.length || 0), 0);
    const topProduct = [...history].sort((a, b) => (b.metricas_clicks?.length || 0) - (a.metricas_clicks?.length || 0))[0];

    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/10 bg-black/50 backdrop-blur-xl p-6 flex flex-col">
                <div className="flex items-center gap-3 mb-12">
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold tracking-tight text-xl">AI-Link</span>
                </div>

                <nav className="flex-1 space-y-2">
                    <Link href="/dashboard" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <LayoutDashboard className="w-5 h-5" />
                        Workspace
                    </Link>
                    <Link href="/inventory" className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-white font-medium transition-colors">
                        <BarChart className="w-5 h-5" />
                        Métricas e Inventario
                    </Link>
                </nav>

                <div className="mt-8 pt-8 border-t border-white/10">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden">
                            <span className="font-bold text-white/50">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>
                        </div>
                        <div className="overflow-hidden">
                            <p className="font-medium text-sm text-white truncate">{profile?.nombre_negocio}</p>
                            <p className="text-xs text-white/40 truncate">{user?.email}</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-white/50 hover:bg-white/5 rounded-xl transition-colors text-sm font-medium">
                        <LogOut className="w-4 h-4" />
                        Cerrar Sesión
                    </button>
                </div>
            </aside>

            <main className="flex-1 overflow-y-auto relative p-8 md:p-12">
                <div className="max-w-7xl mx-auto">
                    <header className="flex justify-between items-end mb-8">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight mb-2">Inventario & Métricas</h1>
                            <p className="text-white/50">Administra todos tus ecosistemas digitales desde un solo lugar.</p>
                        </div>
                    </header>

                    {/* Metrics Dashboard */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                        <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                            <p className="text-white/50 text-sm font-medium mb-2">Total de Productos Guardados</p>
                            <p className="text-4xl font-black text-white">{totalProducts}</p>
                        </div>
                        <div className="bg-gradient-to-br from-purple-500/10 to-transparent border border-purple-500/20 p-6 rounded-3xl">
                            <p className="text-purple-300/70 text-sm font-medium mb-2 flex flex-row items-center gap-2"><MousePointerClick className="w-4 h-4" />Clicks Absolutos Registrados</p>
                            <p className="text-4xl font-black text-white">{totalClicks}</p>
                        </div>
                        <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                            <p className="text-white/50 text-sm font-medium mb-2">Producto Estrella</p>
                            {topProduct && topProduct.metricas_clicks?.length > 0 ? (
                                <div>
                                    <p className="text-base font-bold text-white truncate">{topProduct.metadata_ia?.nombre_producto || 'ID: P-' + topProduct.landing_page_slug.toUpperCase()}</p>
                                    <p className="text-sm text-green-400 font-medium">{topProduct.metricas_clicks.length} iteraciones de compra</p>
                                </div>
                            ) : (
                                <p className="text-white/30 text-sm italic">Sin datos suficientes</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {history.map((item) => {
                            const clicksCount = item.metricas_clicks?.length || 0;
                            const isEd = editingId === item.id;

                            return (
                                <div key={item.id} className="group flex flex-col items-start bg-white/[0.02] border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all">

                                    {/* Image Thumbnail */}
                                    <div className="relative w-full aspect-square border-b border-white/10">
                                        <img src={item.asset_renderizado_url} alt="Historic render" className="w-full h-full object-cover" />
                                        <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2 shadow-lg z-10">
                                            <MousePointerClick className="w-4 h-4 text-green-400" />
                                            <span className="text-sm font-bold text-white">{clicksCount}</span>
                                        </div>
                                        <Link href={`/p/${item.landing_page_slug}`} target="_blank" className="absolute inset-0 z-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                            <ExternalLink className="w-10 h-10 text-white" />
                                        </Link>
                                    </div>

                                    {/* Details & Edit panel */}
                                    <div className="p-6 w-full space-y-4">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex flex-col">
                                                {isEd ? (
                                                    <input
                                                        value={editName}
                                                        onChange={(e) => setEditName(e.target.value)}
                                                        placeholder="Nombre del Producto"
                                                        className="w-full bg-black/50 border border-purple-500/50 rounded-lg p-1 text-sm font-bold text-white focus:outline-none mb-1"
                                                    />
                                                ) : (
                                                    <p className="font-bold text-white text-lg">{item.metadata_ia?.nombre_producto || 'Sin Nombre'}</p>
                                                )}
                                                <p className="text-xs font-mono font-medium text-white/40">ID: P-{item.landing_page_slug.toUpperCase()}</p>
                                            </div>
                                            <button
                                                onClick={() => isEd ? handleSaveEdit(item) : handleStartEdit(item)}
                                                disabled={isSaving && isEd}
                                                className={`p-2 rounded-lg transition-colors ${isEd ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'}`}
                                            >
                                                {isSaving && isEd ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                                    isEd ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>

                                        <div>
                                            {isEd ? (
                                                <textarea
                                                    value={editDesc}
                                                    onChange={(e) => setEditDesc(e.target.value)}
                                                    className="w-full bg-black/50 border border-purple-500/50 rounded-xl p-3 text-sm text-white focus:outline-none mb-3 resize-none h-20"
                                                />
                                            ) : (
                                                <p className="text-sm text-white/80 line-clamp-2 leading-relaxed h-[42px] mb-3">{item.copy_generado}</p>
                                            )}

                                            <div className="flex items-center gap-2 px-3 py-2 bg-black/30 rounded-lg border border-white/5 w-fit">
                                                <span className="text-white/40">$</span>
                                                {isEd ? (
                                                    <input
                                                        value={editPrice}
                                                        onChange={(e) => setEditPrice(e.target.value)}
                                                        className="w-20 bg-transparent text-white font-bold focus:outline-none"
                                                    />
                                                ) : (
                                                    <span className="font-bold text-white">{item.precio_original}</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Flash Sale Trigger */}
                                        <div className="mt-4 pt-4 border-t border-white/5 w-full">
                                            {item.metadata_ia?.flash_sale_active ? (
                                                <div className="w-full bg-red-500/10 border border-red-500/30 rounded-xl py-3 px-4 flex flex-col items-center justify-center gap-1 text-red-400 text-sm">
                                                    <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
                                                        <Timer className="w-4 h-4" />
                                                        Oferta Flash Activa ({item.metadata_ia.flash_sale_discount}%)
                                                    </div>
                                                    <p className="text-xs text-red-400/70">Precio rebajado temporalmente en tu web pública.</p>
                                                </div>
                                            ) : configuringFlashSaleId === item.id ? (
                                                <div className="w-full bg-black/40 border border-red-500/40 rounded-xl p-4 flex flex-col gap-3">
                                                    <p className="text-xs text-red-400 font-bold uppercase mb-1 flex items-center gap-1"><Timer className="w-3 h-3" /> Configurar Venta Flash</p>
                                                    <div className="flex gap-2">
                                                        <div className="flex-1">
                                                            <label className="text-xs text-white/50 mb-1 block">Descuento (%)</label>
                                                            <input type="number" min="1" max="99" value={flashDiscount} onChange={e => setFlashDiscount(e.target.value)} className="w-full bg-black border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-red-500/50" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <label className="text-xs text-white/50 mb-1 block">Duración (hrs)</label>
                                                            <input type="number" min="1" max="72" value={flashDuration} onChange={e => setFlashDuration(e.target.value)} className="w-full bg-black border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-red-500/50" />
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2 mt-2">
                                                        <button onClick={() => setConfiguringFlashSaleId(null)} className="flex-[0.8] bg-white/5 hover:bg-white/10 text-white rounded-lg py-2 text-xs font-bold transition">Cancelar</button>
                                                        <button onClick={() => handleFlashSale(item)} disabled={flashSaleId === item.id} className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-lg py-2 text-xs font-bold transition flex justify-center items-center">
                                                            {flashSaleId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Lanzar Venta"}
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setConfiguringFlashSaleId(item.id);
                                                        setFlashDiscount("20");
                                                        setFlashDuration("24");
                                                    }}
                                                    className="w-full bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/30 rounded-xl py-3 px-4 flex items-center justify-center gap-2 transition-all font-medium text-white/70 hover:text-red-400 text-sm"
                                                >
                                                    <Timer className="w-4 h-4" />
                                                    Lanzar Oferta Flash Customizada
                                                </button>
                                            )}
                                        </div>

                                        {/* Social Media Gen Box */}
                                        <div className="mt-4 pt-4 border-t border-white/5 w-full">
                                            {!generatedPosts[item.id] ? (
                                                <button
                                                    onClick={() => handleGeneratePost(item)}
                                                    disabled={generatingPostId === item.id}
                                                    className="w-full bg-gradient-to-r from-purple-500/20 to-pink-500/20 hover:from-purple-500/30 hover:to-pink-500/30 border border-purple-500/30 rounded-xl py-3 px-4 flex items-center justify-center gap-2 transition-all font-medium text-purple-300 text-sm"
                                                >
                                                    {generatingPostId === item.id ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <>
                                                            <MessageSquare className="w-4 h-4" />
                                                            Generar Post Social Media
                                                        </>
                                                    )}
                                                </button>
                                            ) : (
                                                <div className="w-full bg-black/40 border border-purple-500/30 rounded-xl p-4">
                                                    <div className="flex items-center gap-2 mb-3 text-purple-400">
                                                        <Sparkles className="w-4 h-4" />
                                                        <span className="text-xs font-bold uppercase tracking-wider">Post Generado</span>
                                                    </div>
                                                    <p className="text-sm text-white/80 whitespace-pre-wrap leading-relaxed mb-4">{generatedPosts[item.id]}</p>
                                                    <button
                                                        onClick={() => handleCopyPost(item.id)}
                                                        className="w-full bg-white text-black font-bold py-2 rounded-lg text-sm transition-transform hover:scale-[1.02]"
                                                    >
                                                        Copiar para Publicar
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {history.length === 0 && (
                        <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/10">
                            <PackageSearch className="w-16 h-16 text-white/20 mx-auto mb-4" />
                            <p className="text-white/60">Aún no hay productos en el inventario.</p>
                            <Link href="/dashboard" className="text-purple-400 font-medium text-sm mt-2 max-inline-block hover:underline">Ir a crear el primero</Link>
                        </div>
                    )}

                </div>
            </main>
        </div>
    );
}
