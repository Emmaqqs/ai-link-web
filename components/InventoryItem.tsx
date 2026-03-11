"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  Edit3, ExternalLink, Loader2, Check, Printer, 
  Sparkles, BrainCircuit, Share2, Image as ImageIcon, 
  Trash2, Camera, Timer, Palette, Video 
} from "lucide-react";
import { Product } from "@/lib/services/inventory";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

import { Teleprompter } from "@/components/Teleprompter";

interface InventoryItemProps {
  item: Product;
  onUpdate: (id: string, updates: Partial<Product>) => Promise<any>;
  onDelete: (id: string) => Promise<void>;
  onFlashSale: (item: Product, discount: string, duration: string) => Promise<void>;
  isSelected: boolean;
  onTogglePrint: (id: string) => void;
  profile: any;
}

export function InventoryItem({ 
  item, 
  onUpdate, 
  onDelete, 
  onFlashSale, 
  isSelected, 
  onTogglePrint,
  profile
}: InventoryItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [editPrice, setEditPrice] = useState(item.precio_original.toString());
  const [editDesc, setEditDesc] = useState(item.copy_generado);
  const [editName, setEditName] = useState(item.metadata_ia?.nombre_producto || "");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editFilePreview, setEditFilePreview] = useState<string | null>(null);

  // AI Assets
  const [generatingPost, setGeneratingPost] = useState(false);
  const [generatedPost, setGeneratedPost] = useState<string | null>(null);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [generatedScript, setGeneratedScript] = useState<string | null>(null);
  const [showTeleprompter, setShowTeleprompter] = useState(false);

  // Flash Sale
  const [showFlashConfig, setShowFlashConfig] = useState(false);
  const [flashDiscount, setFlashDiscount] = useState("20");
  const [flashDuration, setFlashDuration] = useState("24");
  const [isLaunchingFlash, setIsLaunchingFlash] = useState(false);

  const clicksCount = (item as any).metricas_clicks?.length || 0;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let uploadedImageUrl = item.imagen_original_url;

      if (editFile) {
        const fileExt = editFile.name.split(".").pop();
        const fileName = `producto_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `mvp/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("products")
          .upload(filePath, editFile, { cacheControl: "3600", upsert: false });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabase.storage
          .from("products")
          .getPublicUrl(filePath);

        uploadedImageUrl = publicData.publicUrl;
      }

      await onUpdate(item.id, {
        precio_original: parseFloat(editPrice.replace(/[^0-9.-]+/g, "")),
        copy_generado: editDesc,
        imagen_original_url: uploadedImageUrl,
        metadata_ia: { ...item.metadata_ia, nombre_producto: editName }
      });

      setIsEditing(false);
      toast.success("Producto actualizado");
    } catch (err: any) {
      toast.error("Error al actualizar: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("¿Estás seguro de que quieres eliminar este producto?")) return;
    setIsDeleting(true);
    try {
      await onDelete(item.id);
      toast.success("Producto eliminado");
    } catch (err: any) {
      toast.error("Error al eliminar: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFlashSaleAction = async () => {
    setIsLaunchingFlash(true);
    try {
      await onFlashSale(item, flashDiscount, flashDuration);
      setShowFlashConfig(false);
      toast.success("Oferta Flash activada");
    } catch (err: any) {
      toast.error("Error al activar Oferta Flash: " + err.message);
    } finally {
      setIsLaunchingFlash(false);
    }
  };

  const [generatedOptionsPost, setGeneratedOptionsPost] = useState<any[]>([]);
  const [generatedOptionsScript, setGeneratedOptionsScript] = useState<any[]>([]);
  const [activePostIndex, setActivePostIndex] = useState(0);
  const [activeScriptIndex, setActiveScriptIndex] = useState(0);

  const handleGeneratePost = async () => {
    setGeneratingPost(true);
    try {
      const price = item.metadata_ia?.flash_sale_active ? item.metadata_ia.flash_sale_price : item.precio_original;
      const res = await fetch('/api/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: item.imagen_original_url,
          price,
          productName: item.metadata_ia?.nombre_producto,
          businessName: profile?.nombre_negocio,
          location: profile?.ubicacion,
          aiContext: profile?.contexto_ia,
          slug: item.landing_page_slug,
          origin: window.location.origin
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setGeneratedOptionsPost(json.opciones);
      setActivePostIndex(0);
    } catch (err: any) {
      toast.error("Error: " + err.message);
    } finally {
      setGeneratingPost(false);
    }
  };

  const handleGenerateScript = async () => {
    setGeneratingScript(true);
    try {
      const price = item.metadata_ia?.flash_sale_active ? item.metadata_ia.flash_sale_price : item.precio_original;
      const res = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: item.metadata_ia?.nombre_producto,
          price,
          businessName: profile?.nombre_negocio,
          location: profile?.ubicacion,
          aiContext: profile?.contexto_ia,
          description: item.copy_generado
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setGeneratedOptionsScript(json.opciones);
      setActiveScriptIndex(0);
    } catch (err: any) {
      toast.error("Error: " + err.message);
    } finally {
      setGeneratingScript(false);
    }
  };

  return (
    <div className="group flex flex-col items-start bg-white/[0.02] border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all">
      {/* Image Thumbnail */}
      <div className="relative w-full aspect-square border-b border-white/10 group/img">
        <div className="absolute top-4 left-4 z-20">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onTogglePrint(item.id)}
            className="w-5 h-5 rounded cursor-pointer accent-purple-500 shadow-xl"
          />
        </div>
        <img src={isEditing && editFilePreview ? editFilePreview : item.asset_renderizado_url} alt="Product" className="w-full h-full object-cover" />

        {/* Clicks Badge */}
        <div className="absolute top-4 right-4 z-10">
          <div className="bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2 shadow-lg">
            <span className="text-sm font-bold text-white">{clicksCount} clicks</span>
          </div>
        </div>

        {isEditing && (
          <div className="absolute inset-0 bg-black/60 z-15 flex items-center justify-center p-4">
            <input
              type="file"
              accept="image/*"
              id={`file-${item.id}`}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  setEditFile(e.target.files[0]);
                  setEditFilePreview(URL.createObjectURL(e.target.files[0]));
                }
              }}
            />
            <label htmlFor={`file-${item.id}`} className="cursor-pointer flex flex-col items-center gap-2 text-white bg-black/50 p-4 rounded-xl border border-white/20 hover:bg-white/10 transition-colors">
              <Camera className="w-8 h-8 opacity-80" />
              <span className="text-xs font-bold font-mono">CAMBIAR FOTO</span>
            </label>
          </div>
        )}

        {/* Hover Overlay */}
        {!isEditing && (
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-[2px]">
            <Link href={`/p/${item.landing_page_slug}`} target="_blank" className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center border border-white/20 transition-all" title="Ver Landing">
              <ExternalLink className="w-5 h-5 text-white" />
            </Link>
            <Link href={`/print/${item.landing_page_slug}`} target="_blank" className="w-12 h-12 bg-purple-500/80 hover:bg-purple-500 rounded-full flex items-center justify-center border border-purple-400/50 transition-all" title="Imprimir QR">
              <Printer className="w-5 h-5 text-white" />
            </Link>
          </div>
        )}
      </div>

      {/* Details Area */}
      <div className="p-6 w-full space-y-4">
        {/* Product Header / Image */}
        <div className="flex gap-4 items-start relative group">
          <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden bg-white/5 border border-white/10 shrink-0">
            <img
              src={item.imagen_original_url}
              alt={item.metadata_ia?.nombre_producto || 'Producto'}
              className="w-full h-full object-cover"
            />
            <button
              onClick={async () => {
                try {
                  toast.promise(fetch('/api/professionalize', {
                    method: 'POST',
                    body: JSON.stringify({ imageUrl: item.imagen_original_url })
                  }).then(r => r.json()), {
                    loading: 'Mejorando imagen...',
                    success: (data) => {
                      // In a real app we'd update Supabase, here we just show preview
                      window.open(data.transformedUrl, '_blank');
                      return 'Imagen mejorada! (Vista previa abierta)';
                    },
                    error: 'Error al mejorar'
                  });
                } catch (e) {}
              }}
              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-[8px] font-black uppercase text-purple-400 gap-1"
            >
              <Sparkles className="w-4 h-4" /> MEJORAR IA
            </button>
          </div>
          <div className="flex flex-col flex-1 overflow-hidden pr-2">
            {isEditing ? (
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-black/50 border border-purple-500/50 rounded-lg p-1 text-sm font-bold text-white focus:outline-none mb-1"
                placeholder="Nombre"
              />
            ) : (
              <p className="font-bold text-white text-lg truncate">{item.metadata_ia?.nombre_producto || 'Sin Nombre'}</p>
            )}
            <p className="text-xs font-mono text-white/40 uppercase tracking-tighter">ID: {item.landing_page_slug}</p>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              disabled={isSaving}
              className={`p-2 rounded-lg transition-colors ${isEditing ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/40 hover:text-white'}`}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (isEditing ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />)}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-2 rounded-lg bg-white/5 text-red-400 hover:text-red-500 transition-colors"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
            {isEditing && (
              <button
                onClick={() => { setIsEditing(false); setEditFile(null); setEditFilePreview(null); }}
                className="px-2 py-1 text-xs bg-white/5 text-white/40 rounded-lg"
              >
                X
              </button>
            )}
          </div>
        </div>

        <div>
          {isEditing ? (
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full bg-black/50 border border-purple-500/50 rounded-xl p-3 text-sm text-white focus:outline-none mb-3 resize-none h-20"
            />
          ) : (
            <p className="text-sm text-white/80 line-clamp-2 leading-relaxed h-[42px] mb-3">{item.copy_generado}</p>
          )}

          <div className="flex items-center gap-2 px-3 py-2 bg-black/30 rounded-lg border border-white/5 w-fit">
            <span className="text-white/40">$</span>
            {isEditing ? (
              <input
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-20 bg-transparent text-white font-bold focus:outline-none"
              />
            ) : (
              <span className="font-bold text-white tracking-widest">{item.precio_original}</span>
            )}
          </div>
        </div>

        {/* Flash Sale Section */}
        <div className="pt-4 border-t border-white/5">
          {item.metadata_ia?.flash_sale_active ? (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl py-3 px-4 flex flex-col items-center gap-1 text-red-400">
              <div className="flex items-center gap-2 font-black italic tracking-widest text-[10px]">
                <Timer className="w-4 h-4" /> FLASH SALE ACTIVA {item.metadata_ia.flash_sale_discount}%
              </div>
            </div>
          ) : showFlashConfig ? (
            <div className="bg-black/40 border border-red-500/40 rounded-xl p-4 space-y-3">
              <p className="text-[10px] font-black italic text-red-500 uppercase tracking-[0.2em]">CONFIGURACIÓN FLASH</p>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-white/40 mb-1 block">DESC %</label>
                  <input type="number" value={flashDiscount} onChange={e => setFlashDiscount(e.target.value)} className="w-full bg-black border border-white/10 rounded-lg p-2 text-sm text-white" />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-white/40 mb-1 block">HRS</label>
                  <input type="number" value={flashDuration} onChange={e => setFlashDuration(e.target.value)} className="w-full bg-black border border-white/10 rounded-lg p-2 text-sm text-white" />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setShowFlashConfig(false)} className="flex-1 text-[10px] font-bold py-2 bg-white/5 rounded-lg border border-white/10">CANCELAR</button>
                <button onClick={handleFlashSaleAction} disabled={isLaunchingFlash} className="flex-1 text-[10px] font-black py-2 bg-red-600 rounded-lg shadow-lg shadow-red-600/20">
                  {isLaunchingFlash ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : "LANZAR"}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowFlashConfig(true)}
              className="w-full py-3 bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/30 rounded-xl transition-all font-black italic text-[10px] tracking-widest text-white/70 hover:text-white"
            >
              FLASH SALE CUSTOM
            </button>
          )}
        </div>

        {/* Marketing Action Section */}
        <div className="pt-4 border-t border-white/5 space-y-3">
          {generatedOptionsPost.length === 0 && generatedOptionsScript.length === 0 ? (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleGeneratePost} disabled={generatingPost} className="bg-white text-black font-black text-[10px] py-3 rounded-xl flex items-center justify-center gap-2">
                {generatingPost ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />} POST IA
              </button>
              <button onClick={handleGenerateScript} disabled={generatingScript} className="bg-purple-600 text-white font-black text-[10px] py-3 rounded-xl flex items-center justify-center gap-2">
                {generatingScript ? <Loader2 className="w-3 h-3 animate-spin" /> : <BrainCircuit className="w-3 h-3" />} GUION IA
              </button>
              <Link href={`/banner?id=${item.id}`} className="col-span-2 bg-white/5 border border-white/10 text-white font-black text-[10px] py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-white/10">
                <Palette className="w-3 h-3" /> DISEÑAR BANNER ADS
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {generatedOptionsPost.length > 0 && (
                <div className="w-full bg-black/40 border border-purple-500/30 rounded-xl p-4">
                  <div className="flex gap-1 mb-3 overflow-x-auto pb-2 scrollbar-hide">
                    {generatedOptionsPost.map((opt, i) => (
                      <button key={i} onClick={() => setActivePostIndex(i)} className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest whitespace-nowrap ${activePostIndex === i ? 'bg-purple-500 text-white' : 'bg-white/5 text-white/40'}`}>{opt.label}</button>
                    ))}
                  </div>
                  <p className="text-[11px] text-white/80 whitespace-pre-wrap leading-relaxed mb-4 font-medium">{generatedOptionsPost[activePostIndex]?.text}</p>
                  <button onClick={() => { navigator.clipboard.writeText(generatedOptionsPost[activePostIndex].text); toast.success("Copiado"); }} className="w-full bg-white text-black font-black text-[10px] py-2 rounded-lg italic">COPIAR ESTE POST</button>
                </div>
              )}
              {generatedOptionsScript.length > 0 && (
                <div className="w-full bg-black/40 border border-green-500/30 rounded-xl p-4 font-mono">
                  <div className="flex gap-1 mb-3 overflow-x-auto pb-2 scrollbar-hide">
                    {generatedOptionsScript.map((opt, i) => (
                      <button key={i} onClick={() => setActiveScriptIndex(i)} className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest whitespace-nowrap ${activeScriptIndex === i ? 'bg-green-500 text-white' : 'bg-white/5 text-white/40'}`}>{opt.label}</button>
                    ))}
                  </div>
                  <p className="text-[10px] text-green-400 whitespace-pre-wrap leading-tight mb-4">{generatedOptionsScript[activeScriptIndex]?.text}</p>
                  <div className="flex gap-2">
                    <button onClick={() => { navigator.clipboard.writeText(generatedOptionsScript[activeScriptIndex].text); toast.success("Copiado"); }} className="flex-1 bg-green-600/20 text-green-400 font-black text-[10px] py-2 rounded-lg border border-green-500/30 font-sans uppercase">COPIAR</button>
                    <button onClick={() => setShowTeleprompter(true)} className="flex-1 bg-white text-black font-black text-[10px] py-2 rounded-lg flex items-center justify-center gap-2 font-sans uppercase">
                      <Video className="w-3 h-3" /> GRABAR
                    </button>
                  </div>
                </div>
              )}
              <button onClick={() => { setGeneratedOptionsPost([]); setGeneratedOptionsScript([]); }} className="text-[10px] font-bold text-white/30 hover:text-white transition-colors">GENERAR OTRO ACTIVO</button>
            </div>
          )}
        </div>
      </div>

      {showTeleprompter && generatedOptionsScript[activeScriptIndex] && (
        <Teleprompter 
          script={generatedOptionsScript[activeScriptIndex].text} 
          onClose={() => setShowTeleprompter(false)} 
        />
      )}
    </div>
  );
}
