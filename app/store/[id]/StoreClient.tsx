"use client";

import { useState, useEffect } from "react";
import { 
    MessageCircle, 
    Navigation, 
    Phone, 
    Instagram, 
    ChevronRight, 
    Sparkles, 
    Clock, 
    MapPin,
    Share2,
    Calendar,
    Send
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface StoreClientProps {
    business: any;
    products: any[];
}

export default function StoreClient({ business, products }: StoreClientProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState("");
    const brandColor = business.color_marca || "#FF4D00";

    useEffect(() => {
        checkStatus();
        const timer = setInterval(checkStatus, 60000);
        return () => clearInterval(timer);
    }, []);

    const checkStatus = () => {
        const now = new Date();
        const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
        const dayKey = days[now.getDay()];
        const schedule = business.horarios_atencion?.[dayKey];

        if (!schedule) {
            setIsOpen(false);
            return;
        }

        const [openH, openM] = schedule.open.split(":").map(Number);
        const [closeH, closeM] = schedule.close.split(":").map(Number);
        
        const openTime = new Date(now);
        openTime.setHours(openH, openM, 0);
        
        const closeTime = new Date(now);
        closeTime.setHours(closeH, closeM, 0);

        setIsOpen(now >= openTime && now <= closeTime);
        setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: business.nombre_negocio,
                text: business.eslogan || "Mira mi catálogo digital",
                url: window.location.href,
            });
        } else {
            navigator.clipboard.writeText(window.location.href);
            toast.success("Enlace copiado al portapapeles");
        }
    };

    const flashSales = products.filter(p => {
        const active = p.metadata_ia?.flash_sale_active;
        if (active && p.metadata_ia?.flash_sale_expires_at) {
            return new Date(p.metadata_ia.flash_sale_expires_at) > new Date();
        }
        return active;
    });

    return (
        <div className="min-h-screen bg-black text-white font-sans selection:bg-brand/30 pb-24">
            {/* Immersive Header */}
            <div className="relative h-[40vh] w-full overflow-hidden">
                <div 
                    className="absolute inset-0 opacity-40 blur-3xl scale-150"
                    style={{ backgroundColor: brandColor }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/50 to-black" />
                
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="relative mb-6"
                    >
                        <div className="absolute -inset-4 bg-white/10 blur-2xl rounded-full" />
                        <div className="w-24 h-24 md:w-32 md:h-32 rounded-[2.5rem] bg-brand flex items-center justify-center text-white font-black text-4xl shadow-2xl border-4 border-white shadow-brand/20 overflow-hidden relative z-10">
                            {business.logo_url ? (
                                <Image src={business.logo_url} alt="Logo" fill className="object-cover" sizes="128px" />
                            ) : (
                                business.nombre_negocio.charAt(0).toUpperCase()
                            )}
                        </div>
                        
                        <div className="absolute -bottom-2 -right-2 z-20">
                            <div className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest shadow-xl flex items-center gap-1.5 ${isOpen ? 'bg-green-500 border-green-400 text-black animate-pulse' : 'bg-gray-800 border-white/10 text-white/50'}`}>
                                <div className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-black' : 'bg-gray-500'}`} />
                                {isOpen ? 'Abierto' : 'Cerrado'}
                            </div>
                        </div>
                    </motion.div>

                    <motion.h1 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="text-3xl md:text-5xl font-black italic tracking-tighter uppercase mb-2"
                    >
                        {business.nombre_negocio}
                    </motion.h1>
                    
                    {business.eslogan && (
                        <motion.p 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                            className="text-sm md:text-base text-white/50 font-medium tracking-tight max-w-xs mx-auto italic"
                        >
                            "{business.eslogan}"
                        </motion.p>
                    )}
                </div>

                <div className="absolute top-6 right-6 z-30">
                    <button 
                        onClick={handleShare}
                        className="p-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl hover:bg-white/20 transition-all active:scale-90"
                    >
                        <Share2 className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="max-w-md mx-auto px-6 -mt-8 relative z-40">
                <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
                    <a 
                        href={`https://wa.me/${business.whatsapp_contacto}`}
                        className="flex-1 min-w-[120px] p-4 bg-white text-black bg-brand text-white rounded-[2rem] flex flex-col items-center justify-center gap-2 shadow-2xl shadow-brand/20 hover:scale-105 active:scale-95 transition-all"
                    >
                        <MessageCircle className="w-6 h-6" />
                        <span className="text-[10px] font-black uppercase tracking-widest">WhatsApp</span>
                    </a>
                    {business.latitude && (
                        <a 
                            href={`https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`}
                            className="flex-1 min-w-[120px] p-4 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] flex flex-col items-center justify-center gap-2 hover:bg-white/10 transition-all"
                        >
                            <Navigation className="w-6 h-6" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Mapa</span>
                        </a>
                    )}
                    <a 
                        href={`tel:${business.whatsapp_contacto}`}
                        className="flex-1 min-w-[120px] p-4 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] flex flex-col items-center justify-center gap-2 hover:bg-white/10 transition-all"
                    >
                        <Phone className="w-6 h-6" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Llamar</span>
                    </a>
                </div>
            </div>

            <main className="max-w-md mx-auto px-6 py-12 space-y-12">
                
                {/* Flash Sales Section */}
                <AnimatePresence>
                    {flashSales.length > 0 && (
                        <motion.section 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                        >
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-black italic uppercase tracking-widest flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-brand" /> Ofertas Flash
                                </h2>
                                <div className="text-[10px] font-black text-brand bg-brand/10 border border-brand/20 px-3 py-1 rounded-full uppercase tracking-tighter">Solo x 24h</div>
                            </div>
                            
                            <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                                {flashSales.map((p, i) => (
                                    <Link 
                                        key={p.id}
                                        href={`/p/${p.landing_page_slug}`}
                                        className="relative min-w-[280px] aspect-[4/5] rounded-[2.5rem] overflow-hidden border-2 border-brand group"
                                    >
                                        <Image src={p.asset_renderizado_url} alt={p.metadata_ia?.nombre_producto || "Flash Sale"} fill className="object-cover transition-transform duration-700 group-hover:scale-110" sizes="280px" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-brand/90 to-transparent flex flex-col justify-end p-6">
                                            <div className="bg-white text-brand text-[10px] font-black px-3 py-1 rounded-full w-fit mb-2 uppercase tracking-widest">Lanzamiento IA</div>
                                            <h3 className="text-xl font-black uppercase italic tracking-tighter mb-1 truncate">{p.metadata_ia?.nombre_producto}</h3>
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl font-black">${p.metadata_ia.flash_sale_price}</span>
                                                <span className="text-xs line-through opacity-50 font-bold">${p.precio_original}</span>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </motion.section>
                    )}
                </AnimatePresence>

                {/* Main Product Grid */}
                <section className="space-y-8">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <h2 className="text-xl font-black italic uppercase tracking-widest">Catálogo Completo</h2>
                        <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{products.length} Items</span>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                        {products.map((p, i) => (
                            <motion.div
                                key={p.id}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                            >
                                <Link 
                                    href={`/p/${p.landing_page_slug}`}
                                    className="group flex gap-4 p-4 bg-white/[0.03] backdrop-blur-md rounded-[2rem] border border-white/5 hover:border-brand/30 transition-all hover:bg-white/[0.05]"
                                >
                                    <div className="w-32 h-32 rounded-3xl overflow-hidden shrink-0">
                                        <Image src={p.asset_renderizado_url} alt={p.metadata_ia?.nombre_producto || "Product"} fill className="object-cover group-hover:scale-110 transition-transform duration-500" sizes="128px" />
                                    </div>
                                    <div className="flex flex-col justify-center flex-1 min-w-0">
                                        <p className="text-[10px] font-black text-brand uppercase tracking-widest mb-1">{p.metadata_ia?.categoria || 'Destacado'}</p>
                                        <h3 className="text-lg font-black uppercase italic tracking-tighter leading-tight mb-2 truncate group-hover:text-brand transition-colors">{p.metadata_ia?.nombre_producto}</h3>
                                        <div className="flex items-end justify-between">
                                            <span className="text-2xl font-black">${p.precio_original}</span>
                                            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-brand group-hover:text-white transition-all">
                                                <ChevronRight className="w-5 h-5" />
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* Advanced Info Section */}
                <section className="space-y-6 pt-6">
                    <div className="premium-card p-8 space-y-8">
                        {/* Hours */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-widest text-brand flex items-center gap-2">
                                <Clock className="w-4 h-4" /> Horario de Atención
                            </h3>
                            <div className="space-y-2">
                                {Object.entries(business.horarios_atencion || {}).map(([day, hours]: [string, any]) => (
                                    <div key={day} className={`flex justify-between text-xs font-medium ${day === new Date().toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase() ? 'text-white' : 'text-white/30'}`}>
                                        <span className="capitalize">{day.replace('mon', 'Lunes').replace('tue', 'Martes').replace('wed', 'Miércoles').replace('thu', 'Jueves').replace('fri', 'Viernes').replace('sat', 'Sábado').replace('sun', 'Domingo')}</span>
                                        <span>{hours ? `${hours.open} - ${hours.close}` : 'Cerrado'}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Location */}
                        {business.ubicacion && (
                            <div className="space-y-4 pt-4 border-t border-white/5">
                                <h3 className="text-xs font-black uppercase tracking-widest text-brand flex items-center gap-2">
                                    <MapPin className="w-4 h-4" /> Visítanos
                                </h3>
                                <p className="text-sm font-medium text-white/60 leading-relaxed italic">
                                    📍 {business.ubicacion}
                                </p>
                                {business.latitude && (
                                    <a 
                                        href={`https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`}
                                        target="_blank"
                                        className="inline-flex items-center gap-2 text-[10px] font-black text-brand hover:underline tracking-[0.2em] uppercase"
                                    >
                                        Ver en Google Maps <ArrowRight className="w-3 h-3" />
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                <div className="text-center space-y-4 opacity-30 pt-12">
                    <div className="flex justify-center gap-6">
                        <Instagram className="w-5 h-5" />
                        <Calendar className="w-5 h-5" />
                        <Share2 className="w-5 h-5" />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em]">AI-Link Suite ® {new Date().getFullYear()}</p>
                </div>

            </main>

            {/* Dynamic Sticky Call-to-Action */}
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-xs px-6 z-50">
                <Link 
                    href={isOpen ? `https://wa.me/${business.whatsapp_contacto}` : `/store/${business.id}/contact`}
                    className={`w-full py-5 rounded-[2.5rem] shadow-2xl flex items-center justify-center gap-3 transition-all active:scale-95 group relative overflow-hidden ${isOpen ? 'bg-white text-black' : 'bg-gray-800 text-white shadow-none border border-white/10'}`}
                >
                    <div className="absolute inset-0 bg-brand/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                    {isOpen ? (
                        <>
                            <Send className="w-5 h-5" />
                            <span className="text-xs font-black uppercase tracking-widest">Hacer pedido rápido</span>
                        </>
                    ) : (
                        <>
                            <Calendar className="w-5 h-5" />
                            <span className="text-xs font-black uppercase tracking-widest text-center">Tienda Cerrada - Agendar visita</span>
                        </>
                    )}
                </Link>
            </div>
        </div>
    );
}

function ArrowRight({ className }: { className?: string }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
        </svg>
    )
}
