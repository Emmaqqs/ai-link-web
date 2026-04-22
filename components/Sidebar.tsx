"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles, Settings as SettingsIcon, LogOut,
  PlusCircle, Upload, TrendingUp, Users, Calendar, Video, Package, HelpCircle
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { GuidedTour, GuidedTourRef, SIDEBAR_TOUR_STEPS } from "@/components/GuidedTour";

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
    { href: "/dashboard",      label: "Crear Producto", desc: "Sube foto y genera todo",     icon: PlusCircle,  id: "tour-crear"      },
    { href: "/inventory",      label: "Mis Productos",  desc: "Todo lo que has creado",      icon: Package,     id: "tour-inventario" },
    { href: "/inventory/bulk", label: "Subir Varios",   desc: "Varios productos a la vez",   icon: Upload,      id: "tour-bulk"       },
    { href: "/planner",        label: "Planificador",   desc: "Organiza tus publicaciones",  icon: Calendar,    id: "tour-planner"    },
    { href: "/creator/video",  label: "Crear Videos",   desc: "Videos para redes sociales",  icon: Video,       id: "tour-videos"     },
    { href: "/metrics",        label: "Mis Ventas",     desc: "Ve cuántas personas compran", icon: TrendingUp,  id: "tour-ventas"     },
    { href: "/leads",          label: "Clientes",       desc: "Personas interesadas",        icon: Users,       id: "tour-leads"      },
    { href: "/settings",       label: "Ajustes",        desc: "Configura tu negocio",        icon: SettingsIcon,id: "tour-settings"   },
  ];

  return (
    <>
      {/* Sidebar tour — no auto-start, no storageKey */}
      <GuidedTour ref={tourRef} steps={SIDEBAR_TOUR_STEPS} />

      <aside className="hidden md:flex w-72 border-r border-white/5 bg-black p-8 flex-col sticky top-0 h-screen transition-all duration-500">
        {/* Logo + help button */}
        <div className="flex items-center gap-3 mb-14 px-2">
          <div className="w-12 h-12 rounded-2xl bg-brand flex items-center justify-center shadow-[0_0_30px_rgba(255,77,0,0.3)]">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <span className="font-black tracking-tighter text-2xl text-white italic tracking-[-0.05em] flex-1">
            AI-LINK
          </span>
          {/* Sidebar tour button */}
          <button
            onClick={() => tourRef.current?.startTour()}
            title="Ver tour del menú"
            className="w-8 h-8 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-brand transition-all group"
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
                className={`group w-full flex items-center gap-3 px-5 py-3.5 rounded-[1.25rem] transition-all duration-300 relative overflow-hidden ${
                  isActive
                    ? "bg-brand text-white shadow-xl shadow-brand/20"
                    : "text-white/40 hover:bg-white/5 hover:text-white"
                }`}
                title={item.desc}
              >
                <Icon className={`w-5 h-5 transition-transform duration-300 flex-shrink-0 ${isActive ? "scale-110" : "group-hover:scale-110"}`} />
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs uppercase tracking-widest truncate">{item.label}</span>
                  {isActive && (
                    <span className="text-[9px] text-white/60 font-medium truncate">{item.desc}</span>
                  )}
                </div>
                {isActive && (
                  <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 pt-8 border-t border-white/10 font-medium">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
              {profile?.logo_url ? (
                <img src={profile.logo_url} className="w-full h-full object-cover" alt="Logo" />
              ) : (
                <span className="font-bold text-white/50">
                  {profile?.nombre_negocio?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm text-white truncate font-bold">{profile?.nombre_negocio}</p>
              <p className="text-xs text-white/40 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-white/50 hover:bg-white/5 rounded-xl transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Salir de mi cuenta
          </button>
        </div>
      </aside>
    </>
  );
}
