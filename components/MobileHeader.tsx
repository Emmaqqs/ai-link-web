"use client";

import { Sparkles, LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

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
    <div className="md:hidden flex items-center justify-between p-4 border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-white" />
        </div>
        <span className="font-bold tracking-tight text-lg text-white">AI-Link</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden">
          {profile?.logo_url ? (
            <img src={profile.logo_url} className="w-full h-full object-cover" alt="Logo" />
          ) : (
            <span className="font-bold text-white/50 text-xs">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <button onClick={handleLogout} className="p-2 text-white/50 hover:text-white">
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
