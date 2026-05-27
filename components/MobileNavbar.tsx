"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  PlusCircle, Package, TrendingUp, Calendar, Video, MessageSquare, Megaphone
} from "lucide-react";

export function MobileNavbar() {
  const pathname = usePathname();

  const navItems = [
    { href: "/dashboard", label: "Crear", icon: PlusCircle, id: "tour-crear" },
    { href: "/inventory", label: "Productos", icon: Package, id: "tour-inventario" },
    { href: "/marketing", label: "Marketing", icon: Megaphone, id: "tour-marketing" },
    { href: "/planner", label: "Plan", icon: Calendar, id: "tour-planner" },
    { href: "/creator/video", label: "Videos", icon: Video, id: "tour-videos" },
    { href: "/metrics", label: "Ventas", icon: TrendingUp, id: "tour-ventas" },
  ];

  return (
    <nav
      aria-label="Navegación principal"
      className="md:hidden fixed bottom-0 left-0 right-0 h-[4.5rem] bg-background/90 backdrop-blur-xl border-t border-gray-200 dark:border-white/10 flex items-center justify-around px-2 z-50 safe-area-bottom"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            id={item.id}
            href={item.href}
            aria-label={item.label}
            aria-current={isActive ? "page" : undefined}
            className={`touch-target flex flex-col items-center gap-1 transition-colors px-3 py-2 rounded-xl ${isActive ? "text-foreground" : "text-gray-500 dark:text-white/55"
              }`}
          >
            <Icon className={`w-5 h-5 transition-all ${isActive ? "text-brand scale-110" : ""}`} />
            <span className={`text-[10px] font-semibold tracking-wide ${isActive ? "text-brand" : ""}`}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
