"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Settings as SettingsIcon, LogOut,
  PlusCircle, Upload, TrendingUp, Users, Calendar, Video, Package, HelpCircle, MessageSquare
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { GuidedTour, GuidedTourRef, SIDEBAR_TOUR_STEPS } from "@/components/GuidedTour";
import { ThemeToggle } from "@/components/ThemeToggle";

interface SidebarProps {
  profile: any;
  user: any;
}

export function Sidebar({ profile, user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const tourRef = useRef<GuidedTourRef>(null);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const navItems = [
    { href: "/dashboard", label: "Crear Producto", desc: "Sube foto y genera todo", icon: PlusCircle, id: "tour-crear" },
    { href: "/inventory", label: "Mis Productos", desc: "Todo lo que has creado", icon: Package, id: "tour-inventario" },
    { href: "/inventory/bulk", label: "Subir Varios", desc: "Varios productos a la vez", icon: Upload, id: "tour-bulk" },
    { href: "/planner", label: "Planificador", desc: "Organiza tus publicaciones", icon: Calendar, id: "tour-planner" },
    { href: "/creator/video", label: "Crear Videos", desc: "Videos para redes sociales", icon: Video, id: "tour-videos" },
    { href: "/metrics", label: "Mis Ventas", desc: "Ve cuántas personas compran", icon: TrendingUp, id: "tour-ventas" },
    { href: "/leads", label: "Clientes", desc: "Personas interesadas", icon: Users, id: "tour-leads" },
    { href: "/opiniones", label: "Opiniones", desc: "Reseñas y respuestas", icon: MessageSquare, id: "tour-opiniones" },
    { href: "/settings", label: "Ajustes", desc: "Configura tu negocio", icon: SettingsIcon, id: "tour-settings" },
  ];

  return (
    <>
      {/* Sidebar tour — no auto-start, no storageKey */}
      <GuidedTour ref={tourRef} steps={SIDEBAR_TOUR_STEPS} />

      <aside className="hidden md:flex w-72 border-r border-foreground/5 bg-sidebar p-8 flex-col sticky top-0 h-screen transition-all duration-500">
        {/* Logo + help button */}
        <div className="flex items-center gap-3 mb-12 px-2">
          <Brand variant="wordmark" size={32} className="flex-1" />
          <ThemeToggle className="w-9 h-9" />
          <button
            onClick={() => tourRef.current?.startTour()}
            title="Ver tour del menú"
            aria-label="Ver tour del menú"
            className="touch-target w-9 h-9 rounded-xl border border-foreground/10 bg-foreground/5 hover:bg-foreground/10 flex items-center justify-center text-foreground/55 hover:text-brand transition-all group"
          >
            <HelpCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                id={item.id}
                href={item.href}
                aria-label={`${item.label} — ${item.desc}`}
                title={item.desc}
                className={`group w-full flex items-center gap-3 px-5 py-3 rounded-2xl transition-all duration-300 relative overflow-hidden ${isActive
                    ? "bg-brand text-white shadow-xl shadow-brand/20"
                    : "text-foreground/55 hover:bg-foreground/5 hover:text-foreground"
                  }`}
              >
                <Icon className={`w-5 h-5 transition-transform duration-300 flex-shrink-0 ${isActive ? "scale-110" : "group-hover:scale-110"}`} />
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-sm truncate">{item.label}</span>
                  <span className={`text-[11px] truncate ${isActive ? "text-white/75" : "text-foreground/45"}`}>{item.desc}</span>
                </div>
                {isActive && (
                  <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 pt-8 border-t border-foreground/10 font-medium">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-foreground/15 border border-foreground/10 flex items-center justify-center overflow-hidden flex-shrink-0">
              {profile?.logo_url ? (
                <img src={profile.logo_url} className="w-full h-full object-cover" alt={`Logo de ${profile?.nombre_negocio ?? "tu negocio"}`} />
              ) : (
                <span className="font-bold text-foreground/55">
                  {profile?.nombre_negocio?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm text-foreground truncate font-semibold">{profile?.nombre_negocio}</p>
              <p className="text-xs text-foreground/50 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            className="touch-target w-full flex items-center gap-3 px-4 py-3 text-foreground/65 hover:bg-foreground/5 rounded-xl transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Salir de mi cuenta
          </button>
        </div>
      </aside>
    </>
  );
}
