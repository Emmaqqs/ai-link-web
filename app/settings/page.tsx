"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
    Sparkles, BrainCircuit, Save, Loader2, Upload, Navigation, MapPin, Palette, CreditCard, Link as LinkIcon, Truck, Share2 as Share2Icon, Store, Megaphone
} from "lucide-react";
import { toast } from "sonner";

import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareStoreCard } from "@/components/ShareStoreCard";
import { LayoutGenerator } from "@/app/dashboard/LayoutGenerator";
import type { LayoutConfig } from "@/lib/services/inventory";

const DAY_LABELS: Record<string, string> = {
    mon: "Lunes",
    tue: "Martes",
    wed: "Miércoles",
    thu: "Jueves",
    fri: "Viernes",
    sat: "Sábado",
    sun: "Domingo",
};
const DAY_ORDER = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{2,29}$/;

function sanitizeStoreUsername(value: string) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 30);
}

function ScheduleEditor({
    schedule,
    onChange,
}: {
    schedule: Record<string, { open: string; close: string } | null>;
    onChange: (s: Record<string, { open: string; close: string } | null>) => void;
}) {
    const copyMonToWeekdays = () => {
        const mon = schedule.mon;
        if (!mon) { return; }
        const next = { ...schedule };
        ["tue", "wed", "thu", "fri"].forEach(d => { next[d] = { ...mon }; });
        onChange(next);
        toast.success("Horario del Lunes copiado a Martes–Viernes");
    };

    const setTime = (day: string, field: "open" | "close", value: string) => {
        onChange({ ...schedule, [day]: { ...(schedule[day] ?? { open: "09:00", close: "18:00" }), [field]: value } });
    };

    const toggleDay = (day: string) => {
        onChange({ ...schedule, [day]: schedule[day] ? null : { open: "09:00", close: "18:00" } });
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest">Horarios de Atención</label>
                <button
                    type="button"
                    onClick={copyMonToWeekdays}
                    className="text-[9px] font-black text-brand uppercase tracking-tighter border border-brand/20 px-3 py-1.5 rounded-lg hover:bg-brand/10 transition-colors"
                >
                    Copiar Lunes a Semana
                </button>
            </div>

            <div className="space-y-2">
                {DAY_ORDER.map(day => {
                    const slot = schedule[day];
                    const isOpen = !!slot;
                    return (
                        <div
                            key={day}
                            className={`flex flex-wrap items-center gap-3 px-4 py-3 rounded-2xl border transition-all ${isOpen ? "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10" : "bg-transparent border-gray-100 dark:border-white/5"
                                }`}
                        >
                            {/* Day label */}
                            <span className={`text-xs font-black uppercase tracking-wider w-20 shrink-0 ${isOpen ? "text-foreground" : "text-gray-500 dark:text-white/45"}`}>
                                {DAY_LABELS[day]}
                            </span>

                            {isOpen ? (
                                <>
                                    {/* Time pickers */}
                                    <div className="flex items-center gap-2 flex-1 min-w-56">
                                        <input
                                            type="time"
                                            value={slot.open}
                                            onChange={e => setTime(day, "open", e.target.value)}
                                            className="bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-brand transition-colors flex-1 min-w-28"
                                        />
                                        <span className="text-gray-400 dark:text-white/35 text-xs font-bold shrink-0">–</span>
                                        <input
                                            type="time"
                                            value={slot.close}
                                            onChange={e => setTime(day, "close", e.target.value)}
                                            className="bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-brand transition-colors flex-1 min-w-28"
                                        />
                                    </div>
                                    {/* Close button */}
                                    <button
                                        type="button"
                                        onClick={() => toggleDay(day)}
                                        className="ml-auto shrink-0 whitespace-nowrap rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-red-300 transition-colors hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200 outline-none"
                                    >
                                        Cerrar
                                    </button>
                                </>
                            ) : (
                                <>
                                    <span className="text-[10px] font-black text-gray-400 dark:text-white/35 uppercase tracking-widest flex-1">Cerrado</span>
                                    {/* Open button */}
                                    <button
                                        type="button"
                                        onClick={() => toggleDay(day)}
                                        className="shrink-0 text-[10px] font-black text-brand uppercase tracking-widest hover:text-brand/70 transition-colors px-2"
                                    >
                                        + Agregar horario
                                    </button>
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function SaveButton({ isSaving }: { isSaving: boolean }) {
    return (
        <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-white/5 mt-6">
            <button type="submit" disabled={isSaving} className="marketing-button-primary px-10 py-5 text-lg">
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5" /> GUARDAR</>}
            </button>
        </div>
    );
}

export default function Settings() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState("negocio");

    // Form states
    const [businessName, setBusinessName] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [brandColor, setBrandColor] = useState("#FF4D00");
    const [storeUsername, setStoreUsername] = useState("");
    const [location, setLocation] = useState("");
    const [mapCoords, setMapCoords] = useState("");
    const [latitude, setLatitude] = useState<string>("");
    const [longitude, setLongitude] = useState<string>("");
    const [iaContext, setIaContext] = useState("");
    const [rubro, setRubro] = useState("otro");
    // Cerebro IA estructurado
    const [ofreceProductos, setOfreceProductos] = useState(true);
    const [ofreceServicios, setOfreceServicios] = useState(false);
    const [propuestaValor, setPropuestaValor] = useState("");
    const [publicoObjetivo, setPublicoObjetivo] = useState("");
    const [tonoMarca, setTonoMarca] = useState<string>("casual");
    const [zonaCobertura, setZonaCobertura] = useState("");
    const [radioCoberturaKm, setRadioCoberturaKm] = useState<number>(5);
    const [logoUrl, setLogoUrl] = useState("");
    const [slogan, setSlogan] = useState("");
    const [schedule, setSchedule] = useState<any>({
        mon: { open: "09:00", close: "18:00" },
        tue: { open: "09:00", close: "18:00" },
        wed: { open: "09:00", close: "18:00" },
        thu: { open: "09:00", close: "18:00" },
        fri: { open: "09:00", close: "18:00" },
        sat: { open: "10:00", close: "14:00" },
        sun: null
    });
    const [isUploading, setIsUploading] = useState(false);
    const [isGettingLocation, setIsGettingLocation] = useState(false);
    const [acceptsCash, setAcceptsCash] = useState(true);
    const [acceptsTransfer, setAcceptsTransfer] = useState(false);
    const [clabe, setClabe] = useState("");
    const [acceptsOnline, setAcceptsOnline] = useState(false);
    const [cartEnabled, setCartEnabled] = useState(true);
    const [stripeEnabled, setStripeEnabled] = useState(false);
    const [stripePublishableKey, setStripePublishableKey] = useState("");
    const [stripeAccountId, setStripeAccountId] = useState("");
    const [stripePriceId, setStripePriceId] = useState("");
    const [pickupInStore, setPickupInStore] = useState(true);
    const [localDelivery, setLocalDelivery] = useState(false);
    const [rappiDelivery, setRappiDelivery] = useState(false);
    const [didiDelivery, setDidiDelivery] = useState(false);
    const [uberDelivery, setUberDelivery] = useState(false);
    const [rappiUrl, setRappiUrl] = useState("");
    const [didiUrl, setDidiUrl] = useState("");
    const [uberUrl, setUberUrl] = useState("");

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
                .order("created_at", { ascending: true })
                .limit(1);

            if (error) throw error;

            const profileData = data?.[0];

            if (profileData) {
                setProfile(profileData);
                setBusinessName(profileData.nombre_negocio || "");
                setWhatsapp(profileData.whatsapp_contacto || "");
                setBrandColor(profileData.color_marca || "#FF4D00");
                setStoreUsername(profileData.store_username || "");
                setLocation(profileData.ubicacion || "");
                setLatitude(profileData.latitude?.toString() || "");
                setLongitude(profileData.longitude?.toString() || "");
                if (profileData.latitude && profileData.longitude) setMapCoords(`${profileData.latitude}, ${profileData.longitude}`);
                setIaContext(profileData.contexto_ia || "");
                setRubro(profileData.rubro || "otro");
                // Hydrate Cerebro IA estructurado con fallback al string legacy
                const [legacyAdn, legacyPersona] = (profileData.contexto_ia || "").split(" | ");
                setPropuestaValor(profileData.propuesta_valor ?? (legacyAdn || ""));
                setPublicoObjetivo(profileData.publico_objetivo ?? (legacyPersona || ""));
                setOfreceProductos(profileData.ofrece_productos ?? true);
                setOfreceServicios(profileData.ofrece_servicios ?? false);
                setTonoMarca(profileData.tono_marca || "casual");
                setZonaCobertura(profileData.zona_cobertura || profileData.ubicacion || "");
                setRadioCoberturaKm(Number(profileData.radio_cobertura_km) || 5);
                setLogoUrl(profileData.logo_url || "");
                setSlogan(profileData.eslogan || "");
                if (profileData.horarios_atencion) setSchedule(profileData.horarios_atencion);

                const metodos = profileData.metodos_pago || {};
                const envios = profileData.metodos_envio || {};
                const stripeConfig = profileData.stripe_config || {};
                setAcceptsCash(metodos.efectivo ?? true);
                setAcceptsTransfer(!!metodos.transferencia);
                setClabe(metodos.clabe_interbancaria || "");
                setAcceptsOnline(!!metodos.pago_online);
                setCartEnabled(metodos.carrito_habilitado ?? true);
                setStripeEnabled(!!stripeConfig.enabled);
                setStripePublishableKey(stripeConfig.publishable_key || "");
                setStripeAccountId(stripeConfig.account_id || "");
                setStripePriceId(stripeConfig.price_id || "");
                setPickupInStore(envios.retiro_tienda ?? true);
                setLocalDelivery(!!envios.envio_local);
                setRappiDelivery(!!envios.rappi);
                setDidiDelivery(!!envios.didi_food);
                setUberDelivery(!!envios.uber_eats);
                setRappiUrl(envios.rappi_url || "");
                setDidiUrl(envios.didi_food_url || "");
                setUberUrl(envios.uber_eats_url || "");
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

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.[0]) return;
        const file = e.target.files[0];
        setIsUploading(true);

        try {
            const fileExt = file.name.split(".").pop();
            const fileName = `logo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
            const filePath = `logos/${fileName}`;

            const { error: uploadError } = await supabase.storage.from("products").upload(filePath, file);
            if (uploadError) throw uploadError;

            const { data: publicData } = supabase.storage.from("products").getPublicUrl(filePath);
            setLogoUrl(publicData.publicUrl);
            toast.success("Logo subido correctamente");
        } catch (error: any) {
            toast.error("Error al subir logo: " + error.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            if (!USERNAME_REGEX.test(storeUsername)) {
                throw new Error("El username debe tener 3-30 caracteres y solo usar minúsculas, números, guion o guion bajo.");
            }

            const currentProfileId = profile?.id;
            if (currentProfileId) {
                const { data: duplicateUsername, error: duplicateError } = await supabase
                    .from("perfiles_negocio")
                    .select("id, nombre_negocio")
                    .eq("store_username", storeUsername)
                    .neq("id", currentProfileId)
                    .maybeSingle();

                if (duplicateError) throw duplicateError;
                if (duplicateUsername) {
                    throw new Error(`El username @${storeUsername} ya está en uso. Elige otro más único.`);
                }
            }

            const { error } = await supabase
                .from("perfiles_negocio")
                .update({
                    nombre_negocio: businessName,
                    whatsapp_contacto: whatsapp,
                    color_marca: brandColor,
                    store_username: storeUsername,
                    ubicacion: location,
                    latitude: parseFloat(latitude) || null,
                    longitude: parseFloat(longitude) || null,
                    contexto_ia: `${propuestaValor} | ${publicoObjetivo}`,
                    rubro,
                    propuesta_valor: propuestaValor || null,
                    publico_objetivo: publicoObjetivo || null,
                    ofrece_productos: ofreceProductos,
                    ofrece_servicios: ofreceServicios,
                    tono_marca: tonoMarca,
                    zona_cobertura: zonaCobertura || null,
                    radio_cobertura_km: radioCoberturaKm,
                    logo_url: logoUrl,
                    eslogan: slogan,
                    horarios_atencion: schedule,
                    metodos_pago: {
                        efectivo: acceptsCash,
                        transferencia: acceptsTransfer,
                        clabe_interbancaria: acceptsTransfer ? clabe || null : null,
                        pago_online: acceptsOnline,
                        carrito_habilitado: cartEnabled,
                    },
                    stripe_config: {
                        enabled: acceptsOnline ? stripeEnabled : false,
                        publishable_key: acceptsOnline ? stripePublishableKey || null : null,
                        account_id: acceptsOnline ? stripeAccountId || null : null,
                        price_id: acceptsOnline ? stripePriceId || null : null,
                        webhook_configured: false,
                    },
                    metodos_envio: {
                        retiro_tienda: pickupInStore,
                        envio_local: localDelivery,
                        rappi: rappiDelivery,
                        didi_food: didiDelivery,
                        uber_eats: uberDelivery,
                        rappi_url: rappiDelivery ? rappiUrl || null : null,
                        didi_food_url: didiDelivery ? didiUrl || null : null,
                        uber_eats_url: uberDelivery ? uberUrl || null : null,
                    }
                })
                .eq("owner_id", user.id);

            if (error) throw error;
            toast.success("Configuración guardada");
        } catch (error: any) {
            toast.error("Error al guardar: " + error.message);
        } finally {
            setIsSaving(false);
        }
    };

    const getCurrentLocation = () => {
        setIsGettingLocation(true);
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const lat = pos.coords.latitude.toString();
                    const lng = pos.coords.longitude.toString();
                    setLatitude(lat);
                    setLongitude(lng);
                    setMapCoords(`${lat}, ${lng}`);
                    setIsGettingLocation(false);
                    toast.success("Ubicación obtenida");
                },
                (err) => {
                    toast.error("Error GPS: " + err.message);
                    setIsGettingLocation(false);
                }
            );
        } else {
            toast.error("Geolocalización no soportada");
            setIsGettingLocation(false);
        }
    };

    if (loadingInitial) {
        return <div className="min-h-screen bg-background flex items-center justify-center text-foreground"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    }

    const tabs = [
        { id: "negocio", label: "Mi Negocio", icon: Store },
        { id: "marketing", label: "Marketing", icon: Megaphone },
        { id: "pagos", label: "Pagos", icon: CreditCard },
        { id: "envio", label: "Envío", icon: Truck },
        { id: "ia", label: "Cerebro IA", icon: BrainCircuit },
    ];

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto relative pb-24 md:pb-8">
                <div className="max-w-4xl mx-auto p-6 md:p-12">
                    <header className="mb-6">
                        <h1 className="text-4xl font-black tracking-tighter mb-1">AJUSTES</h1>
                        <p className="text-gray-500 dark:text-white/55 font-medium font-mono uppercase text-xs tracking-widest">Personaliza tu negocio.</p>
                    </header>

                    {/* Tab Navigation */}
                    <div className="sticky top-0 z-30 -mx-6 md:-mx-12 px-6 md:px-12 py-3 bg-background/95 backdrop-blur-xl border-b border-foreground/10 mb-8">
                        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold whitespace-nowrap transition-all shrink-0 ${activeTab === tab.id
                                        ? "bg-brand text-black shadow-lg shadow-brand/20"
                                        : "bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/60 hover:bg-gray-200 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white"
                                        }`}
                                >
                                    <tab.icon className="w-4 h-4" />
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <form onSubmit={handleSave} className="space-y-8">

                        {/* Tab: Mi Negocio */}
                        {activeTab === "negocio" && (
                            <InfoBox className="space-y-8">
                                <div className="grid md:grid-cols-2 gap-10">
                                    <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-foreground/10 rounded-[32px] bg-foreground/5 relative group aspect-square">
                                        {logoUrl ? (
                                            <div className="relative w-full h-full flex items-center justify-center">
                                                <img src={logoUrl} alt="Logo" className="max-h-full object-contain rounded-2xl shadow-2xl" />
                                                <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                                                    <label className="cursor-pointer bg-white text-black px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-transform">
                                                        CAMBIAR LOGO
                                                        <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                                                    </label>
                                                </div>
                                            </div>
                                        ) : (
                                            <label className="flex flex-col items-center gap-4 cursor-pointer text-center">
                                                <div className="w-16 h-16 bg-foreground/5 rounded-full flex items-center justify-center text-foreground/35">
                                                    <Upload className="w-8 h-8" />
                                                </div>
                                                <p className="text-[10px] font-black text-foreground/55 uppercase tracking-widest">SUBIR LOGOTIPO</p>
                                                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                                            </label>
                                        )}
                                        {isUploading && (
                                            <div className="absolute inset-0 bg-foreground/5 backdrop-blur-md flex items-center justify-center z-10 rounded-[32px]">
                                                <Loader2 className="w-10 h-10 animate-spin text-brand" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Nombre Negocio</label>
                                            <input value={businessName} onChange={e => setBusinessName(e.target.value)} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground focus:ring-2 focus:ring-brand font-bold outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">WhatsApp Contacto</label>
                                            <input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground focus:ring-2 focus:ring-brand font-bold outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Color de Marca</label>
                                            <div className="flex items-center gap-3">
                                                <label className="w-14 h-14 rounded-2xl border border-gray-200 dark:border-white/10 overflow-hidden bg-gray-100 dark:bg-white/5 shrink-0 cursor-pointer">
                                                    <input type="color" value={brandColor} onChange={e => setBrandColor(e.target.value)} className="w-full h-full p-0 border-0" />
                                                </label>
                                                <div className="relative flex-1">
                                                    <Palette className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-white/45" />
                                                    <input value={brandColor} onChange={e => setBrandColor(e.target.value)} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 pl-14 pr-6 text-foreground font-bold outline-none" placeholder="#FF4D00" />
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">URL pública de tu tienda</label>
                                            <div className="relative">
                                                <LinkIcon className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-white/45" />
                                                <input value={storeUsername} onChange={e => setStoreUsername(sanitizeStoreUsername(e.target.value))} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 pl-14 pr-6 text-foreground focus:ring-2 focus:ring-brand font-bold outline-none" placeholder="mitienda" />
                                            </div>
                                            <p className="mt-2 text-[10px] text-gray-500 dark:text-white/40 font-black uppercase tracking-widest">Sin espacios ni acentos. Usa minúsculas, números, - o _.</p>
                                            {storeUsername && <p className="mt-1 text-xs text-brand font-bold">/store/{storeUsername}</p>}
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Ubicación</label>
                                            <div className="relative">
                                                <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-white/45" />
                                                <input value={location} onChange={e => setLocation(e.target.value)} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 pl-14 pr-6 text-foreground focus:ring-2 focus:ring-brand font-bold outline-none" />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Latitud</label>
                                                <input value={latitude} onChange={e => setLatitude(e.target.value)} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground text-xs font-bold outline-none" placeholder="0.000" />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Longitud</label>
                                                <input value={longitude} onChange={e => setLongitude(e.target.value)} className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground text-xs font-bold outline-none" placeholder="0.000" />
                                            </div>
                                        </div>
                                        <button type="button" onClick={getCurrentLocation} className="w-full py-4 bg-brand/10 border border-brand/20 text-brand rounded-2xl flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-widest hover:bg-brand/20 transition-all">
                                            {isGettingLocation ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />} OBTENER GPS EN VIVO
                                        </button>
                                    </div>
                                </div>
                                <SaveButton isSaving={isSaving} />
                            </InfoBox>
                        )}

                        {/* Tab: Marketing */}
                        {activeTab === "marketing" && (
                            <InfoBox className="space-y-8">
                                <div className="grid md:grid-cols-2 gap-8">
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Eslogan / Frase de Marca</label>
                                        <input value={slogan} onChange={e => setSlogan(e.target.value)} placeholder="Ej: Calidad que se nota" className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground focus:ring-2 focus:ring-brand font-bold outline-none" />
                                    </div>
                                    <ScheduleEditor schedule={schedule} onChange={setSchedule} />
                                </div>

                                <div className="pt-8 border-t border-gray-100 dark:border-white/5">
                                    <p className="text-sm text-gray-500 dark:text-white/55 leading-relaxed font-medium mb-4">
                                        Genera tu código QR de tienda para imprimirlo en volantes, mesas o compartirlo por WhatsApp.
                                    </p>
                                    <ShareStoreCard profile={profile || { id: user?.id || "", nombre_negocio: businessName, store_username: storeUsername, logo_url: logoUrl, color_marca: brandColor, eslogan: slogan }} />
                                </div>
                                <SaveButton isSaving={isSaving} />
                            </InfoBox>
                        )}

                        {/* Tab: Pagos */}
                        {activeTab === "pagos" && (
                            <InfoBox className="space-y-6">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <button type="button" onClick={() => setAcceptsCash(v => !v)} className={`text-left px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${acceptsCash ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Efectivo
                                    </button>
                                    <button type="button" onClick={() => setAcceptsTransfer(v => !v)} className={`text-left px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${acceptsTransfer ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Transferencia
                                    </button>
                                </div>

                                {acceptsTransfer && (
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">CLABE interbancaria</label>
                                        <input value={clabe} onChange={e => setClabe(e.target.value.replace(/[^0-9]/g, "").slice(0, 18))} placeholder="18 dígitos" className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                    </div>
                                )}

                                <button type="button" onClick={() => setAcceptsOnline(v => !v)} className={`w-full text-left px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${acceptsOnline ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                    Pago Online (Stripe)
                                </button>

                                <button type="button" onClick={() => setCartEnabled(v => !v)} className={`w-full text-left px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${cartEnabled ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                    Carrito local con pedido por WhatsApp
                                </button>

                                {acceptsOnline && (
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Activar Stripe</label>
                                            <button type="button" onClick={() => setStripeEnabled(v => !v)} className={`w-full px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${stripeEnabled ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                                {stripeEnabled ? "Habilitado" : "Deshabilitado"}
                                            </button>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Stripe Account ID</label>
                                            <input value={stripeAccountId} onChange={e => setStripeAccountId(e.target.value)} placeholder="acct_..." className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Publishable Key</label>
                                            <input value={stripePublishableKey} onChange={e => setStripePublishableKey(e.target.value)} placeholder="pk_live_..." className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Price ID (estructura)</label>
                                            <input value={stripePriceId} onChange={e => setStripePriceId(e.target.value)} placeholder="price_..." className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                        </div>
                                    </div>
                                )}
                                <SaveButton isSaving={isSaving} />
                            </InfoBox>
                        )}

                        {/* Tab: Envío */}
                        {activeTab === "envio" && (
                            <InfoBox className="space-y-6">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <button type="button" onClick={() => setPickupInStore(v => !v)} className={`text-left px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${pickupInStore ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Retiro en tienda
                                    </button>
                                    <button type="button" onClick={() => setLocalDelivery(v => !v)} className={`text-left px-5 py-4 rounded-2xl border text-sm font-black uppercase tracking-widest transition-all ${localDelivery ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Envío por la tienda
                                    </button>
                                </div>

                                <div className="grid md:grid-cols-3 gap-4">
                                    <button type="button" onClick={() => setRappiDelivery(v => !v)} className={`text-left px-4 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${rappiDelivery ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Rappi
                                    </button>
                                    <button type="button" onClick={() => setDidiDelivery(v => !v)} className={`text-left px-4 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${didiDelivery ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Didi Food
                                    </button>
                                    <button type="button" onClick={() => setUberDelivery(v => !v)} className={`text-left px-4 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${uberDelivery ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}>
                                        Uber Eats
                                    </button>
                                </div>

                                {rappiDelivery && (
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Link de Rappi</label>
                                        <input value={rappiUrl} onChange={e => setRappiUrl(e.target.value)} placeholder="https://..." className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                    </div>
                                )}
                                {didiDelivery && (
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Link de Didi Food</label>
                                        <input value={didiUrl} onChange={e => setDidiUrl(e.target.value)} placeholder="https://..." className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                    </div>
                                )}
                                {uberDelivery && (
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Link de Uber Eats</label>
                                        <input value={uberUrl} onChange={e => setUberUrl(e.target.value)} placeholder="https://..." className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none" />
                                    </div>
                                )}
                                <SaveButton isSaving={isSaving} />
                            </InfoBox>
                        )}

                        {/* Tab: Cerebro IA */}
                        {activeTab === "ia" && (
                            <InfoBox className="space-y-6 border-brand/20">
                                <p className="text-sm text-gray-500 dark:text-white/55 leading-relaxed font-medium">
                                    Este es el cerebro de tu marca. La IA usa estos datos para escribir copies, planear contenido, analizar tu zona y diagnosticar ventas.
                                </p>

                                {/* Rubro + qué ofrece */}
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Rubro del negocio</label>
                                        <div className="select-shell">
                                            <select
                                                value={rubro}
                                                onChange={e => setRubro(e.target.value)}
                                                className="select-control"
                                            >
                                                <option value="comida">Comida</option>
                                                <option value="ropa">Ropa</option>
                                                <option value="belleza">Belleza</option>
                                                <option value="artesania">Artesanía</option>
                                                <option value="servicios">Servicios</option>
                                                <option value="tecnologia">Tecnología</option>
                                                <option value="salud">Salud</option>
                                                <option value="hogar">Hogar</option>
                                                <option value="otro">Otro</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Tono de marca</label>
                                        <div className="select-shell">
                                            <select
                                                value={tonoMarca}
                                                onChange={e => setTonoMarca(e.target.value)}
                                                className="select-control"
                                            >
                                                <option value="casual">Casual / Cercano</option>
                                                <option value="profesional">Profesional</option>
                                                <option value="divertido">Divertido</option>
                                                <option value="premium">Premium</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">¿Qué ofrece tu negocio?</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setOfreceProductos(v => !v)}
                                            className={`px-4 py-3 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all ${ofreceProductos ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}
                                        >
                                            Productos
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setOfreceServicios(v => !v)}
                                            className={`px-4 py-3 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all ${ofreceServicios ? "bg-brand/10 border-brand/40 text-brand" : "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/55"}`}
                                        >
                                            Servicios
                                        </button>
                                    </div>
                                </div>

                                {/* Propuesta de valor */}
                                <div>
                                    <label className="text-[10px] font-black text-brand/60 uppercase tracking-widest mb-2 block">Propuesta de valor</label>
                                    <textarea
                                        value={propuestaValor}
                                        onChange={e => setPropuestaValor(e.target.value)}
                                        className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-6 text-foreground h-32 focus:ring-2 focus:ring-brand resize-none font-medium leading-relaxed outline-none"
                                        placeholder="¿Qué hace único a tu negocio? ¿Qué problema resuelves mejor que la competencia?"
                                    />
                                </div>

                                {/* Público objetivo */}
                                <div>
                                    <label className="text-[10px] font-black text-brand/60 uppercase tracking-widest mb-2 block">Público objetivo (cliente ideal)</label>
                                    <textarea
                                        value={publicoObjetivo}
                                        onChange={e => setPublicoObjetivo(e.target.value)}
                                        className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-6 text-foreground h-28 focus:ring-2 focus:ring-brand resize-none font-medium leading-relaxed outline-none"
                                        placeholder="Ej: Madres jóvenes 25-40 que buscan productos prácticos a domicilio."
                                    />
                                </div>

                                {/* Zona + radio */}
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">Zona de cobertura</label>
                                        <input
                                            value={zonaCobertura}
                                            onChange={e => setZonaCobertura(e.target.value)}
                                            className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground font-bold outline-none focus:ring-2 focus:ring-brand"
                                            placeholder="Ej: Ixtapaluca y alrededores"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase tracking-widest mb-2 block">
                                            Radio de cobertura: {radioCoberturaKm} km
                                        </label>
                                        <input
                                            type="range"
                                            min={1}
                                            max={50}
                                            value={radioCoberturaKm}
                                            onChange={e => setRadioCoberturaKm(Number(e.target.value))}
                                            className="w-full accent-brand"
                                        />
                                    </div>
                                </div>

                                {/* Layout generator queda como estaba */}
                                <div className="mt-6">
                                    <LayoutGenerator
                                        currentRubro={rubro}
                                        contexto_ia={`${propuestaValor} | ${publicoObjetivo}`}
                                        initialLayout={profile?.layout_config ?? null}
                                        onSaveAsDefault={async (selectedRubro, layout) => {
                                            const { data: { session } } = await supabase.auth.getSession();
                                            if (!session) {
                                                throw new Error("Sesión expirada. Recarga la página.");
                                            }
                                            const res = await fetch("/api/save-layout-config", {
                                                method: "POST",
                                                headers: {
                                                    "Content-Type": "application/json",
                                                    "Authorization": `Bearer ${session.access_token}`,
                                                },
                                                body: JSON.stringify({ rubro: selectedRubro, layout_config: layout }),
                                            });
                                            const json = await res.json().catch(() => ({}));
                                            if (!res.ok) {
                                                throw new Error(json.error || `HTTP ${res.status}`);
                                            }
                                            setRubro(selectedRubro);
                                            if (layout.accent) setBrandColor(layout.accent);
                                            setProfile((prev: any) => prev ? { ...prev, layout_config: layout, color_marca: layout.accent || prev.color_marca } : prev);
                                            toast.success("Layout default guardado");
                                        }}
                                    />
                                </div>

                                <SaveButton isSaving={isSaving} />
                            </InfoBox>
                        )}

                    </form>
                </div>

                <MobileNavbar />
            </main>
        </div>
    );
}
