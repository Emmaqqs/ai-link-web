"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, LogOut, PackageSearch, Sparkles, MousePointerClick, Edit3, ExternalLink, Loader2, Check, BarChart, MessageSquare, Timer, Printer, BrainCircuit, Download, ImagePlus, Share2, Copy, Image as ImageIcon, Palette, Package, Settings as SettingsIcon, Trash2, Camera } from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";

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
    const [editFile, setEditFile] = useState<File | null>(null);
    const [editFilePreview, setEditFilePreview] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // AI Social Media Assets
    const [generatingPostId, setGeneratingPostId] = useState<string | null>(null);
    const [generatedPosts, setGeneratedPosts] = useState<{ [key: string]: string }>({});
    const [generatingScriptId, setGeneratingScriptId] = useState<string | null>(null);
    const [generatedScripts, setGeneratedScripts] = useState<{ [key: string]: string }>({});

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
        setEditFile(null);
        setEditFilePreview(null);
    };

    const handleSaveEdit = async (item: any) => {
        setIsSaving(true);
        try {
            let uploadedImageUrl = item.imagen_original_url;

            if (editFile) {
                const fileExt = editFile.name.split(".").pop();
                const fileName = `producto_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
                const filePath = `mvp/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from("products")
                    .upload(filePath, editFile, { cacheControl: "3600", upsert: false });

                if (uploadError) throw new Error("Error subiendo nueva foto: " + uploadError.message);

                const { data: publicData } = supabase.storage
                    .from("products")
                    .getPublicUrl(filePath);

                uploadedImageUrl = publicData.publicUrl;
            }

            const res = await fetch("/api/update-product", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: item.id,
                    newPrice: editPrice,
                    newDescription: editDesc,
                    imageUrl: uploadedImageUrl,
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
            setEditFile(null);
            setEditFilePreview(null);
        } catch (err: any) {
            alert(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Estás seguro de que quieres eliminar este producto?")) return;
        try {
            const res = await fetch(`/api/delete-product?id=${id}`, {
                method: "DELETE",
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Ocurrió un error al eliminar.");

            setHistory(history.filter(i => i.id !== id));
        } catch (err: any) {
            alert(err.message);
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
    // No redundant declarations here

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
                    location: profile?.ubicacion,
                    aiContext: profile?.contexto_ia,
                    slug: item.landing_page_slug,
                    origin: window.location.origin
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

    const handleGenerateScript = async (item: any) => {
        setGeneratingScriptId(item.id);
        const currentPrice = item.metadata_ia?.flash_sale_active ? item.metadata_ia.flash_sale_price : item.precio_original;

        try {
            const res = await fetch('/api/generate-script', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productName: item.metadata_ia?.nombre_producto,
                    price: currentPrice,
                    businessName: profile?.nombre_negocio,
                    location: profile?.ubicacion,
                    aiContext: profile?.contexto_ia,
                    description: item.copy_generado
                })
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Error al el guion");

            setGeneratedScripts(prev => ({ ...prev, [item.id]: json.script }));
        } catch (error: any) {
            alert(error.message);
        } finally {
            setGeneratingScriptId(null);
        }
    }

    const handleCopyPost = (postId: string) => {
        navigator.clipboard.writeText(generatedPosts[postId]);
        alert("¡Copiado! Listo para pegar en Instagram/Facebook.");
    }

    const handleCopyScript = (postId: string) => {
        navigator.clipboard.writeText(generatedScripts[postId]);
        alert("¡Guion Copiado! Prepárate para grabar tu Reel/TikTok.");
    }

    const handleCopyImageOnly = async (item: any) => {
        try {
            const res = await fetch(`/api/proxy-image?url=${encodeURIComponent(item.asset_renderizado_url)}`);
            const blob = await res.blob();

            // Convert to clean PNG to respect clipboard restrictions on Windows/Chrome
            const imageBitmap = await createImageBitmap(blob);
            const canvas = document.createElement('canvas');
            canvas.width = imageBitmap.width;
            canvas.height = imageBitmap.height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(imageBitmap, 0, 0);

            canvas.toBlob(async (pngBlob) => {
                if (!pngBlob) return;
                try {
                    await navigator.clipboard.write([
                        new ClipboardItem({ 'image/png': pngBlob })
                    ]);
                    alert("¡Imagen copiada! Puedes pegarla directamente en WhatsApp, Facebook, etc.");
                } catch (e) {
                    alert("Tu navegador no permite copiar imágenes directamente.");
                }
            }, 'image/png');
        } catch (error) {
            console.error(error);
            alert("Error al intentar copiar la imagen.");
        }
    }

    const handleNativeShare = async (item: any, text: string) => {
        try {
            if (navigator.share) {
                // Compartir TODO como texto unificado. Windows y algunas apps descartan el 'text' si pasamos un parámetro 'url' por separado.
                await navigator.share({
                    title: item.metadata_ia?.nombre_producto || 'Producto en Oferta',
                    text: text + `\n\n👇 ¡Pídelo ahora mismo aquí!\n${window.location.origin}/p/${item.landing_page_slug}`
                });
            } else {
                alert("Tu dispositivo o navegador no soporta compartir nativamente. Usa el botón de copiar.");
            }
        } catch (error: any) {
            if (error.name !== 'AbortError') {
                console.error("Error al compartir:", error);
            }
        }
    }

    // Advanced Social Media Actions
    const [isExportingZip, setIsExportingZip] = useState(false);

    const handleGenerateCombo = () => {
        if (selectedForPrint.length < 2) {
            alert("Para generar un Combo Rápido usando IA debes seleccionar al menos 2 productos.");
            return;
        }
        window.open(`/combo?ids=${selectedForPrint.join(',')}`, "_blank");
    }

    const handleExportZip = async () => {
        setIsExportingZip(true);
        try {
            const zip = new JSZip();
            let csvContent = "Id_Sistema,Nombre_Producto,Precio_Regular,Precio_Oferta_Activo,Link_Compra,Copy_Persuasivo\n";

            for (let i = 0; i < selectedForPrint.length; i++) {
                const id = selectedForPrint[i];
                const product = history.find(p => p.id === id);
                if (!product) continue;

                // Download image proxy avoiding CORS
                const res = await fetch(`/api/proxy-image?url=${encodeURIComponent(product.asset_renderizado_url)}`);
                const blob = await res.blob();

                zip.file(`Producto_${i + 1}_${product.landing_page_slug}.jpg`, blob);

                const isFlashSale = product.metadata_ia?.flash_sale_active;
                const price = isFlashSale ? product.metadata_ia.flash_sale_price : product.precio_original;
                const name = (product.metadata_ia?.nombre_producto || `Producto ${i + 1}`).replace(/,/g, '');
                const copy = (product.copy_generado || "").replace(/,/g, ' ').replace(/\n/g, ' ');
                const u = `${window.location.origin}/p/${product.landing_page_slug}`;

                csvContent += `"${product.id}","${name}","${product.precio_original}","${price}","${u}","${copy}"\n`;
            }

            zip.file("Calendario_Social.csv", csvContent);
            const zipBlob = await zip.generateAsync({ type: "blob" });
            saveAs(zipBlob, "RedesSociales_Pack_AiLink.zip");

        } catch (e: any) {
            alert("Error al exportar: " + e.message);
        } finally {
            setIsExportingZip(false);
        }
    }

    // Catalog Print Selection
    const [selectedForPrint, setSelectedForPrint] = useState<string[]>([]);

    const togglePrintSelection = (id: string) => {
        setSelectedForPrint(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleSelectAll = () => {
        if (selectedForPrint.length === history.length) {
            setSelectedForPrint([]);
        } else {
            setSelectedForPrint(history.map(item => item.id));
        }
    };

    // Simplified Inventory View: Metrics moved to /metrics

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }


    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            {/* Mobile Header */}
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

            {/* Desktop Sidebar */}
            <aside className="hidden md:flex w-64 border-r border-white/10 bg-black/50 backdrop-blur-xl p-6 flex-col sticky top-0 h-screen">
                <div className="flex items-center gap-3 mb-12">
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold tracking-tight text-xl">AI-Link</span>
                </div>

                <nav className="flex-1 space-y-2">
                    <Link href="/dashboard" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <LayoutDashboard className="w-5 h-5" />
                        Nuevo Producto
                    </Link>
                    <Link href="/inventory" className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-white font-medium transition-colors">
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

                <div className="mt-8 pt-8 border-t border-white/10 font-medium">
                    <div className="flex items-center gap-3 mb-6">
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

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                <div className="max-w-7xl mx-auto">
                    <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 mb-8">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight mb-2">Mi Inventario</h1>
                            <p className="text-white/50">Gestiona tus productos y genera activos de marketing.</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3">
                            {history.length > 0 && (
                                <button
                                    onClick={handleSelectAll}
                                    className={`border px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${selectedForPrint.length === history.length
                                        ? 'bg-purple-600 border-purple-500 text-white'
                                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-white/80'
                                        }`}
                                >
                                    <Check className="w-4 h-4" />
                                    {selectedForPrint.length === history.length ? 'Deseleccionar Todos' : 'Seleccionar Todos'}
                                </button>
                            )}
                            <button
                                onClick={() => {
                                    const url = `${window.location.origin}/store/${profile?.id}`;
                                    navigator.clipboard.writeText(url);
                                    alert("¡Link de Catálogo Copiado! Ponlo en tu Bio de Instagram.");
                                }}
                                className="bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                            >
                                <ExternalLink className="w-4 h-4 text-purple-400" />
                                Link de mi Tienda Bio
                            </button>
                        </div>
                    </header>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {history.map((item) => {
                            const clicksCount = item.metricas_clicks?.length || 0;
                            const isEd = editingId === item.id;

                            return (
                                <div key={item.id} className="group flex flex-col items-start bg-white/[0.02] border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all">

                                    {/* Image Thumbnail */}
                                    <div className="relative w-full aspect-square border-b border-white/10 group/img">
                                        <div className="absolute top-4 left-4 z-20">
                                            <input
                                                type="checkbox"
                                                checked={selectedForPrint.includes(item.id)}
                                                onChange={() => togglePrintSelection(item.id)}
                                                className="w-5 h-5 rounded cursor-pointer accent-purple-500 shadow-xl"
                                                title="Añadir a Menú para Imprimir"
                                            />
                                        </div>
                                        <img src={isEd && editFilePreview ? editFilePreview : item.asset_renderizado_url} alt="Historic render" className="w-full h-full object-cover" />

                                        {/* Status Tags */}
                                        <div className="absolute top-4 right-4 flex flex-col items-end gap-2 z-10">
                                            <div className="bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2 shadow-lg">
                                                <MousePointerClick className="w-4 h-4 text-green-400" />
                                                <span className="text-sm font-bold text-white">{clicksCount}</span>
                                            </div>
                                        </div>

                                        {isEd && (
                                            <div className="absolute inset-0 bg-black/60 z-15 flex items-center justify-center p-4">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    id={`file-${item.id}`}
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        if (e.target.files && e.target.files[0]) {
                                                            const file = e.target.files[0];
                                                            setEditFile(file);
                                                            setEditFilePreview(URL.createObjectURL(file));
                                                        }
                                                    }}
                                                />
                                                <label htmlFor={`file-${item.id}`} className="cursor-pointer flex flex-col items-center gap-2 text-white bg-black/50 p-4 rounded-xl border border-white/20 hover:bg-white/10 transition-colors">
                                                    <Camera className="w-8 h-8 opacity-80" />
                                                    <span className="text-xs font-bold text-center">Cambiar Foto</span>
                                                </label>
                                            </div>
                                        )}

                                        {/* Hover Overlay Actions */}
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-[2px]">
                                            <Link href={`/p/${item.landing_page_slug}`} target="_blank" className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center border border-white/20 transition-all shadow-xl" title="Abrir Landing">
                                                <ExternalLink className="w-5 h-5 text-white" />
                                            </Link>
                                            <Link href={`/print/${item.landing_page_slug}`} target="_blank" className="w-12 h-12 bg-purple-500/80 hover:bg-purple-500 rounded-full flex items-center justify-center border border-purple-400/50 transition-all shadow-xl" title="Imprimir Display (O2O)">
                                                <Printer className="w-5 h-5 text-white" />
                                            </Link>
                                        </div>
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
                                            <div className="flex gap-1 items-center">
                                                <button
                                                    onClick={() => isEd ? handleSaveEdit(item) : handleStartEdit(item)}
                                                    disabled={isSaving && isEd}
                                                    className={`p-2 rounded-lg transition-colors ${isEd ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'}`}
                                                >
                                                    {isSaving && isEd ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                                        isEd ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />
                                                    )}
                                                </button>
                                                {!isEd && (
                                                    <button
                                                        onClick={() => handleDelete(item.id)}
                                                        className="p-2 rounded-lg transition-colors bg-white/5 text-red-400 hover:text-red-500 hover:bg-red-500/10"
                                                        title="Eliminar producto"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                                {isEd && (
                                                    <button
                                                        onClick={() => {
                                                            setEditingId(null);
                                                            setEditFile(null);
                                                            setEditFilePreview(null);
                                                        }}
                                                        disabled={isSaving}
                                                        className="px-2 py-1 text-xs rounded-lg transition-colors bg-white/5 text-white/40 hover:text-white hover:bg-white/10"
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                            </div>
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
                                        {/* Social Media Assets (Post / Script / Banner) */}
                                        <div className="mt-4 pt-4 border-t border-white/5 w-full">
                                            <div className="flex flex-col gap-3 w-full">
                                                {!generatedPosts[item.id] && !generatedScripts[item.id] ? (
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                        <button
                                                            onClick={() => handleGeneratePost(item)}
                                                            disabled={generatingPostId === item.id}
                                                            className="bg-white text-black font-bold py-3 rounded-xl text-xs transition-transform hover:scale-[1.02] flex items-center justify-center gap-2 disabled:opacity-50"
                                                        >
                                                            {generatingPostId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                                            Generar Copy Post
                                                        </button>
                                                        <button
                                                            onClick={() => handleGenerateScript(item)}
                                                            disabled={generatingScriptId === item.id}
                                                            className="bg-purple-600 text-white font-bold py-3 rounded-xl text-xs transition-transform hover:scale-[1.02] flex items-center justify-center gap-2 disabled:opacity-50"
                                                        >
                                                            {generatingScriptId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                                                            Guion TikTok/Reels
                                                        </button>
                                                        <Link
                                                            href={`/banner?id=${item.id}`}
                                                            className="col-span-full border border-white/20 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl text-xs transition-all flex items-center justify-center gap-2"
                                                        >
                                                            <Palette className="w-4 h-4" /> Diseñar Banner Publicitario
                                                        </Link>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-4">
                                                        {generatedPosts[item.id] && (
                                                            <div className="w-full bg-black/40 border border-purple-500/30 rounded-xl p-4">
                                                                <div className="flex items-center gap-2 mb-3 text-purple-400">
                                                                    <Sparkles className="w-4 h-4" />
                                                                    <span className="text-xs font-bold uppercase tracking-wider">Post Generado</span>
                                                                </div>
                                                                <p className="text-xs text-white/80 whitespace-pre-wrap leading-relaxed mb-4">{generatedPosts[item.id]}</p>
                                                                <div className="flex gap-2">
                                                                    <button onClick={() => handleCopyPost(item.id)} className="flex-1 bg-white text-black font-bold py-2 rounded-lg text-xs flex items-center justify-center gap-2">Copiar Post</button>
                                                                    <button onClick={() => handleCopyImageOnly(item)} className="bg-white/10 text-white font-bold py-2 px-3 rounded-lg text-xs"><ImageIcon className="w-4 h-4" /></button>
                                                                    <button onClick={() => handleNativeShare(item, generatedPosts[item.id])} className="bg-purple-600 text-white font-bold py-2 px-3 rounded-lg text-xs"><Share2 className="w-4 h-4" /></button>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {generatedScripts[item.id] && (
                                                            <div className="w-full bg-black/40 border border-green-500/30 rounded-xl p-4">
                                                                <div className="flex items-center gap-2 mb-3 text-green-400">
                                                                    <BrainCircuit className="w-4 h-4" />
                                                                    <span className="text-xs font-bold uppercase tracking-wider">Guion TikTok (15s)</span>
                                                                </div>
                                                                <p className="text-[11px] text-white/60 whitespace-pre-wrap leading-tight mb-4 ">{generatedScripts[item.id]}</p>
                                                                <button onClick={() => handleCopyScript(item.id)} className="w-full bg-green-600/20 hover:bg-green-600/40 text-green-400 font-bold py-2 rounded-lg text-xs border border-green-500/30 transition-all font-mono">Copiar Guion Técnico</button>
                                                            </div>
                                                        )}
                                                        <button onClick={() => { setGeneratedPosts(p => { const n = { ...p }; delete n[item.id]; return n }); setGeneratedScripts(s => { const n = { ...s }; delete n[item.id]; return n }); }} className="text-xs text-white/30 hover:underline">Generar otros activos...</button>
                                                    </div>
                                                )}
                                            </div>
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
                {/* Mobile Bottom Navigation */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-6 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-white/50 ">
                        <LayoutDashboard className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Nuevo</span>
                    </Link>
                    <Link href="/inventory" className="flex flex-col items-center gap-1 text-white">
                        <Package className="w-5 h-5 text-purple-400" />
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

            {/* Floating selected bar for Print Catalog Menu */}
            {selectedForPrint.length > 0 && (
                <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 bg-purple-600/90 backdrop-blur-md text-white px-4 md:px-8 py-3 md:py-4 rounded-3xl md:rounded-full shadow-2xl flex flex-wrap md:flex-nowrap justify-center items-center gap-3 md:gap-6 z-40 animate-in slide-in-from-bottom border border-purple-400 max-w-[95vw]">
                    <span className="font-bold text-xs md:text-sm whitespace-nowrap">{selectedForPrint.length} producto(s)</span>

                    <div className="flex gap-2">
                        {selectedForPrint.length >= 2 && (
                            <button onClick={handleGenerateCombo} className="bg-pink-500 hover:bg-pink-600 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] md:text-sm hover:scale-105 transition-transform flex items-center gap-2">
                                <ImagePlus className="w-3 h-3 md:w-4 md:h-4" /> <span className="hidden xs:inline">Combo IA</span>
                            </button>
                        )}

                        <button onClick={handleExportZip} disabled={isExportingZip} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] md:text-sm hover:scale-105 transition-transform flex items-center gap-2 disabled:opacity-50">
                            {isExportingZip ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3 md:w-4 md:h-4" />} <span className="hidden xs:inline">ZIP</span>
                        </button>

                        <a href={`/print/catalog?ids=${selectedForPrint.join(',')}`} target="_blank" className="bg-white text-purple-900 font-bold px-3 py-1.5 rounded-xl text-[10px] md:text-sm hover:scale-105 transition-transform flex items-center gap-2">
                            <Printer className="w-3 h-3 md:w-4 md:h-4" /> <span className="hidden xs:inline">Imprimir</span>
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}
