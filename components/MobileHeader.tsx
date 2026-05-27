"use client";

import { LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";

interface MobileHeaderProps {
  profile: any;
}

export function MobileHeader({ profile }: MobileHeaderProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <div className="md:hidden flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10 bg-background/80 backdrop-blur-xl sticky top-0 z-50 safe-area-top">
      <Brand variant="wordmark" size={28} />
      <div className="flex items-center gap-2">
        <ThemeToggle className="w-9 h-9" />
        <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 flex items-center justify-center overflow-hidden">
          {profile?.logo_url ? (
            <img
              src={profile.logo_url}
              className="w-full h-full object-cover"
              alt={`Logo de ${profile?.nombre_negocio ?? "tu negocio"}`}
            />
          ) : (
            <span className="font-bold text-gray-500 dark:text-white/60 text-xs">
              {profile?.nombre_negocio?.charAt(0).toUpperCase() || "?"}
            </span>
          )}
        </div>
        <button
          onClick={handleLogout}
          aria-label="Cerrar sesión"
          className="touch-target p-2 text-gray-500 dark:text-white/60 hover:text-gray-900 dark:hover:text-white rounded-xl"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
