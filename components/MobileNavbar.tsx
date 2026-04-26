"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  PlusCircle, Package, TrendingUp, Calendar, Video, MessageSquare
} from "lucide-react";

export function MobileNavbar() {
  const pathname = usePathname();

  const navItems = [
    { href: "/dashboard", label: "Crear", icon: PlusCircle, id: "tour-crear" },
    { href: "/inventory", label: "Productos", icon: Package, id: "tour-inventario" },
    { href: "/planner", label: "Planificar", icon: Calendar, id: "tour-planner" },
    { href: "/creator/video", label: "Videos", icon: Video, id: "tour-videos" },
    { href: "/opiniones", label: "Opiniones", icon: MessageSquare, id: "tour-opiniones" },
    { href: "/metrics", label: "Ventas", icon: TrendingUp, id: "tour-ventas" },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[4.5rem] bg-black/90 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-4 z-50 safe-area-bottom">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            id={item.id}
            href={item.href}
            className={`flex flex-col items-center gap-1 transition-colors px-3 py-2 rounded-xl ${isActive ? "text-white" : "text-white/40"
              }`}
          >
            <Icon className={`w-5 h-5 transition-all ${isActive ? "text-brand scale-110" : ""}`} />
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? "text-brand" : ""}`}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
