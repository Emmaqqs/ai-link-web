"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, Package, BarChart, Settings as SettingsIcon, Calendar, Video 
} from "lucide-react";

export function MobileNavbar() {
  const pathname = usePathname();

  const navItems = [
    { href: "/dashboard", label: "Nuevo", icon: LayoutDashboard },
    { href: "/inventory", label: "Inventario", icon: Package },
    { href: "/planner", label: "Estrategia", icon: Calendar },
    { href: "/creator/video", label: "Video", icon: Video },
    { href: "/metrics", label: "Métricas", icon: BarChart },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-6 z-50">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link 
            key={item.href}
            href={item.href} 
            className={`flex flex-col items-center gap-1 transition-colors ${
              isActive ? "text-white" : "text-white/50"
            }`}
          >
            <Icon className={`w-5 h-5 ${isActive ? "text-purple-400" : ""}`} />
            <span className="text-[10px] font-bold uppercase tracking-wider">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
