"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles, MessageCircle, Phone, Clock, Search, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface Lead {
    id: string;
    nombre: string;
    whatsapp: string;
    mensaje: string;
    created_at: string;
    atendido?: boolean;
}

export default function LeadsPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [leads, setLeads] = useState<Lead[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    useEffect(() => {
        checkUser();
    }, []);

    const checkUser = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { router.push("/login"); return; }
        setUser(session.user);
        await loadData(session.user.id);
    };

    const loadData = async (userId: string) => {
        try {
            const { data: prof } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .single();

            if (!prof) return;
            setProfile(prof);

            const { data: leadsData } = await supabase
                .from("leads")
                .select("*")
                .eq("negocio_id", prof.id)
                .order("created_at", { ascending: false });

            setLeads(leadsData || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleWhatsApp = (lead: Lead) => {
        const msg = encodeURIComponent(`Hola ${lead.nombre}, vi tu mensaje: "${lead.mensaje}". ¿En qué te puedo ayudar?`);
        window.open(`https://wa.me/${lead.whatsapp.replace(/\D/g, "")}?text=${msg}`, "_blank");
    };

    const filtered = leads.filter(l =>
        l.nombre.toLowerCase().includes(search.toLowerCase()) ||
        l.whatsapp.includes(search) ||
        l.mensaje.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) return (
        <div className="h-screen bg-background flex items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-brand" />
        </div>
    );

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto p-6 md:p-12 mb-20 md:mb-0">
                <div className="max-w-4xl mx-auto">
                    <header className="mb-12">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-4">
                            <Sparkles className="w-3 h-3" /> Centro de Leads
                        </div>
                        <h1 className="text-5xl font-black tracking-tighter italic uppercase">
                            Mensajes <span className="text-brand">Recibidos</span>
                        </h1>
                        <p className="text-gray-500 dark:text-white/55 font-medium mt-2">
                            Clientes que dejaron su interés cuando la tienda estaba cerrada.
                        </p>
                    </header>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="premium-card p-6">
                            <p className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-[0.2em] mb-2">Total Leads</p>
                            <span className="text-4xl font-black italic text-foreground">{leads.length}</span>
                        </div>
                        <div className="premium-card p-6">
                            <p className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-[0.2em] mb-2">Esta Semana</p>
                            <span className="text-4xl font-black italic text-brand">
                                {leads.filter(l => new Date(l.created_at) > new Date(Date.now() - 7 * 86400000)).length}
                            </span>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="relative mb-6">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-white/45" />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Buscar por nombre, WhatsApp o mensaje..."
                            className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 pl-12 pr-4 text-foreground text-sm outline-none focus:border-brand transition-colors placeholder:text-gray-500 dark:text-white/45"
                        />
                    </div>

                    {/* Leads List */}
                    {filtered.length === 0 ? (
                        <div className="text-center py-24 border border-gray-100 dark:border-white/5 border-dashed rounded-[2.5rem]">
                            <MessageCircle className="w-16 h-16 text-gray-400 dark:text-white/25 mx-auto mb-4" />
                            <p className="text-gray-500 dark:text-white/45 font-black uppercase tracking-widest text-xs">
                                {search ? "Sin resultados" : "Aún no hay leads. Comparte tu tienda para recibir mensajes."}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filtered.map(lead => (
                                <div key={lead.id} className="premium-card p-6 flex flex-col md:flex-row gap-6 items-start md:items-center hover:border-brand/30 transition-colors">
                                    {/* Avatar */}
                                    <div className="w-12 h-12 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center shrink-0">
                                        <span className="font-black text-brand text-lg">
                                            {lead.nombre.charAt(0).toUpperCase()}
                                        </span>
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3 mb-1 flex-wrap">
                                            <p className="font-black text-foreground">{lead.nombre}</p>
                                            <span className="text-[10px] font-bold text-gray-500 dark:text-white/45 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full">
                                                {lead.whatsapp}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600 dark:text-white/65 leading-relaxed mb-2 line-clamp-2">{lead.mensaje}</p>
                                        <div className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-white/35 font-bold">
                                            <Clock className="w-3 h-3" />
                                            {format(new Date(lead.created_at), "d MMM yyyy, HH:mm", { locale: es })}
                                        </div>
                                    </div>

                                    {/* Action */}
                                    <button
                                        onClick={() => handleWhatsApp(lead)}
                                        className="shrink-0 flex items-center gap-2 px-5 py-3 bg-[#25D366] text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:brightness-110 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#25D366]/20"
                                    >
                                        <Phone className="w-4 h-4" />
                                        Responder
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <MobileNavbar />
            </main>
        </div>
    );
}
