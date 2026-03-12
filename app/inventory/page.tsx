"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { 
  PackageSearch, Sparkles, Loader2, Check, Download, ImagePlus, Printer 
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { toast } from "sonner";

import { useInventory } from "@/hooks/useInventory";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { InventoryItem } from "@/components/InventoryItem";
import { ProductGallerySkeleton } from "@/components/ProductGallerySkeleton";

export default function Inventory() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [selectedForPrint, setSelectedForPrint] = useState<string[]>([]);
    const [isExportingZip, setIsExportingZip] = useState(false);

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
            const { data } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .single();

            if (data) {
                setProfile(data);
            }
        } catch (err: any) {
            console.error(err);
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

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }

    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-purple-500/5 blur-[120px] pointer-events-none" />
                
                <div className="max-w-7xl mx-auto relative z-10">
                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 mb-16">
                        <div className="space-y-2">
                             <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] font-black uppercase tracking-widest text-purple-400 mb-2">
                                <PackageSearch className="w-3 h-3" /> Sistema de Gestión de Activos
                            </div>
                            <h1 className="text-5xl font-black tracking-tighter italic uppercase text-white">Mi <span className="text-purple-500">Inventario</span></h1>
                            <p className="text-white/40 font-medium max-w-lg">Gestiona tus productos, analiza el rendimiento y lanza campañas publicitarias con un click.</p>
                        </div>
                        <div className="flex flex-wrap gap-4 w-full lg:w-auto">
                            {history.length > 0 && (
                                <button
                                    onClick={handleSelectAll}
                                    className={`flex-1 lg:flex-none px-8 py-4 rounded-2xl text-[10px] font-black tracking-[0.2em] uppercase transition-all border ${
                                        selectedForPrint.length === history.length
                                            ? 'bg-purple-600 border-purple-500 text-white shadow-[0_0_30px_rgba(168,85,247,0.3)]'
                                            : 'glass hover:bg-white/10 border-white/10 text-white/60'
                                    }`}
                                >
                                    {selectedForPrint.length === history.length ? 'DESELECCIONAR' : 'SELECCIONAR TODO'}
                                </button>
                            )}
                            <button
                                onClick={() => {
                                    const url = `${window.location.origin}/store/${profile?.id}`;
                                    navigator.clipboard.writeText(url);
                                    toast.success("¡Link de Catálogo Copiado!");
                                }}
                                className="flex-1 lg:flex-none bg-white text-black px-8 py-4 rounded-2xl text-[10px] font-black tracking-[0.2em] uppercase hover:bg-gray-100 hover:scale-105 active:scale-95 transition-all shadow-[0_20px_40px_rgba(255,255,255,0.1)]"
                            >
                                LINK TIENDA BIO
                            </button>
                        </div>
                    </header>

                    {loadingHistory ? (
                        <ProductGallerySkeleton />
                    ) : history.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {history.map((item) => (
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
                    ) : (
                        <div className="text-center py-32 bg-white/[0.02] rounded-[40px] border border-white/5 border-dashed">
                            <PackageSearch className="w-20 h-20 text-white/10 mx-auto mb-6" />
                            <p className="text-white/40 font-bold tracking-tight">PÁRAMO DE PRODUCTOS</p>
                            <button 
                                onClick={() => router.push("/dashboard")}
                                className="text-purple-400 font-black text-xs uppercase tracking-widest mt-4 hover:text-purple-300 transition-colors"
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
                <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-3xl text-white px-8 py-4 rounded-[32px] shadow-2xl flex items-center gap-8 z-40 border border-white/10">
                    <div className="flex flex-col">
                        <span className="font-black text-xl tracking-tighter">{selectedForPrint.length}</span>
                        <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Elegidos</span>
                    </div>

                    <div className="h-8 w-px bg-white/10" />

                    <div className="flex gap-3">
                        {selectedForPrint.length >= 2 && (
                            <button 
                                onClick={() => window.open(`/combo?ids=${selectedForPrint.join(',')}`, "_blank")}
                                className="bg-pink-600 hover:bg-pink-500 text-white font-black px-5 py-3 rounded-2xl text-[10px] uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 flex items-center gap-2"
                            >
                                <ImagePlus className="w-4 h-4" /> COMBO IA
                            </button>
                        )}
                        <button 
                            onClick={handleExportZip} 
                            disabled={isExportingZip}
                            className="bg-blue-600 hover:bg-blue-500 text-white font-black px-5 py-3 rounded-2xl text-[10px] uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-50"
                        >
                            {isExportingZip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} PACK SOCIAL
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
        </div>
    );
}
