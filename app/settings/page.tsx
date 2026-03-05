"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    LayoutDashboard,
    LogOut,
    Sparkles,
    Package,
    BarChart,
    Settings as SettingsIcon,
    MapPin,
    Image as ImageIcon,
    BrainCircuit,
    Save,
    Loader2,
    Upload,
    Check,
    Navigation
} from "lucide-react";

export default function Settings() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    // Form states
    const [businessName, setBusinessName] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [location, setLocation] = useState("");
    const [mapCoords, setMapCoords] = useState("");
    const [latitude, setLatitude] = useState<string>("");
    const [longitude, setLongitude] = useState<string>("");
    const [iaContext, setIaContext] = useState("");
    const [logoUrl, setLogoUrl] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [isGettingLocation, setIsGettingLocation] = useState(false);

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
                setBusinessName(data.nombre_negocio || "");
                setWhatsapp(data.whatsapp_contacto || "");
                setLocation(data.ubicacion || "");

                const lat = data.latitude;
                const lng = data.longitude;
                setLatitude(lat?.toString() || "");
                setLongitude(lng?.toString() || "");

                if (lat != null && lng != null) {
                    setMapCoords(`${lat}, ${lng}`);
                }

                setIaContext(data.contexto_ia || "");
                setLogoUrl(data.logo_url || "");
            }
        } catch (err: any) {
            console.error(err);
        } finally {
            setLoadingInitial(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const file = e.target.files[0];
        setIsUploading(true);

        try {
            const fileExt = file.name.split(".").pop();
            const fileName = `logo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
            const filePath = `logos/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("products") // Reusing the products bucket
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: publicData } = supabase.storage
                .from("products")
                .getPublicUrl(filePath);

            setLogoUrl(publicData.publicUrl);
        } catch (error: any) {
            alert("Error subiendo logo: " + error.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setSaveSuccess(false);

        try {
            const { error } = await supabase
                .from("perfiles_negocio")
                .update({
                    nombre_negocio: businessName,
                    whatsapp_contacto: whatsapp,
                    ubicacion: location,
                    latitude: parseCoordinate(latitude),
                    longitude: parseCoordinate(longitude),
                    contexto_ia: iaContext,
                    logo_url: logoUrl
                })
                .eq("owner_id", user.id);

            if (error) throw error;

            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (error: any) {
            alert("Error al guardar: " + error.message);
        } finally {
            setIsSaving(false);
        }
    };


    const parseCoordinate = (input: any): number | null => {
        if (typeof input === 'number') return input;
        if (!input) return null;
        const s = input.toString().trim();
        if (!s) return null;

        // Clean up curly quotes and other common symbols from Google Maps
        const cleaned = s.replace(/[′′']/g, "'").replace(/[″"”]/g, '"').replace(/[º°]/g, '°');

        // Robust DMS check
        // regex handles: 19°15'17.7"N, 19° 15' 17.7" N, etc.
        const dmsRegex = /(\d+)°\s*(\d+)['′']\s*([\d.]+)[″"”]\s*([NSEW])/i;
        const match = cleaned.match(dmsRegex);

        if (match) {
            const deg = parseInt(match[1]);
            const min = parseInt(match[2]);
            const sec = parseFloat(match[3]);
            const dir = match[4].toUpperCase();

            let val = deg + min / 60 + sec / 3600;
            if (dir === "S" || dir === "W") val = -val;
            return val;
        }

        // Decimal check - ensure we don't just return '19' if input was '19°...'
        // Only return parseFloat if there are no DMS symbols left
        const hasSymbols = /[°'"]/.test(cleaned);
        const decimal = parseFloat(cleaned);

        if (isNaN(decimal)) return null;
        if (hasSymbols && !cleaned.includes('.') && cleaned.length > 5) return null; // Likely failed DMS

        return decimal;
    };

    const handleCoordsChange = (value: string) => {
        setMapCoords(value);

        // Try to detect and split pairs
        let latStr = "";
        let lngStr = "";

        // 1. Comma separated (19.1, -98.1)
        if (value.includes(",")) {
            const parts = value.split(",");
            latStr = parts[0].trim();
            lngStr = parts[1].trim();
        }
        // 2. DMS pair with space (19°N 98°W)
        else if (/[NSEW]\s+[\d°]/i.test(value)) {
            // Split after the first N/S/E/W that is followed by a number or degree
            const parts = value.split(/(?<=[NSEW])\s+(?=[\d°])/i);
            if (parts.length >= 2) {
                latStr = parts[0].trim();
                lngStr = parts[1].trim();
            }
        }
        // 3. Just space between decimal numbers (19.1 -98.1)
        else if (/^[-?\d.]+\s+[-?\d.]+$/.test(value.trim())) {
            const parts = value.trim().split(/\s+/);
            latStr = parts[0];
            lngStr = parts[1];
        }

        if (latStr && lngStr) {
            setLatitude(latStr);
            setLongitude(lngStr);
        } else {
            // Keep it as latitude if we can't split (might be partial entry)
            setLatitude(value);
        }
    };

    const getCurrentLocation = () => {
        setIsGettingLocation(true);
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude.toString();
                    const lng = position.coords.longitude.toString();
                    setLatitude(lat);
                    setLongitude(lng);
                    setMapCoords(`${lat}, ${lng}`);
                    setIsGettingLocation(false);
                },
                (error) => {
                    alert("No pudimos obtener tu ubicación: " + error.message);
                    setIsGettingLocation(false);
                }
            );
        } else {
            alert("Tu navegador no soporta geolocalización.");
            setIsGettingLocation(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
    };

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
                    <div className="w-8 h-8 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden text-white/50 text-xs font-bold">
                        {logoUrl ? <img src={logoUrl} className="w-full h-full object-cover" /> : profile?.nombre_negocio?.charAt(0).toUpperCase()}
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
                    <Link href="/inventory" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <Package className="w-5 h-5" />
                        Inventario
                    </Link>
                    <Link href="/metrics" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <BarChart className="w-5 h-5" />
                        Métricas IA
                    </Link>
                    <Link href="/settings" className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-white font-medium transition-colors">
                        <SettingsIcon className="w-5 h-5" />
                        Configuración
                    </Link>
                </nav>

                <div className="mt-8 pt-8 border-t border-white/10 font-medium">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {logoUrl ? <img src={logoUrl} className="w-full h-full object-cover" /> : <span className="font-bold text-white/50">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>}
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
                <div className="max-w-4xl mx-auto">
                    <header className="mb-12">
                        <h1 className="text-4xl font-black tracking-tight mb-2">Configuración</h1>
                        <p className="text-white/50">Personaliza la identidad de tu marca y el contexto de la IA.</p>
                    </header>

                    <form onSubmit={handleSave} className="space-y-8">
                        {/* Business Basic Info */}
                        <section className="bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                            <h2 className="text-xl font-bold flex items-center gap-2 mb-4 text-purple-400">
                                <Sparkles className="w-5 h-5" />
                                Identidad de Marca
                            </h2>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-white/10 rounded-3xl bg-black/20 relative group overflow-hidden aspect-square md:aspect-auto md:h-full">
                                        {logoUrl ? (
                                            <div className="relative w-full h-full flex items-center justify-center">
                                                <img src={logoUrl} alt="Logo" className="max-h-full object-contain rounded-xl" />
                                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
                                                    <label className="cursor-pointer bg-white text-black px-4 py-2 rounded-xl text-xs font-bold hover:scale-105 transition-transform">
                                                        Cambiar Logo
                                                        <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                                                    </label>
                                                </div>
                                            </div>
                                        ) : (
                                            <label className="flex flex-col items-center gap-3 cursor-pointer">
                                                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center text-white/40 group-hover:text-white/60 transition-colors">
                                                    <Upload className="w-6 h-6" />
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-sm font-bold text-white/60">Subir Logo</p>
                                                    <p className="text-xs text-white/30">PNG o JPG recomendado</p>
                                                </div>
                                                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                                            </label>
                                        )}
                                        {isUploading && (
                                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-10">
                                                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-widest text-white/40 mb-2 ml-1">Nombre del Negocio</label>
                                        <input
                                            type="text"
                                            value={businessName}
                                            onChange={(e) => setBusinessName(e.target.value)}
                                            className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                            placeholder="Ej. Boutique Nexus"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-widest text-white/40 mb-2 ml-1">WhatsApp de Ventas</label>
                                        <input
                                            type="text"
                                            value={whatsapp}
                                            onChange={(e) => setWhatsapp(e.target.value)}
                                            className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                            placeholder="5500000000"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-widest text-white/40 mb-2 ml-1">Ubicación / ciudad</label>
                                        <div className="relative">
                                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                            <input
                                                type="text"
                                                value={location}
                                                onChange={(e) => setLocation(e.target.value)}
                                                className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 pl-12 pr-5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                                placeholder="Ej. CDMX, México"
                                            />
                                        </div>
                                    </div>
                                    <div className="pt-4 border-t border-white/5">
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-2 ml-1">Coordenadas de Maps (Opcional)</label>
                                        <div className="relative">
                                            <Navigation className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                            <input
                                                type="text"
                                                value={mapCoords}
                                                onChange={(e) => handleCoordsChange(e.target.value)}
                                                className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 pl-12 pr-5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                                placeholder="Pega aquí: 19°15'17.7&quot;N 98°50'34.5&quot;W"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={getCurrentLocation}
                                        disabled={isGettingLocation}
                                        className="w-full py-4 rounded-2xl border border-white/10 hover:bg-white/5 transition-colors flex items-center justify-center gap-3 text-xs font-bold text-white/60"
                                    >
                                        {isGettingLocation ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                                        Obtener mi Ubicación Actual (GPS)
                                    </button>
                                </div>
                            </div>
                        </section>

                        {/* AI Intelligence Context */}
                        <section className="bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                            <h2 className="text-xl font-bold flex items-center gap-2 mb-4 text-purple-400">
                                <BrainCircuit className="w-5 h-5" />
                                Cerebro de tu IA
                            </h2>
                            <p className="text-sm text-white/50 leading-relaxed">
                                Dale "personalidad" y contexto a la IA. Cuanta más información proporciones sobre qué vendes, a quién le vendes y cuál es tu valor agregado, mejores serán los copies y guiones.
                            </p>
                            <textarea
                                value={iaContext}
                                onChange={(e) => setIaContext(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-3xl py-6 px-6 text-white h-40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-none font-medium leading-relaxed"
                                placeholder="Ej. Somos una tienda de suplementos naturales enfocada en atletas de alto rendimiento. Usamos un tono profesional pero energético. Nuestro valor es la pureza de los ingredientes..."
                            />
                        </section>

                        <div className="flex items-center justify-end gap-4 pt-4">
                            {saveSuccess && (
                                <div className="flex items-center gap-2 text-green-400 font-bold animate-in fade-in zoom-in duration-300">
                                    <Check className="w-5 h-5" />
                                    Cambios Guardados
                                </div>
                            )}
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="bg-white text-black hover:scale-105 active:scale-95 transition-all font-black px-10 py-5 rounded-2xl text-lg flex items-center gap-3 shadow-2xl disabled:opacity-50 group"
                            >
                                {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                                    <>
                                        Guardar Configuración
                                        <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Mobile Bottom Navigation */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-6 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-white/50 ">
                        <LayoutDashboard className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Crear</span>
                    </Link>
                    <Link href="/inventory" className="flex flex-col items-center gap-1 text-white/50">
                        <Package className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Inventario</span>
                    </Link>
                    <Link href="/metrics" className="flex flex-col items-center gap-1 text-white/50">
                        <BarChart className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Métricas</span>
                    </Link>
                    <Link href="/settings" className="flex flex-col items-center gap-1 text-white">
                        <SettingsIcon className="w-5 h-5 text-purple-400" />
                        <span className="text-[10px] font-bold uppercase tracking-wider font-extrabold">Ajustes</span>
                    </Link>
                </nav>
            </main>
        </div>
    );
}
