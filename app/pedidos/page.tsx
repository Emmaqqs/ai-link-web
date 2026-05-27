"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2, ShoppingBag, CheckCircle, Package } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { formatPrice } from "@/lib/services/catalogs";

export default function Pedidos() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [pedidos, setPedidos] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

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
        const { data } = await supabase
            .from("perfiles_negocio")
            .select("*")
            .eq("owner_id", userId)
            .single();

        if (data) {
            setProfile(data);
            await loadPedidos(data.id);
        } else {
            setLoading(false);
        }
    };

    const loadPedidos = async (negocioId: string) => {
        const { data, error } = await supabase
            .from("pedidos")
            .select("*")
            .eq("negocio_id", negocioId)
            .order("created_at", { ascending: false });

        if (!error && data) {
            setPedidos(data);
        }
        setLoading(false);
    };

    const updateEstado = async (id: string, estado: string) => {
        const { error } = await supabase
            .from("pedidos")
            .update({ estado })
            .eq("id", id);

        if (error) {
            toast.error("Error al actualizar pedido");
        } else {
            toast.success("Pedido actualizado");
            setPedidos(pedidos.map(p => p.id === id ? { ...p, estado } : p));
        }
    };

    if (loading) {
        return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    }

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <Sidebar profile={profile} user={user} />
            <main className="flex-1 overflow-y-auto relative pb-24 md:pb-8">
                <div className="p-6 md:p-12 max-w-6xl mx-auto space-y-8 md:space-y-12 relative z-10">
                    <header className="flex flex-col gap-4 mb-8">
                        <h1 className="text-4xl md:text-5xl font-black tracking-tighter italic uppercase">
                            Tus <span className="text-brand">Pedidos</span>
                        </h1>
                        <p className="text-gray-500 dark:text-white/40 font-medium">Historial de órdenes y compras de tus clientes.</p>
                    </header>

                    {pedidos.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-center border border-white/10 rounded-3xl bg-white/[0.02]">
                            <ShoppingBag className="w-16 h-16 text-gray-400 dark:text-white/20 mb-4" />
                            <h2 className="text-xl font-bold mb-2">Aún no hay pedidos</h2>
                            <p className="text-gray-500 dark:text-white/40">Cuando un cliente envíe un pedido por la tienda, aparecerá aquí.</p>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {pedidos.map(pedido => (
                                <div key={pedido.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="font-bold text-lg">{pedido.cliente_nombre || "Cliente Anónimo"}</h3>
                                            <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${pedido.estado === 'completado' ? 'bg-green-500/20 text-green-400' :
                                                    pedido.estado === 'pagado' ? 'bg-blue-500/20 text-blue-400' :
                                                        'bg-yellow-500/20 text-yellow-400'
                                                }`}>
                                                {pedido.estado}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-500 dark:text-white/50 mb-1">Contacto: {pedido.cliente_contacto || "N/A"}</p>
                                        <p className="text-sm text-gray-500 dark:text-white/50 mb-4">Total: <span className="font-bold text-foreground">{formatPrice(pedido.total)}</span></p>

                                        <div className="space-y-2">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-white/40">Productos ({pedido.items?.length || 0})</p>
                                            <ul className="text-sm space-y-1">
                                                {pedido.items?.map((item: any, idx: number) => (
                                                    <li key={idx} className="flex gap-2">
                                                        <span className="text-brand font-bold">{item.cantidad}x</span>
                                                        <span className="text-gray-700 dark:text-white/80">{item.nombre}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-40 justify-start">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-white/40 mb-1">Acciones</p>
                                        {pedido.estado !== 'completado' && (
                                            <button onClick={() => updateEstado(pedido.id, 'completado')} className="flex items-center justify-center gap-2 w-full py-2 bg-green-500/10 text-green-400 hover:bg-green-500/20 rounded-xl transition-colors text-sm font-bold">
                                                <CheckCircle className="w-4 h-4" /> Marcar completado
                                            </button>
                                        )}
                                        {pedido.estado === 'pendiente' && (
                                            <button onClick={() => updateEstado(pedido.id, 'pagado')} className="flex items-center justify-center gap-2 w-full py-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 rounded-xl transition-colors text-sm font-bold">
                                                <Package className="w-4 h-4" /> Marcar pagado
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Mobile Bottom Navigation */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[4.5rem] bg-black/90 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-4 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-gray-500 dark:text-white/50 px-3 py-2">
                        <ShoppingBag className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Crear</span>
                    </Link>
                    <Link href="/pedidos" className="flex flex-col items-center gap-1 text-brand px-3 py-2">
                        <ShoppingBag className="w-5 h-5 text-brand" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand">Pedidos</span>
                    </Link>
                </nav>
            </main>
        </div>
    );
}
