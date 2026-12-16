"use client";

import Image from "next/image";

interface WatermarkProps {
  businessName: string;
  logoUrl?: string;
  opacity?: number;
}

export function Watermark({ businessName, logoUrl, opacity = 0.3 }: WatermarkProps) {
  return (
    <div
      className="absolute bottom-3 left-3 z-50 pointer-events-none select-none flex items-center gap-1.5"
      style={{ opacity }}
    >
      {logoUrl ? (
        <>
          <div className="relative w-7 h-7 rounded-full overflow-hidden flex-shrink-0 bg-white/10">
            <Image src={logoUrl} alt="" fill className="object-cover" sizes="28px" crossOrigin="anonymous" />
          </div>
          <span className="text-white text-[10px] font-bold tracking-wide drop-shadow-md truncate max-w-[120px]">
            {businessName}
          </span>
        </>
      ) : (
        <span className="text-white text-[10px] font-bold tracking-wide drop-shadow-md truncate max-w-[140px]">
          {businessName}
        </span>
      )}
    </div>
  );
}
