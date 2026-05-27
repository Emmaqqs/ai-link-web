"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    Loader2,
    Sparkles,
    PackageSearch,
    ImagePlus,
    Download,
    Layers3,
    Printer,
    X,
    ExternalLink,
    Check,
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useInventory } from "@/hooks/useInventory";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { InventoryItem } from "@/components/InventoryItem";
import { ProductGallerySkeleton } from "@/components/ProductGallerySkeleton";
import { CatalogType, catalogService } from "@/lib/services/catalogs";

export default function Inventory() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [selectedForPrint, setSelectedForPrint] = useState<string[]>([]);
    const [isExportingZip, setIsExportingZip] = useState(false);
    const [showCatalogBuilder, setShowCatalogBuilder] = useState(false);
    const [creatingCatalog, setCreatingCatalog] = useState(false);
    const [catalogType, setCatalogType] = useState<CatalogType>("digital");
    const [catalogTemplate, setCatalogTemplate] = useState("premium");
    const [catalogTitle, setCatalogTitle] = useState("");
    const [createdCatalogUrl, setCreatedCatalogUrl] = useState("");
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 12;

    const {
        history,
        loading: loadingHistory,
        fetchHistory,
        updateProductOptimistic,
        deleteProduct,
        handleFlashSale
    } = useInventory(profile?.id);

    useEffect(() => {
        checkUser();
    }, []);

    useEffect(() => {
        if (profile?.id) {
            fetchHistory();
        }
    }, [profile, fetchHistory]);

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
                .order("created_at", { ascending: true })
                .limit(1);

            if (error) throw error;

            if (data?.[0]) {
                setProfile(data[0]);
            } else {
                router.push("/dashboard");
                return;
            }
        } catch (err: any) {
            console.error(err);
            router.push("/dashboard");
        } finally {
            setLoadingInitial(false);
        }
    };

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

    const handleExportZip = async () => {
        setIsExportingZip(true);
        try {
            const zip = new JSZip();
            let csvContent = "Id_Sistema,Nombre_Producto,Precio_Regular,Precio_Oferta_Activo,Link_Compra,Copy_Persuasivo\n";

            for (let i = 0; i < selectedForPrint.length; i++) {
                const id = selectedForPrint[i];
                const product = history.find(p => p.id === id);
                if (!product) continue;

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
            toast.success("¡ZIP Exportado con éxito!");
        } catch (e: any) {
            toast.error("Error al exportar: " + e.message);
        } finally {
            setIsExportingZip(false);
        }
    }

    const openCatalogBuilder = () => {
        setCreatedCatalogUrl("");
        setCatalogTitle(`${profile?.nombre_negocio || "Mi negocio"} - Catálogo`);
        setCatalogType("digital");
        setCatalogTemplate("premium");
        setShowCatalogBuilder(true);
    };

    const handleCreateCatalog = async () => {
        if (!profile?.id || selectedForPrint.length === 0) return;
        setCreatingCatalog(true);
        try {
            const catalog = await catalogService.createCatalog({
                negocio_id: profile.id,
                titulo: catalogTitle || `${profile.nombre_negocio} - Catálogo`,
                tipo: catalogType,
                template: catalogTemplate,
                product_ids: selectedForPrint,
                config: {
                    brandColor: profile.color_marca || "#FF4D00",
                    showPrices: true,
                    showQr: catalogType !== "wholesale",
                    showWholesale: catalogType === "wholesale",
                },
                is_public: true,
            });

            const targetUrl = catalog.tipo === "print"
                ? `/print/catalog?catalog=${catalog.slug}`
                : `/catalog/${catalog.slug}`;

            setCreatedCatalogUrl(targetUrl);
            toast.success("Catálogo creado");
        } catch (err: any) {
            toast.error("Error al crear catálogo: " + err.message);
        } finally {
            setCreatingCatalog(false);
        }
    };

    if (loadingInitial) {
        return <div className="min-h-screen bg-background flex items-center justify-center text-foreground"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    }

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-brand/5 blur-[120px] pointer-events-none" />

                <div className="max-w-7xl mx-auto relative z-10">
                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 mb-16">
                        <div className="space-y-4">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-2">
                                <Sparkles className="w-3 h-3" /> Catálogo Inteligente
                            </div>
                            <h1 className="text-5xl md:text-7xl font-black tracking-tighter italic uppercase text-foreground">Mi <span className="text-brand">Inventario IA</span></h1>
                            <p className="text-gray-500 dark:text-white/55 font-medium max-w-lg">Gestiona tus productos, edita el contenido generado y monitorea el rendimiento de tus landings.</p>
                        </div>
                        <div className="flex flex-wrap gap-4 w-full lg:w-auto">
                            {history.length > 0 && (
                                <button
                                    onClick={handleSelectAll}
                                    className={`flex-1 lg:flex-none px-8 py-4 rounded-2xl text-[10px] font-black tracking-[0.2em] uppercase transition-all border ${selectedForPrint.length === history.length
                                        ? 'bg-brand border-brand text-foreground shadow-xl shadow-brand/30'
                                        : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55 hover:bg-gray-200 dark:hover:bg-white/10'
                                        }`}
                                >
                                    {selectedForPrint.length === history.length ? 'DESELECCIONAR' : 'SELECCIONAR TODO'}
                                </button>
                            )}
                            <button
                                onClick={() => {
                                    const url = `${window.location.origin}/store/${profile?.store_username || profile?.id}`;
                                    navigator.clipboard.writeText(url);
                                    toast.success("¡Link de Catálogo Copiado!");
                                }}
                                className="flex-1 lg:flex-none  dark:bg-white text-white dark:text-black px-8 py-4 rounded-2xl text-[10px] font-black tracking-[0.2em] uppercase hover:opacity-90 hover:scale-105 active:scale-95 transition-all"
                            >
                                LINK TIENDA BIO
                            </button>
                        </div>
                    </header>

                    {loadingHistory ? (
                        <ProductGallerySkeleton />
                    ) : history.length > 0 ? (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {history.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                                    <InventoryItem
                                        key={item.id}
                                        item={item}
                                        profile={profile}
                                        isSelected={selectedForPrint.includes(item.id)}
                                        onTogglePrint={togglePrintSelection}
                                        onUpdate={updateProductOptimistic}
                                        onDelete={deleteProduct}
                                        onFlashSale={(item, discount, duration) => handleFlashSale(item.id, discount, duration)}
                                    />
                                ))}
                            </div>
                            {history.length > PAGE_SIZE && (
                                <div className="flex items-center justify-center gap-3 mt-12">
                                    <button
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                        className="px-5 py-3 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-white/55 hover:bg-gray-200 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-all"
                                    >
                                        ← Anterior
                                    </button>
                                    <span className="text-xs font-black text-gray-500 dark:text-white/45 uppercase tracking-widest">
                                        {page} / {Math.ceil(history.length / PAGE_SIZE)}
                                    </span>
                                    <button
                                        onClick={() => setPage(p => Math.min(Math.ceil(history.length / PAGE_SIZE), p + 1))}
                                        disabled={page === Math.ceil(history.length / PAGE_SIZE)}
                                        className="px-5 py-3 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-white/55 hover:bg-gray-200 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-all"
                                    >
                                        Siguiente →
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="text-center py-32  dark:bg-white/[0.02] rounded-[40px] border border-gray-100 dark:border-white/5 border-dashed">
                            <PackageSearch className="w-20 h-20 text-gray-400 dark:text-white/25 mx-auto mb-6" />
                            <p className="text-gray-500 dark:text-white/55 font-bold tracking-tight">PÁRAMO DE PRODUCTOS</p>
                            <button
                                onClick={() => router.push("/dashboard")}
                                className="text-brand font-black text-xs uppercase tracking-widest mt-4 hover:brightness-125 transition-all"
                            >
                                INICIAR PRIMERA CREACIÓN →
                            </button>
                        </div>
                    )}
                </div>

                <MobileNavbar />
            </main>

            {/* Selection Bar */}
            {selectedForPrint.length > 0 && (
                <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 bg-card backdrop-blur-3xl text-foreground px-8 py-4 rounded-[32px] shadow-2xl flex items-center gap-8 z-40 border border-gray-200 dark:border-white/10">
                    <div className="flex flex-col">
                        <span className="font-black text-xl tracking-tighter">{selectedForPrint.length}</span>
                        <span className="text-[10px] font-bold text-gray-500 dark:text-white/55 uppercase tracking-widest">Elegidos</span>
                    </div>

                    <div className="h-8 w-px bg-gray-100 dark:bg-white/10" />

                    <div className="flex gap-3">
                        {selectedForPrint.length >= 2 && (
                            <button
                                onClick={() => window.open(`/combo?ids=${selectedForPrint.join(',')}`, "_blank")}
                                className="bg-marketing text-black font-black px-5 py-3 rounded-2xl text-[10px] uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 flex items-center gap-2 shadow-lg shadow-marketing/20"
                            >
                                <ImagePlus className="w-4 h-4" /> COMBO IA
                            </button>
                        )}
                        <button
                            onClick={handleExportZip}
                            disabled={isExportingZip}
                            className="bg-brand hover:brightness-110 text-foreground font-black px-5 py-3 rounded-2xl text-[10px] uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-brand/20"
                        >
                            {isExportingZip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} PACK SOCIAL
                        </button>
                        <button
                            onClick={openCatalogBuilder}
                            className="bg-marketing text-black font-black px-5 py-3 rounded-2xl text-[10px] uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 flex items-center gap-2 shadow-lg shadow-marketing/20"
                        >
                            <Layers3 className="w-4 h-4" /> CATÁLOGO PRO
                        </button>
                        <a
                            href={`/print/catalog?ids=${selectedForPrint.join(',')}`}
                            target="_blank"
                            className="bg-white text-black font-black px-5 py-3 rounded-2xl text-[10px] uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 flex items-center gap-2"
                        >
                            <Printer className="w-4 h-4" /> IMPRIMIR
                        </a>
                    </div>
                </div>
            )}

            {showCatalogBuilder && (
                <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-xl flex items-end md:items-center justify-center p-4">
                    <div className="w-full max-w-2xl bg-white dark:bg-[#080808] border border-gray-200 dark:border-white/10 rounded-[2rem] p-6 md:p-8 shadow-2xl">
                        <div className="flex items-start justify-between gap-4 mb-8">
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-3">
                                    <Layers3 className="w-3 h-3" /> Constructor
                                </div>
                                <h2 className="text-3xl font-black uppercase italic tracking-tighter">Catálogo Pro</h2>
                                <p className="text-sm text-gray-500 dark:text-white/55 font-medium mt-1">{selectedForPrint.length} productos seleccionados</p>
                            </div>
                            <button onClick={() => setShowCatalogBuilder(false)} className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-white/65 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-white/10 flex items-center justify-center">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Título del catálogo</label>
                                <input
                                    value={catalogTitle}
                                    onChange={e => setCatalogTitle(e.target.value)}
                                    className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-5 text-foreground font-bold outline-none focus:border-brand"
                                />
                            </div>

                            <div className="grid md:grid-cols-3 gap-3">
                                {[
                                    { id: "digital", title: "Tienda digital", desc: "Compartible con carrito WhatsApp" },
                                    { id: "print", title: "Imprimible", desc: "Carta con QR por producto" },
                                    { id: "wholesale", title: "Mayorista", desc: "SKU, mínimo y precio mayoreo" },
                                ].map(option => (
                                    <button
                                        key={option.id}
                                        onClick={() => setCatalogType(option.id as CatalogType)}
                                        className={`text-left p-5 rounded-2xl border transition-all ${catalogType === option.id ? "bg-brand text-foreground border-brand shadow-lg shadow-brand/20" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/75 hover:bg-gray-200 dark:hover:bg-white/10"}`}
                                    >
                                        <span className="block text-xs font-black uppercase tracking-widest">{option.title}</span>
                                        <span className="block text-[11px] font-medium opacity-70 mt-2 leading-snug">{option.desc}</span>
                                    </button>
                                ))}
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Plantilla</label>
                                <div className="select-shell">
                                    <select
                                        value={catalogTemplate}
                                        onChange={e => setCatalogTemplate(e.target.value)}
                                        className="select-control"
                                    >
                                        <option value="premium">Premium oscuro</option>
                                        <option value="offers">Hoja de ofertas</option>
                                        <option value="minimal">Minimal limpio</option>
                                    </select>
                                </div>
                            </div>

                            {createdCatalogUrl && (
                                <a
                                    href={createdCatalogUrl}
                                    target="_blank"
                                    className="flex items-center justify-between gap-4 bg-success/10 border border-success/20 text-success rounded-2xl p-4 font-black text-xs uppercase tracking-widest"
                                >
                                    Catálogo listo: abrir vista pública
                                    <ExternalLink className="w-4 h-4" />
                                </a>
                            )}

                            <div className="flex flex-col md:flex-row gap-3 pt-2">
                                <button onClick={() => setShowCatalogBuilder(false)} className="flex-1 marketing-button-outline">
                                    Cerrar
                                </button>
                                <button onClick={handleCreateCatalog} disabled={creatingCatalog} className="flex-1 marketing-button-primary">
                                    {creatingCatalog ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                    Crear catálogo
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
