"use client";

import { useState } from "react";
import { 
  Instagram, Facebook, Heart, MessageCircle, Send, 
  Bookmark, MoreHorizontal, ThumbsUp, Share2, Globe
} from "lucide-react";

interface SocialPreviewProps {
  businessName: string;
  businessLogo?: string;
  productImage: string;
  postText: string;
  onClose: () => void;
}

export function SocialPreview({ businessName, businessLogo, productImage, postText, onClose }: SocialPreviewProps) {
  const [platform, setPlatform] = useState<"ig" | "fb">("ig");

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-lg flex flex-col gap-6">
        {/* Toggle Platform */}
        <div className="flex bg-white/5 border border-white/10 p-1.5 rounded-2xl self-center backdrop-blur-xl">
          <button 
            onClick={() => setPlatform("ig")}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${platform === "ig" ? "bg-white text-black shadow-2xl scale-105" : "text-white/40 hover:text-white"}`}
          >
            <Instagram className="w-4 h-4" /> Instagram
          </button>
          <button 
            onClick={() => setPlatform("fb")}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${platform === "fb" ? "bg-white text-black shadow-2xl scale-105" : "text-white/40 hover:text-white"}`}
          >
            <Facebook className="w-4 h-4" /> Facebook
          </button>
        </div>

        {/* Preview Container */}
        <div className="bg-white rounded-[2rem] overflow-hidden text-black shadow-[0_0_100px_rgba(255,255,255,0.1)]">
          {platform === "ig" ? (
            <div className="flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 p-[2px]">
                    <div className="w-full h-full rounded-full bg-white p-[1px]">
                      <div className="w-full h-full rounded-full bg-gray-200 overflow-hidden flex items-center justify-center">
                        {businessLogo ? <img src={businessLogo} alt="Logo" className="w-full h-full object-cover" /> : <span className="text-xs font-bold text-gray-500">{businessName.charAt(0)}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold">{businessName.toLowerCase().replace(/\s+/g, '_')}</span>
                </div>
                <MoreHorizontal className="w-5 h-5 text-gray-400" />
              </div>

              {/* Image */}
              <div className="aspect-square bg-gray-100 flex items-center justify-center overflow-hidden">
                <img src={productImage} alt="Preview" className="w-full h-full object-cover" />
              </div>

              {/* Actions */}
              <div className="p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-gray-700">
                    <Heart className="w-6 h-6 hover:text-red-500 cursor-pointer" />
                    <MessageCircle className="w-6 h-6 hover:text-gray-400 cursor-pointer" />
                    <Send className="w-6 h-6 hover:text-blue-500 cursor-pointer" />
                  </div>
                  <Bookmark className="w-6 h-6 text-gray-700 cursor-pointer" />
                </div>
                
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold">128 likes</span>
                  <p className="text-xs leading-relaxed">
                    <span className="font-bold mr-2">{businessName.toLowerCase().replace(/\s+/g, '_')}</span>
                    {postText}
                  </p>
                  <span className="text-[10px] text-gray-400 uppercase mt-1">HACE 2 MINUTOS</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Header */}
              <div className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center">
                  {businessLogo ? <img src={businessLogo} alt="Logo" className="w-full h-full object-cover" /> : <span className="text-sm font-bold text-gray-500">{businessName.charAt(0)}</span>}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-[#1877F2]">{businessName}</span>
                  <div className="flex items-center gap-1 text-gray-500 text-[10px]">
                    <span>Justo ahora</span>
                    <span>•</span>
                    <Globe className="w-3 h-3" />
                  </div>
                </div>
              </div>

              {/* Content */}
              <p className="px-4 pb-4 text-xs leading-relaxed text-gray-800">{postText}</p>

              {/* Image */}
              <div className="aspect-[1.91/1] bg-gray-100 flex items-center justify-center overflow-hidden border-y border-gray-100">
                <img src={productImage} alt="Preview" className="w-full h-full object-cover" />
              </div>

              {/* Actions */}
              <div className="p-2 px-4 border-b border-gray-100 flex items-center justify-between text-gray-500 text-xs">
                 <div className="flex items-center gap-1">
                    <div className="w-4 h-4 bg-[#1877F2] rounded-full flex items-center justify-center">
                        <ThumbsUp className="w-2.5 h-2.5 text-white fill-white" />
                    </div>
                    <span>42</span>
                 </div>
                 <span>12 comentarios</span>
              </div>
              <div className="flex items-center justify-around p-1 text-gray-500 border-b border-gray-200">
                <button className="flex items-center gap-2 py-2 hover:bg-gray-100 flex-1 justify-center rounded-lg font-bold text-xs"><ThumbsUp className="w-4 h-4" /> Me gusta</button>
                <button className="flex items-center gap-2 py-2 hover:bg-gray-100 flex-1 justify-center rounded-lg font-bold text-xs"><MessageCircle className="w-4 h-4" /> Comentar</button>
                <button className="flex items-center gap-2 py-2 hover:bg-gray-100 flex-1 justify-center rounded-lg font-bold text-xs"><Share2 className="w-4 h-4" /> Compartir</button>
              </div>
            </div>
          )}
        </div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="w-full py-5 bg-white text-black font-black uppercase tracking-widest rounded-2xl hover:bg-gray-200 transition-colors shadow-2xl"
        >
          Cerrar Vista Previa
        </button>
      </div>
    </div>
  );
}
