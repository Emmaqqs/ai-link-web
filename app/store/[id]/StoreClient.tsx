"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
    Calendar,
    ChevronRight,
    Clock,
    Flame,
    MapPin,
    MessageCircle,
    Minus,
    Navigation,
    Phone,
    Plus,
    Search,
    Share2,
    ShoppingBag,
    Sparkles,
    Send,
    Star,
    StarHalf,
    SunMoon,
    Type,
    X,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { formatPrice, getActivePrice, getProductCategory, getProductName } from "@/lib/services/catalogs";
import { supabase } from "@/lib/supabase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface StoreClientProps {
    business: BusinessProfile;
    products: StoreProduct[];
    storePath: string;
}

type BusinessHours = Record<string, { open: string; close: string } | null>;

interface BusinessProfile {
    id: string;
    store_username?: string;
    nombre_negocio: string;
    whatsapp_contacto: string;
    logo_url?: string;
    color_marca?: string;
    eslogan?: string;
    horarios_atencion?: BusinessHours;
    latitude?: number;
    longitude?: number;
    ubicacion?: string;
    metodos_pago?: {
        efectivo?: boolean;
        transferencia?: boolean;
        clabe_interbancaria?: string | null;
        pago_online?: boolean;
        carrito_habilitado?: boolean;
    };
    metodos_envio?: {
        retiro_tienda?: boolean;
        envio_local?: boolean;
        rappi?: boolean;
        didi_food?: boolean;
        uber_eats?: boolean;
        rappi_url?: string | null;
        didi_food_url?: string | null;
        uber_eats_url?: string | null;
    };
    stripe_config?: {
        enabled?: boolean;
        publishable_key?: string | null;
        account_id?: string | null;
        price_id?: string | null;
    };
}

interface Opinion {
    id: string;
    negocio_id: string;
    inventario_id: string | null;
    parent_id: string | null;
    autor_nombre: string;
    autor_contacto?: string | null;
    rating: number | null;
    comentario: string;
    es_respuesta_owner: boolean;
    created_at: string;
}

interface StoreProduct {
    id: string;
    asset_renderizado_url: string;
    landing_page_slug: string;
    precio_original: number;
    copy_generado?: string;
    metadata_ia?: {
        nombre_producto?: string;
        categoria?: string;
        tags?: string[];
        destacado?: boolean;
        descripcion_larga?: string;
        flash_sale_active?: boolean;
        flash_sale_price?: number;
        flash_sale_expires_at?: string;
    };
}

interface CatalogProduct extends StoreProduct {
    displayName: string;
    category: string;
    activePrice: number;
    isFlashActive: boolean;
    isFeatured: boolean;
}

interface ProductOpinionAggregate {
    avg: number;
    count: number;
}

