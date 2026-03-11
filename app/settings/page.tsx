"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
    Sparkles, BrainCircuit, Save, Loader2, Upload, Check, Navigation, MapPin
} from "lucide-react";
import { toast } from "sonner";

import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { InfoBox } from "@/components/ui/InfoBox";

export default function Settings() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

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
            const { data } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .single();

            if (data) {
                setProfile(data);
                setBusinessName(data.nombre_negocio || "");
                setWhatsapp(data.whatsapp_contacto || "");
                setLocation(data.ubicacion || "");
                setLatitude(data.latitude?.toString() || "");
                setLongitude(data.longitude?.toString() || "");
                if (data.latitude && data.longitude) setMapCoords(`${data.latitude}, ${data.longitude}`);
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
            const { error } = await supabase
                .from("perfiles_negocio")
                .update({
                    nombre_negocio: businessName,
                    whatsapp_contacto: whatsapp,
                    ubicacion: location,
                    latitude: parseFloat(latitude) || null,
                    longitude: parseFloat(longitude) || null,
                    contexto_ia: iaContext,
                    logo_url: logoUrl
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
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }

    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                <div className="max-w-4xl mx-auto">
                    <header className="mb-12">
                        <h1 className="text-4xl font-black tracking-tighter mb-2">AJUSTES</h1>
                        <p className="text-white/40 font-medium font-mono uppercase text-xs tracking-widest">Personaliza tu ADN de marca.</p>
                    </header>

                    <form onSubmit={handleSave} className="space-y-8">
                        <InfoBox className="space-y-8 border-purple-500/20">
                            <h2 className="text-2xl font-black italic tracking-widest text-purple-400 flex items-center gap-3">
                                <Sparkles className="w-6 h-6" /> IDENTIDAD VISUAL
                            </h2>

                            <div className="grid md:grid-cols-2 gap-10">
                                <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-white/10 rounded-[32px] bg-black/40 relative group aspect-square">
                                    {logoUrl ? (
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={logoUrl} alt="Logo" className="max-h-full object-contain rounded-2xl shadow-2xl" />
                                            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                                                <label className="cursor-pointer bg-white text-black px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-transform">
                                                    CAMBIAR LOGO
                                                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                                                </label>
                                            </div>
                                        </div>
                                    ) : (
                                        <label className="flex flex-col items-center gap-4 cursor-pointer text-center">
                                            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-white/20">
                                                <Upload className="w-8 h-8" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">SUBIR LOGOTIPO</p>
                                            </div>
                                            <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                                        </label>
                                    )}
                                    {isUploading && (
                                        <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-10 rounded-[32px]">
                                            <Loader2 className="w-10 h-10 animate-spin text-purple-500" />
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-6">
                                    <div>
                                        <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block">Nombre Negocio</label>
                                        <input value={businessName} onChange={e => setBusinessName(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-2xl py-4 px-6 text-white focus:ring-2 focus:ring-purple-500 font-bold" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block">WhatsApp Contacto</label>
                                        <input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-2xl py-4 px-6 text-white focus:ring-2 focus:ring-purple-500 font-bold" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block">Ubicación</label>
                                        <div className="relative">
                                            <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                            <input value={location} onChange={e => setLocation(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white focus:ring-2 focus:ring-purple-500 font-bold" />
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <button type="button" onClick={getCurrentLocation} className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                                            {isGettingLocation ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />} GPS ACTUAL
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </InfoBox>

                        <InfoBox className="space-y-6 border-blue-500/20">
                            <h2 className="text-2xl font-black italic tracking-widest text-blue-400 flex items-center gap-3">
                                <BrainCircuit className="w-6 h-6" /> CEREBRO ESTRATÉGICO
                            </h2>
                            <p className="text-sm text-white/40 leading-relaxed font-medium">
                                Describe tu negocio, propuesta de valor y público objetivo. La IA usará estos datos para optimizar todos los copies generados.
                            </p>
                            
                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block italic underline text-blue-300">Target Persona (Cliente Ideal)</label>
                                    <input 
                                        value={iaContext.split(' | ')[1] || ""}
                                        onChange={e => {
                                            const parts = iaContext.split(' | ');
                                            setIaContext(`${parts[0] || ""} | ${e.target.value}`);
                                        }}
                                        className="w-full bg-black/60 border border-white/10 rounded-2xl py-4 px-6 text-white focus:ring-2 focus:ring-blue-500 font-bold"
                                        placeholder="Ej: Madres jóvenes interesadas en yoga..."
                                    />
                                </div>
                                
                                <div>
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block">ADN del Negocio / Contexto General</label>
                                    <textarea
                                        value={iaContext.split(' | ')[0] || ""}
                                        onChange={e => {
                                            const parts = iaContext.split(' | ');
                                            setIaContext(`${e.target.value} | ${parts[1] || ""}`);
                                        }}
                                        className="w-full bg-black/60 border border-white/10 rounded-3xl p-8 text-white h-48 focus:ring-2 focus:ring-blue-500 resize-none font-medium leading-loose"
                                        placeholder="Describe qué hace único a tu negocio..."
                                    />
                                </div>
                            </div>
                        </InfoBox>

                        <div className="flex justify-end pt-8">
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="bg-white text-black font-black px-12 py-6 rounded-3xl text-xl hover:scale-105 active:scale-95 transition-all shadow-[0_0_50px_rgba(255,255,255,0.15)] flex items-center gap-4 disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Save className="w-6 h-6" /> GUARDAR TODO</>}
                            </button>
                        </div>
                    </form>
                </div>

                <MobileNavbar />
            </main>
        </div>
    );
}
