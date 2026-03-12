"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Sparkles, LayoutDashboard, Package, BarChart, 
  Settings as SettingsIcon, LogOut, LayoutGrid, Calendar, BarChart3, Video 
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

interface SidebarProps {
  profile: any;
  user: any;
}

export function Sidebar({ profile, user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const navItems = [
    { href: "/dashboard", label: "Nuevo Producto", icon: LayoutDashboard },
    { href: "/inventory", label: "Inventario", icon: LayoutGrid },
    { href: "/planner", label: "Estrategia IA", icon: Calendar },
    { href: "/creator/video", label: "Video Ads", icon: Video },
    { href: "/metrics", label: "Métricas", icon: BarChart3 },
    { href: "/settings", label: "Configuración", icon: SettingsIcon },
  ];

  return (
    <aside className="hidden md:flex w-72 border-r border-white/5 bg-black/40 backdrop-blur-3xl p-8 flex-col sticky top-0 h-screen transition-all duration-300">
      <div className="flex items-center gap-4 mb-14 px-2">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.4)]">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <span className="font-black tracking-tighter text-2xl text-white italic">AI-Link</span>
      </div>

      <nav className="flex-1 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.href}
              href={item.href} 
              className={`group w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-sm transition-all duration-300 relative overflow-hidden ${
                isActive 
                  ? "bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.1)]" 
                  : "text-white/50 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
              {item.label}
              {isActive && (
                <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-black animate-pulse" />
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
              <span className="font-bold text-white/50">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>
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
          Cerrar Sesión
        </button>
      </div>
    </aside>
  );
}