export default function StoreClient({ business, products, storePath }: StoreClientProps) {
    const [isOpen, setIsOpen] = useState(() => calculateOpenStatus(business.horarios_atencion));
    const [query, setQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState("Todos");
    const [cart, setCart] = useState<CatalogProduct[]>([]);
    const [opinions, setOpinions] = useState<Opinion[]>([]);
    const [loadingOpinions, setLoadingOpinions] = useState(true);
    const [opinionName, setOpinionName] = useState("");
    const [opinionComment, setOpinionComment] = useState("");
    const [opinionRating, setOpinionRating] = useState(5);
    const [sendingOpinion, setSendingOpinion] = useState(false);
    const [productOpinionMap, setProductOpinionMap] = useState<Record<string, ProductOpinionAggregate>>({});
    const [largeTextMode, setLargeTextMode] = useState(false);
    const [highContrastMode, setHighContrastMode] = useState(false);
    const brandColor = business.color_marca || "#FF4D00";
    const paymentMethods = business.metodos_pago || {};
    const deliveryMethods = business.metodos_envio || {};
    const cartEnabled = paymentMethods.carrito_habilitado ?? true;
    const orderingDisabled = !isOpen;

    const refreshStatus = useCallback(() => {
        setIsOpen(calculateOpenStatus(business.horarios_atencion));
    }, [business.horarios_atencion]);

    useEffect(() => {
        const timer = setInterval(refreshStatus, 60000);
        return () => clearInterval(timer);
    }, [refreshStatus]);

    const loadOpinions = useCallback(async () => {
        setLoadingOpinions(true);
        const { data, error } = await supabase
            .from("opiniones")
            .select("*")
            .eq("negocio_id", business.id)
            .is("inventario_id", null)
            .order("created_at", { ascending: false });

        if (error) {
            toast.error("No se pudieron cargar las opiniones");
        } else {
            setOpinions((data || []) as Opinion[]);
        }
        setLoadingOpinions(false);
    }, [business.id]);

    useEffect(() => {
        loadOpinions();
    }, [loadOpinions]);

    const loadProductOpinions = useCallback(async () => {
        const { data, error } = await supabase
            .from("opiniones")
            .select("inventario_id,rating")
            .eq("negocio_id", business.id)
            .eq("es_respuesta_owner", false)
            .not("inventario_id", "is", null);

        if (error) {
            return;
        }

        const grouped: Record<string, { total: number; count: number }> = {};
        for (const row of data || []) {
            const productId = row.inventario_id as string | null;
            const rating = row.rating as number | null;
            if (!productId || typeof rating !== "number") continue;
            if (!grouped[productId]) {
                grouped[productId] = { total: 0, count: 0 };
            }
            grouped[productId].total += rating;
            grouped[productId].count += 1;
        }

        const aggregate: Record<string, ProductOpinionAggregate> = {};
        Object.entries(grouped).forEach(([productId, value]) => {
            aggregate[productId] = {
                avg: value.count > 0 ? value.total / value.count : 0,
                count: value.count,
            };
        });
        setProductOpinionMap(aggregate);
    }, [business.id]);

    useEffect(() => {
        loadProductOpinions();
    }, [loadProductOpinions]);

    const enrichedProducts = useMemo(() => products.map(product => {
        const isFlashActive = !!(product.metadata_ia?.flash_sale_active &&
            (!product.metadata_ia?.flash_sale_expires_at || new Date(product.metadata_ia.flash_sale_expires_at) > new Date()));

        return {
            ...product,
            displayName: getProductName(product),
            category: getProductCategory(product),
            activePrice: getActivePrice(product),
            isFlashActive,
            isFeatured: !!product.metadata_ia?.destacado || isFlashActive,
        };
    }), [products]);

    const categories = useMemo(() => {
        const unique = Array.from(new Set(enrichedProducts.map(product => product.category)));
        return ["Todos", ...unique];
    }, [enrichedProducts]);

    const filteredProducts = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return enrichedProducts.filter(product => {
            const matchesCategory = activeCategory === "Todos" || product.category === activeCategory;
            const matchesQuery = !normalizedQuery ||
                product.displayName.toLowerCase().includes(normalizedQuery) ||
                product.copy_generado?.toLowerCase().includes(normalizedQuery) ||
                (product.metadata_ia?.tags || []).join(" ").toLowerCase().includes(normalizedQuery);
            return matchesCategory && matchesQuery;
        });
    }, [activeCategory, enrichedProducts, query]);

    const flashSales = enrichedProducts.filter(product => product.isFlashActive);
    const featuredProducts = useMemo(() => {
        const highlyRated = enrichedProducts
            .filter(product => (productOpinionMap[product.id]?.avg || 0) >= 4.0 && (productOpinionMap[product.id]?.count || 0) > 0)
            .sort((a, b) => {
                const ratingA = productOpinionMap[a.id];
                const ratingB = productOpinionMap[b.id];
                const avgDiff = (ratingB?.avg || 0) - (ratingA?.avg || 0);
                if (avgDiff !== 0) return avgDiff;
                return (ratingB?.count || 0) - (ratingA?.count || 0);
            });

        let finalFeatured = [...highlyRated];

        // Fill with manually featured products if we don't have 6 highly rated ones
        if (finalFeatured.length < 6) {
            const manualFeatured = enrichedProducts
                .filter(p => p.isFeatured && !finalFeatured.find(f => f.id === p.id))
                .slice(0, 6 - finalFeatured.length);
            finalFeatured = [...finalFeatured, ...manualFeatured];
        }

        return finalFeatured.slice(0, 6);
    }, [enrichedProducts, productOpinionMap]);

    const ratedProducts = Object.values(productOpinionMap);
    const averageProductRating = ratedProducts.length > 0
        ? ratedProducts.reduce((sum, item) => sum + item.avg, 0) / ratedProducts.length
        : 0;
    const openDaysLabel = getOpenDaysLabel(business.horarios_atencion);
    const topLevelOpinions = opinions.filter(op => !op.parent_id && !op.es_respuesta_owner);
    const repliesByParent = opinions.reduce<Record<string, Opinion[]>>((acc, op) => {
        if (op.parent_id && op.es_respuesta_owner) {
            if (!acc[op.parent_id]) acc[op.parent_id] = [];
            acc[op.parent_id].push(op);
        }
        return acc;
    }, {});
    const ratedOpinions = topLevelOpinions.filter(op => typeof op.rating === "number");
    const averageOpinionRating = ratedOpinions.length > 0
        ? ratedOpinions.reduce((sum, op) => sum + (op.rating || 0), 0) / ratedOpinions.length
        : 0;
    const ratingDistribution = [5, 4, 3, 2, 1].map(star => {
        const count = ratedOpinions.filter(op => {
            const rating = op.rating || 0;
            return rating >= star - 0.5 && rating < star + 0.5;
        }).length;
        return {
            star,
            count,
            pct: ratedOpinions.length > 0 ? (count / ratedOpinions.length) * 100 : 0,
        };
    });

    useEffect(() => {
        if (typeof window === "undefined") return;
        setLargeTextMode(window.localStorage.getItem("store-a11y-large-text") === "1");
        setHighContrastMode(window.localStorage.getItem("store-a11y-high-contrast") === "1");
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        window.localStorage.setItem("store-a11y-large-text", largeTextMode ? "1" : "0");
    }, [largeTextMode]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        window.localStorage.setItem("store-a11y-high-contrast", highContrastMode ? "1" : "0");
    }, [highContrastMode]);

    useEffect(() => {
        if (!cartEnabled || typeof window === "undefined") {
            setCart([]);
            return;
        }

        const params = new URLSearchParams(window.location.search);
        const cartParam = params.get("cart");
        if (cartParam) {
            const ids = cartParam.split(",");
            const idSet = new Set(ids);
            const restored = enrichedProducts.filter(product => idSet.has(product.id));
            if (restored.length > 0) {
                setCart(restored);
                toast.success("Pedido importado correctamente");
                
                params.delete("cart");
                const newUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
                window.history.replaceState(null, "", newUrl);
                return;
            }
        }

        const key = `store-cart:${business.id}`;
        const saved = window.localStorage.getItem(key);
        if (!saved) return;

        try {
            const savedIds = JSON.parse(saved) as string[];
            const idSet = new Set(savedIds);
            const restored = enrichedProducts.filter(product => idSet.has(product.id));
            setCart(restored);
        } catch {
            window.localStorage.removeItem(key);
        }
    }, [business.id, cartEnabled, enrichedProducts]);

    useEffect(() => {
        if (!cartEnabled || typeof window === "undefined") return;
        const key = `store-cart:${business.id}`;
        window.localStorage.setItem(key, JSON.stringify(cart.map(item => item.id)));
    }, [business.id, cart, cartEnabled]);

    const handleShare = async () => {
        if (navigator.share) {
            await navigator.share({
                title: business.nombre_negocio,
                text: business.eslogan || "Mira mi catálogo digital",
                url: window.location.href,
            });
        } else {
            await navigator.clipboard.writeText(window.location.href);
            toast.success("Enlace copiado");
        }
    };

    const toggleCart = (product: CatalogProduct) => {
        if (!cartEnabled) {
            toast.error("La tienda no tiene carrito habilitado");
            return;
        }
        if (orderingDisabled) {
            toast.error("La tienda está cerrada. Intenta en un día hábil o deja un mensaje.");
            return;
        }
        setCart(current => current.some(item => item.id === product.id)
            ? current.filter(item => item.id !== product.id)
            : [...current, product]
        );
    };

    const submitOpinion = async () => {
        if (!opinionName.trim() || !opinionComment.trim()) {
            toast.error("Escribe tu nombre y comentario");
            return;
        }

        setSendingOpinion(true);
        const payload = {
            negocio_id: business.id,
            inventario_id: null,
            parent_id: null,
            autor_nombre: opinionName.trim(),
            rating: opinionRating,
            comentario: opinionComment.trim(),
            es_respuesta_owner: false,
        };

        const { error } = await supabase.from("opiniones").insert(payload);
        if (error) {
            toast.error("No se pudo enviar tu opinión");
        } else {
            setOpinionName("");
            setOpinionComment("");
            setOpinionRating(5);
            toast.success("Gracias por tu opinión");
            await loadOpinions();
        }
        setSendingOpinion(false);
    };

    const buildWhatsAppUrl = () => {
        const items = cart.map((product, index) => {
            const url = `${window.location.origin}/p/${product.landing_page_slug}`;
            return `${index + 1}. ${product.displayName} - ${formatPrice(product.activePrice)}\n${url}`;
        }).join("\n\n");

        const paymentList = [
            paymentMethods.efectivo ? "Efectivo" : null,
            paymentMethods.transferencia ? "Transferencia" : null,
            paymentMethods.pago_online ? "Pago online (Stripe)" : null,
        ].filter(Boolean).join(", ");

        const text = [
            `Hola, quiero pedir estos productos de ${business.nombre_negocio}:`,
            "",
            items,
            "",
            "Lo vi en AiLink. ¿Cómo podemos coordinar el pago y envío?"
        ].filter(Boolean).join("\n");

        return `https://wa.me/${business.whatsapp_contacto}?text=${encodeURIComponent(text)}`;
    };

    return (
        <div
            className={`min-h-screen text-white font-sans pb-32 ${largeTextMode ? "text-[17px]" : "text-base"} ${highContrastMode ? "bg-black contrast-125" : "bg-[#050505]"}`}
            style={{
                "--catalog-brand": brandColor,
                "--catalog-brand-soft": `${brandColor}1A`,
                "--catalog-brand-border": `${brandColor}40`,
            } as CSSProperties & Record<"--catalog-brand" | "--catalog-brand-soft" | "--catalog-brand-border", string>}
        >
            <a href="#catalogo-principal" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:text-black focus:px-4 focus:py-2 focus:rounded-xl focus:font-black">
                Saltar al catálogo
            </a>
            <header className="relative overflow-hidden border-b border-white/10">
                <div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(circle at 30% 0%, ${brandColor}, transparent 45%)` }} />
                <div className="relative max-w-7xl mx-auto px-5 md:px-10 py-6 md:py-10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10">
                        <div className="flex items-center gap-4 min-w-0">
                            <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-3xl overflow-hidden bg-white/10 border border-white/15 shrink-0">
                                {business.logo_url ? (
                                    <Image src={business.logo_url} alt={business.nombre_negocio} fill className="object-cover" sizes="80px" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-2xl font-black" style={{ backgroundColor: brandColor }}>
                                        {business.nombre_negocio?.charAt(0)?.toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest mb-2 ${isOpen ? "bg-green-500/15 border-green-500/30 text-green-300" : "bg-white/5 border-white/10 text-white/40"}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? "bg-green-300" : "bg-white/30"}`} />
                                    {isOpen ? "Abierto ahora" : "Cerrado ahora"}
                                </div>
                                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black italic uppercase tracking-tighter break-words line-clamp-2">{business.nombre_negocio}</h1>
                                {business.eslogan && <p className="text-sm md:text-lg text-white/50 font-medium italic mt-1 max-w-2xl">&quot;{business.eslogan}&quot;</p>}
                                <p className="text-[11px] md:text-xs font-black uppercase tracking-widest text-white/70 mt-3 break-words line-clamp-2">Días hábiles: {openDaysLabel}</p>
                                {!isOpen && (
                                    <p className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/40 text-red-200 text-[10px] font-black uppercase tracking-widest">
                                        Tienda no disponible ahora. Intenta en día hábil o envía mensaje.
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                            <button
                                type="button"
                                onClick={() => setLargeTextMode(value => !value)}
                                aria-pressed={largeTextMode}
                                title="Alternar tamaño de texto"
                                aria-label="Texto grande"
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border shrink-0 ${largeTextMode ? "bg-white text-black border-white" : "bg-white/10 border-white/15 text-white/70"}`}
                            >
                                <Type className="w-5 h-5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setHighContrastMode(value => !value)}
                                aria-pressed={highContrastMode}
                                title="Alternar alto contraste"
                                aria-label="Alto contraste"
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border shrink-0 ${highContrastMode ? "bg-white text-black border-white" : "bg-white/10 border-white/15 text-white/70"}`}
                            >
                                <SunMoon className="w-5 h-5" />
                            </button>
                            <button onClick={handleShare} className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center hover:bg-white/15 transition-all shrink-0" aria-label="Compartir tienda">
                                <Share2 className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-end">
                        <div className="space-y-5">
                            <div className="relative">
                                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                                <input
                                    value={query}
                                    onChange={event => setQuery(event.target.value)}
                                    placeholder="Buscar producto, categoría o etiqueta..."
                                    className="w-full bg-white/10 border border-white/15 rounded-3xl py-5 pl-14 pr-5 text-white font-bold outline-none focus:border-[var(--catalog-brand)] placeholder:text-white/30"
                                />
                            </div>
                            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                {categories.map(category => (
                                    <button
                                        key={category}
                                        onClick={() => setActiveCategory(category)}
                                        className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap border transition-all ${activeCategory === category ? "text-white border-[var(--catalog-brand-border)] bg-[var(--catalog-brand-soft)]" : "text-white/45 border-white/10 bg-white/5 hover:text-white"}`}
                                    >
                                        {category}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <QuickAction href={`https://wa.me/${business.whatsapp_contacto}`} icon={<MessageCircle className="w-5 h-5" />} label="WhatsApp" primary />
                            {business.latitude && business.longitude ? (
                                <QuickAction href={`https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`} icon={<Navigation className="w-5 h-5" />} label="Mapa" />
                            ) : (
                                <QuickAction href={`tel:${business.whatsapp_contacto}`} icon={<Phone className="w-5 h-5" />} label="Llamar" />
                            )}
                            <QuickAction href={isOpen ? `https://wa.me/${business.whatsapp_contacto}` : `${storePath}/contact`} icon={isOpen ? <ShoppingBag className="w-5 h-5" /> : <Calendar className="w-5 h-5" />} label={isOpen ? "Pedir" : "Agendar"} />
                        </div>
                        <Link href={`${storePath}/contact`} className="inline-flex mt-3 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-colors">
                            ¿Tienes dudas? Envíanos un mensaje
                        </Link>
                    </div>

                    {/* Calificación General de la Tienda (Modal Trigger) */}
                    <div className="mt-8">
                        <Dialog>
                            <DialogTrigger asChild>
                                <button className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/10 transition-colors">
                                    <div className="flex items-center gap-1.5 text-marketing">
                                        <Star className="w-5 h-5 fill-current" />
                                        <span className="text-lg font-black text-white">{averageOpinionRating.toFixed(1)}</span>
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-white/50 border-l border-white/10 pl-3">
                                        Ver calificaciones
                                    </span>
                                </button>
                            </DialogTrigger>
                            <DialogContent className="bg-[#050505] text-white border-white/10 sm:max-w-xl">
                                <DialogHeader>
                                    <DialogTitle className="text-2xl font-black italic uppercase tracking-tighter">Reseñas de la tienda</DialogTitle>
                                </DialogHeader>
                                <div className="grid md:grid-cols-2 gap-4 mt-4">
                                    <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Calificación de la tienda</p>
                                        <div className="flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-3xl font-black tracking-tight">{averageOpinionRating.toFixed(1)}</p>
                                                <p className="text-[10px] text-white/45 font-bold mt-1">{ratedOpinions.length} reseñas generales</p>
                                            </div>
                                            <StarRatingDisplay value={averageOpinionRating} />
                                        </div>
                                    </div>
                                    <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Calificación de productos</p>
                                        <div className="flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-3xl font-black tracking-tight">{averageProductRating.toFixed(1)}</p>
                                                <p className="text-[10px] text-white/45 font-bold mt-1">{ratedProducts.length} productos con reseñas</p>
                                            </div>
                                            <StarRatingDisplay value={averageProductRating} />
                                        </div>
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>

                </div>
            </header>

            <main id="catalogo-principal" className="max-w-7xl mx-auto px-5 md:px-10 py-10 md:py-14 space-y-14">
                
                {/* Modal de pagos y envío */}
                <Dialog>
                    <DialogTrigger asChild>
                        <button className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white hover:bg-white/10 transition-colors w-fit mx-auto md:mx-0">
                            <ShoppingBag className="w-4 h-4" /> Ver métodos de pago y envío
                        </button>
                    </DialogTrigger>
                    <DialogContent className="bg-[#050505] text-white border-white/10 sm:max-w-xl">
                        <DialogHeader>
                            <DialogTitle className="text-xl font-black italic uppercase tracking-tighter">Pagos y Envíos</DialogTitle>
                        </DialogHeader>
                        <div className="grid sm:grid-cols-2 gap-4 md:gap-5 mt-4">
                            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 md:p-5 space-y-3">
                                <h3 className="text-[10px] font-black uppercase tracking-widest text-white/40">Métodos de pago</h3>
                                <div className="flex flex-wrap gap-1.5">
                                    {paymentMethods.efectivo && <span className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60">Efectivo</span>}
                                    {paymentMethods.transferencia && <span className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60">Transferencia</span>}
                                    {paymentMethods.pago_online && <span className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60">Stripe</span>}
                                </div>
                                {paymentMethods.transferencia && paymentMethods.clabe_interbancaria && (
                                    <p className="text-[11px] text-white/50 font-bold">CLABE: <span className="font-mono">{paymentMethods.clabe_interbancaria}</span></p>
                                )}
                                <p className="text-[10px] text-white/40 font-medium leading-relaxed mt-2">
                                    *Nota: El negocio debe confirmar recepción. Plataforma sin responsabilidad.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 md:p-5 space-y-3">
                                <h3 className="text-[10px] font-black uppercase tracking-widest text-white/40">Envío y entrega</h3>
                                <div className="flex flex-wrap gap-1.5 mb-2">
                                    {deliveryMethods.retiro_tienda && <span className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60">Retiro en tienda</span>}
                                    {deliveryMethods.envio_local && <span className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60">Envío local</span>}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {deliveryMethods.rappi && (
                                        <a href={deliveryMethods.rappi_url || undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5 hover:bg-white/10">
                                            <Image src="/delivery/rappi.svg" alt="Rappi" width={14} height={14} />
                                            <span className="text-[9px] font-black uppercase tracking-wider text-white/60">Rappi</span>
                                        </a>
                                    )}
                                    {deliveryMethods.didi_food && (
                                        <a href={deliveryMethods.didi_food_url || undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5 hover:bg-white/10">
                                            <Image src="/delivery/didi-food.svg" alt="Didi" width={14} height={14} />
                                            <span className="text-[9px] font-black uppercase tracking-wider text-white/60">Didi Food</span>
                                        </a>
                                    )}
                                    {deliveryMethods.uber_eats && (
                                        <a href={deliveryMethods.uber_eats_url || undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5 hover:bg-white/10">
                                            <Image src="/delivery/uber-eats.svg" alt="Uber" width={14} height={14} />
                                            <span className="text-[9px] font-black uppercase tracking-wider text-white/60">Uber Eats</span>
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
                {flashSales.length > 0 && (
                    <CatalogSection title="Ofertas Flash" icon={<Flame className="w-5 h-5 text-red-400" />} count={flashSales.length}>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                            {flashSales.map(product => (
                                <ProductTile key={product.id} product={product} selected={cart.some(item => item.id === product.id)} onToggleCart={toggleCart} ratingInfo={productOpinionMap[product.id]} featured disabled={orderingDisabled} cartEnabled={cartEnabled} />
                            ))}
                        </div>
                    </CatalogSection>
                )}

                {featuredProducts.length > 0 && (
                    <CatalogSection title="Más destacadas" icon={<Star className="w-5 h-5 text-marketing" />} count={featuredProducts.length}>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                            {featuredProducts.map(product => (
                                <ProductTile key={product.id} product={product} selected={cart.some(item => item.id === product.id)} onToggleCart={toggleCart} ratingInfo={productOpinionMap[product.id]} disabled={orderingDisabled} cartEnabled={cartEnabled} />
                            ))}
                        </div>
                    </CatalogSection>
                )}

                <CatalogSection title="Catálogo completo" icon={<Sparkles className="w-5 h-5 text-[var(--catalog-brand)]" />} count={filteredProducts.length}>
                    {filteredProducts.length === 0 ? (
                        <div className="border border-white/10 border-dashed rounded-3xl py-20 text-center text-white/30 font-black uppercase tracking-widest text-xs">
                            Sin productos para esta búsqueda
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                            {filteredProducts.map(product => (
                                <ProductTile key={product.id} product={product} selected={cart.some(item => item.id === product.id)} onToggleCart={toggleCart} ratingInfo={productOpinionMap[product.id]} compact disabled={orderingDisabled} cartEnabled={cartEnabled} />
                            ))}
                        </div>
                    )}
                </CatalogSection>

                <section className="grid md:grid-cols-2 gap-5">
                    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-7">
                        <h3 className="text-xs font-black uppercase tracking-widest text-[var(--catalog-brand)] flex items-center gap-2 mb-4">
                            <Clock className="w-4 h-4" /> Horario
                        </h3>
                        <div className="space-y-2">
                            {Object.entries(business.horarios_atencion || {}).map(([day, hours]) => (
                                <div key={day} className="flex justify-between text-sm font-bold text-white/50">
                                    <span>{translateDay(day)}</span>
                                    <span>{hours ? `${hours.open} - ${hours.close}` : "Cerrado"}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    {business.ubicacion && (
                        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-7">
                            <h3 className="text-xs font-black uppercase tracking-widest text-[var(--catalog-brand)] flex items-center gap-2 mb-4">
                                <MapPin className="w-4 h-4" /> Visítanos
                            </h3>
                            <p className="text-white/55 font-medium leading-relaxed">{business.ubicacion}</p>
                            {business.latitude && business.longitude && (
                                <div className="mt-4 rounded-2xl overflow-hidden border border-white/10">
                                    <iframe
                                        title="Mapa del negocio"
                                        src={`https://maps.google.com/maps?q=${business.latitude},${business.longitude}&z=15&output=embed`}
                                        className="w-full h-56"
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </section>



                <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-7 space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-5">
                        <div>
                            <h3 className="text-xl font-black italic uppercase tracking-tighter">Opiniones</h3>
                            <p className="text-sm text-white/45 font-medium">Lo que dicen clientes sobre la tienda</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 min-w-48">
                            <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Calificación promedio</p>
                            <div className="flex items-center gap-3">
                                <p className="text-3xl font-black tracking-tight">{averageOpinionRating.toFixed(1)}</p>
                                <div>
                                    <StarRatingDisplay value={averageOpinionRating} />
                                    <p className="text-xs text-white/45 font-bold mt-1">{ratedOpinions.length} reseñas</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-5">
                        <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3">
                            {ratingDistribution.map(item => (
                                <div key={item.star} className="flex items-center gap-3">
                                    <div className="w-12 shrink-0 text-xs font-black text-white/70">{item.star}.0</div>
                                    <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                                        <div className="h-full rounded-full bg-marketing" style={{ width: `${item.pct}%` }} />
                                    </div>
                                    <div className="w-8 text-right text-xs font-bold text-white/45">{item.count}</div>
                                </div>
                            ))}
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3">
                            <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Deja tu reseña</p>
                            <input
                                value={opinionName}
                                onChange={event => setOpinionName(event.target.value)}
                                placeholder="Tu nombre"
                                className="w-full bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-sm font-bold outline-none"
                            />
                            <StarRatingInput value={opinionRating} onChange={setOpinionRating} compact />
                            <textarea
                                value={opinionComment}
                                onChange={event => setOpinionComment(event.target.value)}
                                placeholder="Cuéntanos tu experiencia"
                                className="w-full h-28 bg-white/10 border border-white/15 rounded-2xl p-4 text-sm font-medium outline-none resize-none"
                            />
                            <button
                                onClick={submitOpinion}
                                disabled={sendingOpinion}
                                className="px-5 py-3 rounded-2xl bg-[var(--catalog-brand)] text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 disabled:opacity-60"
                            >
                                <Send className="w-4 h-4" /> {sendingOpinion ? "Enviando..." : "Publicar opinión"}
                            </button>
                        </div>
                    </div>

                    {loadingOpinions ? (
                        <p className="text-white/40 text-sm font-bold">Cargando opiniones...</p>
                    ) : topLevelOpinions.length === 0 ? (
                        <p className="text-white/40 text-sm font-bold">Aún no hay opiniones. Sé la primera persona en comentar.</p>
                    ) : (
                        <div className="space-y-4">
                            {topLevelOpinions.map(opinion => (
                                <div key={opinion.id} className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-sm font-black uppercase">
                                                {opinion.autor_nombre.slice(0, 1)}
                                            </div>
                                            <div>
                                                <p className="font-black text-sm uppercase tracking-wider">{opinion.autor_nombre}</p>
                                                <p className="text-[11px] text-white/40 font-bold">{formatOpinionDate(opinion.created_at)}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <StarRatingDisplay value={opinion.rating || 0} />
                                            <p className="text-[11px] text-white/40 font-bold mt-1">{(opinion.rating || 0).toFixed(1)}</p>
                                        </div>
                                    </div>
                                    <p className="text-sm text-white/70 leading-relaxed">{opinion.comentario}</p>
                                    {(repliesByParent[opinion.id] || []).map(reply => (
                                        <div key={reply.id} className="ml-4 rounded-xl border border-[var(--catalog-brand-border)] bg-[var(--catalog-brand-soft)] p-3">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-[var(--catalog-brand)] mb-1">Respuesta de la tienda</p>
                                            <p className="text-sm text-white">{reply.comentario}</p>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>

            {cartEnabled && cart.length > 0 && (
                <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1rem)] sm:w-[calc(100%-2rem)] max-w-xl">
                    <div className="bg-white text-black rounded-[2rem] shadow-2xl p-2 sm:p-3 flex items-center gap-2 sm:gap-3">
                        <button onClick={() => setCart([])} className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-black/5 flex items-center justify-center shrink-0">
                            <X className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <div className="flex-1 min-w-0">
                            <p className="font-black text-[10px] sm:text-sm uppercase tracking-tight">{cart.length} productos elegidos</p>
                            <p className="text-[9px] sm:text-[11px] text-black/45 font-bold truncate">{cart.map(getProductName).join(", ")}</p>
                        </div>
                        <button
                            onClick={async () => {
                                const url = new URL(window.location.href);
                                url.searchParams.set("cart", cart.map(item => item.id).join(","));
                                await navigator.clipboard.writeText(url.toString());
                                toast.success("Enlace de tu pedido copiado");
                            }}
                            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-black/5 flex items-center justify-center shrink-0 hover:bg-black/10 transition-colors"
                            title="Copiar link del carrito"
                        >
                            <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <a
                            href={orderingDisabled ? `${storePath}/contact` : buildWhatsAppUrl()}
                            target={orderingDisabled ? undefined : "_blank"}
                            rel="noopener noreferrer"
                            onClick={() => {
                                if (!orderingDisabled) {
                                    setTimeout(() => setCart([]), 500);
                                }
                            }}
                            className={`px-5 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shrink-0 ${orderingDisabled ? "bg-black/10 text-black/50" : "bg-[#25D366] text-black"}`}
                        >
                            <MessageCircle className="w-4 h-4" /> {orderingDisabled ? "Tienda cerrada" : "Pedir"}
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}

function QuickAction({ href, icon, label, primary = false }: { href: string; icon: ReactNode; label: string; primary?: boolean }) {
    return (
        <a
            href={href}
            className={`min-h-24 rounded-3xl flex flex-col items-center justify-center gap-2 border transition-all hover:scale-[1.02] active:scale-95 ${primary ? "bg-[var(--catalog-brand)] border-[var(--catalog-brand)] text-white shadow-2xl" : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"}`}
        >
            {icon}
            <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
        </a>
    );
}

function CatalogSection({ title, icon, count, children }: { title: string; icon: ReactNode; count: number; children: ReactNode }) {
    return (
        <section className="space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <h2 className="text-xl md:text-2xl font-black italic uppercase tracking-tighter flex items-center gap-3">
                    {icon} {title}
                </h2>
                <span className="text-[10px] font-black text-white/35 uppercase tracking-widest">{count} items</span>
            </div>
            {children}
        </section>
    );
}

function ProductTile({ product, selected, onToggleCart, ratingInfo, featured = false, compact = false, disabled = false, cartEnabled = true }: { product: CatalogProduct; selected: boolean; onToggleCart: (product: CatalogProduct) => void; ratingInfo?: ProductOpinionAggregate; featured?: boolean; compact?: boolean; disabled?: boolean; cartEnabled?: boolean }) {
    return (
        <motion.article
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`group rounded-3xl flex flex-col overflow-hidden border bg-white/[0.03] hover:bg-white/[0.06] transition-all h-full ${featured ? "border-[var(--catalog-brand-border)]" : "border-white/10"}`}
        >
            <Link href={`/p/${product.landing_page_slug}`} className={`block relative w-full ${compact ? "aspect-square" : "aspect-[4/3] sm:aspect-[4/3]"} bg-black overflow-hidden shrink-0`}>
                <Image src={product.asset_renderizado_url} alt={product.displayName} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 768px) 50vw, 33vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute top-2 left-2 sm:top-4 sm:left-4 flex flex-wrap gap-1 sm:gap-2">
                    {product.isFlashActive && <span className="bg-red-600 text-white text-[8px] sm:text-[10px] font-black uppercase tracking-widest px-2 py-0.5 sm:px-3 sm:py-1 rounded-full">Flash</span>}
                    {product.metadata_ia?.destacado && <span className="bg-marketing text-black text-[8px] sm:text-[10px] font-black uppercase tracking-widest px-2 py-0.5 sm:px-3 sm:py-1 rounded-full">Top</span>}
                </div>
                <div className="absolute bottom-2 left-2 right-2 sm:bottom-4 sm:left-4 sm:right-4">
                    <p className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-[var(--catalog-brand)] mb-0.5 sm:mb-1 truncate">{product.category}</p>
                    <h3 className="font-black text-sm sm:text-lg uppercase italic tracking-tighter truncate">{product.displayName}</h3>
                </div>
            </Link>
            <div className="p-3 sm:p-5 space-y-2 sm:space-y-4 flex flex-col flex-grow">
                {!compact && <p className="text-xs sm:text-sm text-white/45 line-clamp-2 font-medium leading-relaxed">{product.metadata_ia?.descripcion_larga || product.copy_generado}</p>}
                
                <div className="mt-auto">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-1 sm:gap-3 mb-2 sm:mb-3">
                        {ratingInfo && ratingInfo.count > 0 ? (
                            <div className="flex items-center gap-1 sm:gap-2">
                                <StarRatingDisplay value={ratingInfo.avg} />
                                <span className="text-[10px] sm:text-xs font-black text-white/60">{ratingInfo.avg.toFixed(1)} ({ratingInfo.count})</span>
                            </div>
                        ) : (
                            <p className="text-[10px] sm:text-xs font-bold text-white/40">Sin opiniones todavía</p>
                        )}
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                        <div className="min-w-0 flex-shrink truncate">
                            {product.isFlashActive && <p className="text-[10px] sm:text-xs text-red-300 line-through font-bold truncate">{formatPrice(product.precio_original)}</p>}
                            <p className="text-base sm:text-2xl font-black tracking-tighter truncate">{formatPrice(product.activePrice)}</p>
                        </div>
                        <div className="flex gap-1 sm:gap-2 shrink-0">
                            {cartEnabled && (
                                <button
                                    onClick={() => onToggleCart(product)}
                                    disabled={disabled}
                                    className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${selected ? "bg-success text-black" : "bg-white/10 text-white hover:bg-white/15"}`}
                                    title={selected ? "Quitar del pedido" : "Agregar al pedido"}
                                >
                                    {selected ? <Minus className="w-4 h-4 sm:w-5 sm:h-5" /> : <Plus className="w-4 h-4 sm:w-5 sm:h-5" />}
                                </button>
                            )}
                            <Link href={`/p/${product.landing_page_slug}`} className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[var(--catalog-brand)] text-white flex items-center justify-center">
                                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </motion.article>
    );
}

function DeliveryCard({ name, logoSrc, href }: { name: string; logoSrc: string; href?: string }) {
    const card = (
        <div className="rounded-2xl border border-white/10 bg-black/20 p-3 flex items-center gap-3 min-h-16">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0 bg-white/5 relative">
                <Image src={logoSrc} alt={name} fill className="object-cover" sizes="40px" />
            </div>
            <div>
                <p className="text-xs font-black uppercase tracking-wider">{name}</p>
                <p className="text-[10px] text-white/40 font-bold">{href ? "Disponible" : "Consultar en tienda"}</p>
            </div>
        </div>
    );

    if (!href) return card;

    return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="block hover:scale-[1.01] transition-transform">
            {card}
        </a>
    );
}

function StarRatingDisplay({ value }: { value: number }) {
    const clamped = Math.max(0, Math.min(5, value));
    return (
        <div className="flex items-center gap-0.5 sm:gap-1 text-marketing">
            {Array.from({ length: 5 }).map((_, index) => {
                const step = index + 1;
                if (clamped >= step) return <Star key={index} className="w-3 h-3 sm:w-4 sm:h-4 fill-current" />;
                if (clamped >= step - 0.5) return <StarHalf key={index} className="w-3 h-3 sm:w-4 sm:h-4 fill-current" />;
                return <Star key={index} className="w-3 h-3 sm:w-4 sm:h-4 text-white/25" />;
            })}
        </div>
    );
}

function StarRatingInput({ value, onChange, compact = false }: { value: number; onChange: (value: number) => void; compact?: boolean }) {
    return (
        <div className={`rounded-2xl border border-white/15 bg-white/10 px-3 ${compact ? "py-2" : "py-3"}`}>
            <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, index) => {
                    const base = index + 1;
                    return (
                        <div key={base} className="relative w-8 h-8">
                            <button
                                type="button"
                                onClick={() => onChange(base - 0.5)}
                                className="absolute left-0 top-0 w-1/2 h-full z-10"
                                title={`${base - 0.5} estrellas`}
                            />
                            <button
                                type="button"
                                onClick={() => onChange(base)}
                                className="absolute right-0 top-0 w-1/2 h-full z-10"
                                title={`${base} estrellas`}
                            />
                            {value >= base ? (
                                <Star className="w-5 h-5 mt-1 mx-auto text-marketing fill-current" />
                            ) : value >= base - 0.5 ? (
                                <StarHalf className="w-5 h-5 mt-1 mx-auto text-marketing fill-current" />
                            ) : (
                                <Star className="w-5 h-5 mt-1 mx-auto text-white/25" />
                            )}
                        </div>
                    );
                })}
                <span className="text-xs font-black text-white/70 ml-1">{value.toFixed(1)}</span>
            </div>
        </div>
    );
}

function formatOpinionDate(value: string) {
    try {
        return new Intl.DateTimeFormat("es-MX", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }).format(new Date(value));
    } catch {
        return "Reciente";
    }
}

function getOpenDaysLabel(schedule?: BusinessHours) {
    if (!schedule) return "No definidos";
    const labels: Record<string, string> = {
        mon: "Lun",
        tue: "Mar",
        wed: "Mié",
        thu: "Jue",
        fri: "Vie",
        sat: "Sáb",
        sun: "Dom",
    };

    const openDays = Object.entries(schedule)
        .filter(([, slot]) => !!slot)
        .map(([day]) => labels[day] || day);

    return openDays.length > 0 ? openDays.join(" · ") : "Sin atención";
}

function translateDay(day: string) {
    return day
        .replace("mon", "Lunes")
        .replace("tue", "Martes")
        .replace("wed", "Miércoles")
        .replace("thu", "Jueves")
        .replace("fri", "Viernes")
        .replace("sat", "Sábado")
        .replace("sun", "Domingo");
}

function calculateOpenStatus(schedule?: BusinessHours) {
    const now = new Date();
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const slot = schedule?.[days[now.getDay()]];

    if (!slot) return false;

    const [openH, openM] = slot.open.split(":").map(Number);
    const [closeH, closeM] = slot.close.split(":").map(Number);
    const openTime = new Date(now);
    const closeTime = new Date(now);
    openTime.setHours(openH, openM, 0);
    closeTime.setHours(closeH, closeM, 0);
    return now >= openTime && now <= closeTime;
}
