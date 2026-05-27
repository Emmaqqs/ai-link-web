"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Edit3, ExternalLink, Loader2, Check, Printer,
  Sparkles, BrainCircuit, Share2, Image as ImageIcon,
  Trash2, Camera, Timer, Palette, Video, TrendingUp
} from "lucide-react";
import { Product } from "@/lib/services/inventory";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

import { Teleprompter } from "@/components/Teleprompter";
import { SocialPreview } from "@/components/SocialPreview";

interface InventoryItemProps {
  item: Product;
  onUpdate: (id: string, updates: Partial<Product>) => Promise<any>;
  onDelete: (id: string) => Promise<void>;
  onFlashSale: (item: Product, discount: string, duration: string) => Promise<void>;
  isSelected: boolean;
  onTogglePrint: (id: string) => void;
  profile: any;
}

import { motion } from "framer-motion";

export function InventoryItem({
  item,
  onUpdate,
  onDelete,
  onFlashSale,
  isSelected,
  onTogglePrint,
  profile
}: InventoryItemProps) {
  // ... (keeping existing state ...)
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editPrice, setEditPrice] = useState(item.precio_original.toString());
  const [editDesc, setEditDesc] = useState(item.copy_generado);
  const [editName, setEditName] = useState(item.metadata_ia?.nombre_producto || "");
  const [editCategory, setEditCategory] = useState(item.metadata_ia?.categoria || "");
  const [editSku, setEditSku] = useState(item.metadata_ia?.sku || "");
  const [editWholesalePrice, setEditWholesalePrice] = useState(item.metadata_ia?.precio_mayoreo?.toString() || "");
  const [editWholesaleMin, setEditWholesaleMin] = useState(item.metadata_ia?.min_mayoreo?.toString() || "");
  const [editFeatured, setEditFeatured] = useState(!!item.metadata_ia?.destacado);
  const [editLongDesc, setEditLongDesc] = useState(item.metadata_ia?.descripcion_larga || "");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editFilePreview, setEditFilePreview] = useState<string | null>(null);

  // AI Assets
  const [generatingPost, setGeneratingPost] = useState(false);
  const [generatedPost, setGeneratedPost] = useState<string | null>(null);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [generatedScript, setGeneratedScript] = useState<string | null>(null);
  const [showTeleprompter, setShowTeleprompter] = useState(false);
  const [showSocialPreview, setShowSocialPreview] = useState(false);

  // Flash Sale
  const [showFlashConfig, setShowFlashConfig] = useState(false);
  const [flashDiscount, setFlashDiscount] = useState("20");
  const [flashDuration, setFlashDuration] = useState("24");
  const [isLaunchingFlash, setIsLaunchingFlash] = useState(false);

  const clicksCount = (item as any).metricas_clicks?.length || 0;

  // Real-time Flash Sale status check (Expiration Logic)
  const [now, setNow] = useState(new Date());

  // Update 'now' periodically (every minute)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const isActuallyFlashSaleActive = item.metadata_ia?.flash_sale_active &&
    (!item.metadata_ia?.flash_sale_expires_at || new Date(item.metadata_ia.flash_sale_expires_at) > now);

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
        metadata_ia: {
          ...item.metadata_ia,
          nombre_producto: editName,
          categoria: editCategory || undefined,
          sku: editSku || undefined,
          precio_mayoreo: editWholesalePrice ? parseFloat(editWholesalePrice.replace(/[^0-9.-]+/g, "")) : undefined,
          min_mayoreo: editWholesaleMin ? parseInt(editWholesaleMin.replace(/[^0-9]+/g, ""), 10) : undefined,
          destacado: editFeatured,
          descripcion_larga: editLongDesc || undefined,
        }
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
      const price = isActuallyFlashSaleActive ? item.metadata_ia.flash_sale_price : item.precio_original;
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
      const price = isActuallyFlashSaleActive ? item.metadata_ia.flash_sale_price : item.precio_original;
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
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="premium-card group flex flex-col items-start rounded-[2.5rem] overflow-hidden"
    >
      {/* Image Thumbnail */}
      <div className="relative w-full aspect-[4/3] overflow-hidden group/img">
        <div className="absolute top-6 left-6 z-20">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onTogglePrint(item.id)}
            className="w-6 h-6 rounded-lg cursor-pointer accent-brand shadow-2xl border-gray-200 dark:border-white/15 bg-black/40 backdrop-blur-md"
          />
        </div>
        <img
          src={isEditing && editFilePreview ? editFilePreview : item.asset_renderizado_url}
          alt="Product"
          className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
        />

        <div className="absolute inset-0 bg-black/40 group-hover/img:bg-black/60 transition-colors duration-500" />

        {/* Clicks Badge */}
        <div className="absolute top-6 right-6 z-10">
          <div className="bg-white/90 dark:bg-black/80 backdrop-blur-xl px-4 py-2 rounded-2xl border border-gray-200 dark:border-white/15 flex items-center gap-2 shadow-2xl">
            <TrendingUp className="w-3.5 h-3.5 text-brand" />
            <span className="text-xs font-black text-foreground">{clicksCount} clicks</span>
          </div>
        </div>

        {isEditing && (
          <div className="absolute inset-0 bg-black/80 z-15 flex items-center justify-center p-6 backdrop-blur-md">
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
            <label htmlFor={`file-${item.id}`} className="cursor-pointer flex flex-col items-center gap-3 text-white bg-gray-100 dark:bg-white/5 hover:bg-gray-100 dark:bg-white/10 p-8 rounded-[2rem] border border-gray-200 dark:border-white/10 transition-all duration-300">
              <Camera className="w-10 h-10 text-brand" />
              <span className="text-[10px] font-black tracking-widest uppercase">CAMBIAR FOTO</span>
            </label>
          </div>
        )}

        {/* Hover Overlay */}
        {!isEditing && (
          <div className="absolute inset-0 flex items-center justify-center gap-4 opacity-0 group-hover/img:opacity-100 transition-all duration-500 translate-y-4 group-hover/img:translate-y-0">
            <Link href={`/p/${item.landing_page_slug}`} target="_blank" className="w-14 h-14  dark:bg-white text-white dark:text-black rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform" title="Ver Landing">
              <ExternalLink className="w-6 h-6" />
            </Link>
            <Link href={`/print/${item.landing_page_slug}`} target="_blank" className="w-14 h-14 bg-brand text-white rounded-full flex items-center justify-center shadow-xl shadow-brand/40 hover:scale-110 transition-transform" title="Imprimir QR">
              <Printer className="w-6 h-6" />
            </Link>
          </div>
        )}
      </div>

      {/* Details Area */}
      <div className="p-8 w-full flex-1 flex flex-col gap-6">
        <div className="flex gap-4 items-center">
          <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 shrink-0 group/mini">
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
                      window.open(data.transformedUrl, '_blank');
                      return 'Imagen mejorada!';
                    },
                    error: 'Error al mejorar'
                  });
                } catch (e) { }
              }}
              className="absolute inset-0 bg-brand/80 opacity-0 group-hover/mini:opacity-100 transition-opacity flex items-center justify-center"
            >
              <Sparkles className="w-6 h-6 text-white" />
            </button>
          </div>
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-gray-100 dark:bg-white/5 border border-brand/50 rounded-xl px-3 py-2 text-sm font-bold text-foreground focus:outline-none mb-1"
                placeholder="Nombre del Producto"
              />
            ) : (
              <h3 className="font-black text-foreground text-xl truncate leading-tight tracking-tight">
                {item.metadata_ia?.nombre_producto || 'Sin Nombre'}
              </h3>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${item.tipo === 'servicio' ? 'text-amber-400 border-amber-400/30 bg-amber-400/10' : 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10'}`}>
                {item.tipo === 'servicio' ? 'Servicio' : 'Producto'}
              </span>
              <span className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-widest">#{item.landing_page_slug}</span>
              <div className="w-1 h-1 rounded-full bg-gray-100 dark:bg-white/10" />
              <span className="text-[10px] font-black text-brand/60 uppercase tracking-widest">AI RENDERED</span>
              {item.metadata_ia?.brand_color && (
                <div
                  className="w-2.5 h-2.5 rounded-full shadow-sm"
                  style={{ backgroundColor: item.metadata_ia.brand_color }}
                  title={`Color detectado: ${item.metadata_ia.brand_color}`}
                />
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              disabled={isSaving}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isEditing ? 'bg-green-500 text-white' : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/55 hover:bg-gray-100 dark:bg-white/10 hover:text-gray-900 dark:hover:text-white'}`}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (isEditing ? <Check className="w-4 h-4 stroke-[3]" /> : <Edit3 className="w-4 h-4" />)}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-gray-100 dark:bg-white/5 text-red-500/50 hover:bg-red-500/10 hover:text-red-500 transition-all"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {isEditing ? (
            <div className="space-y-3">
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full bg-gray-100 dark:bg-white/5 border border-brand/50 rounded-[1.5rem] p-4 text-sm text-gray-700 dark:text-white/80 focus:outline-none resize-none h-24 leading-relaxed"
                placeholder="Descripción persuasiva..."
              />
              <textarea
                value={editLongDesc}
                onChange={(e) => setEditLongDesc(e.target.value)}
                className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[1.5rem] p-4 text-sm text-gray-700 dark:text-white/80 focus:outline-none resize-none h-20 leading-relaxed"
                placeholder="Descripción larga para catálogo..."
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-3 text-xs font-bold text-foreground focus:outline-none"
                  placeholder="Categoría"
                />
                <input
                  value={editSku}
                  onChange={(e) => setEditSku(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-3 text-xs font-bold text-foreground focus:outline-none"
                  placeholder="SKU"
                />
                <input
                  value={editWholesalePrice}
                  onChange={(e) => setEditWholesalePrice(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-3 text-xs font-bold text-foreground focus:outline-none"
                  placeholder="Precio mayoreo"
                />
                <input
                  value={editWholesaleMin}
                  onChange={(e) => setEditWholesaleMin(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-3 text-xs font-bold text-foreground focus:outline-none"
                  placeholder="Mín. mayoreo"
                />
              </div>
              <label className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-white/65 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3">
                <input type="checkbox" checked={editFeatured} onChange={(e) => setEditFeatured(e.target.checked)} className="accent-brand" />
                Destacar en catálogo
              </label>
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-white/65 line-clamp-2 leading-relaxed h-[42px]">
              {item.copy_generado}
            </p>
          )}

          <div className="flex items-center justify-between">
            <div className={`p-4 rounded-2xl flex items-baseline gap-2 ${isActuallyFlashSaleActive ? 'bg-red-500/10 border border-red-500/20' : 'bg-gray-100 dark:bg-white/5 border border-gray-100 dark:border-white/5'}`}>
              <span className={`text-xs font-bold ${isActuallyFlashSaleActive ? 'text-red-400' : 'text-gray-500 dark:text-white/45'}`}>$</span>
              {isEditing ? (
                <input
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-24 bg-transparent text-foreground font-black text-2xl focus:outline-none tracking-tighter"
                />
              ) : (
                <span className={`font-black text-3xl tracking-tighter ${isActuallyFlashSaleActive ? 'text-red-400' : 'text-foreground'}`}>
                  {isActuallyFlashSaleActive ? item.metadata_ia.flash_sale_price : item.precio_original}
                </span>
              )}
              {isActuallyFlashSaleActive && (
                <span className="text-xs text-gray-400 dark:text-white/35 line-through font-bold">${item.precio_original}</span>
              )}
            </div>

            {isActuallyFlashSaleActive && (
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em] animate-pulse">FLASH SALE</span>
                <span className="text-[10px] font-bold text-gray-500 dark:text-white/55">FINALIZA PRONTO</span>
              </div>
            )}
          </div>
        </div>

        {/* Flash Sale Config */}
        <div className="space-y-3">
          {showFlashConfig && !isActuallyFlashSaleActive && (
            <div className="bg-white dark:bg-[#080808] border border-red-500/30 rounded-[2rem] p-6 space-y-4 animate-slow-fade">
              <div className="flex items-center gap-2 mb-2">
                <Timer className="w-4 h-4 text-red-500" />
                <p className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em]">OFERTA RELÁMPAGO</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 dark:text-white/55 uppercase tracking-widest px-1">Descuento %</label>
                  <input
                    type="number"
                    value={flashDiscount}
                    onChange={e => setFlashDiscount(e.target.value)}
                    className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-sm text-foreground focus:border-red-500/50 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 dark:text-white/55 uppercase tracking-widest px-1">Duración (h)</label>
                  <input
                    type="number"
                    value={flashDuration}
                    onChange={e => setFlashDuration(e.target.value)}
                    className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-sm text-foreground focus:border-red-500/50 outline-none"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowFlashConfig(false)} className="flex-1 text-[10px] font-black py-4 bg-gray-100 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:bg-white/10 transition-colors uppercase tracking-widest text-gray-600 dark:text-white/75">CANCELAR</button>
                <button onClick={handleFlashSaleAction} disabled={isLaunchingFlash} className="flex-1 text-[10px] font-black py-4 bg-red-600 rounded-2xl shadow-[0_0_30px_rgba(220,38,38,0.3)] hover:scale-105 transition-all uppercase tracking-widest">
                  {isLaunchingFlash ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "ACTIVAR"}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex flex-col gap-1 pb-1">
              <span className="text-[10px] font-black text-brand uppercase tracking-widest flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Marketing AI Tools
              </span>
              <p className="text-[11px] text-gray-500 dark:text-white/45 font-medium italic">Selecciona una acción para que la IA genere contenido listo para publicar.</p>
            </div>

            {generatedOptionsPost.length === 0 && generatedOptionsScript.length === 0 ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleGeneratePost}
                    disabled={generatingPost}
                    className="bg-foreground text-background font-black py-4 rounded-3xl flex flex-col items-center justify-center gap-1 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 group"
                  >
                    <div className="flex items-center gap-2">
                      {generatingPost ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-brand" />}
                      <span className="text-[10px] uppercase tracking-widest">Generar Post</span>
                    </div>
                    <span className="text-[8px] text-gray-500 dark:text-white/40 font-bold uppercase tracking-tighter">Instagram & Facebook</span>
                  </button>
                  <button
                    onClick={handleGenerateScript}
                    disabled={generatingScript}
                    className="bg-brand text-white font-black py-4 rounded-3xl flex flex-col items-center justify-center gap-1 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 shadow-lg shadow-brand/20"
                  >
                    <div className="flex items-center gap-2">
                      {generatingScript ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                      <span className="text-[10px] uppercase tracking-widest">Crear Guion</span>
                    </div>
                    <span className="text-[8px] text-gray-800 dark:text-white/85 font-bold uppercase tracking-tighter">TikTok & Reels</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href={`/banner?id=${item.id}`}
                    className="bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-foreground font-black py-4 rounded-3xl flex flex-col items-center justify-center gap-1 hover:bg-gray-100 dark:bg-white/10 transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-brand" />
                      <span className="text-[10px] uppercase tracking-widest">Banners</span>
                    </div>
                    <span className="text-[8px] text-gray-400 dark:text-white/35 font-bold uppercase tracking-tighter">Diseños Publicitarios</span>
                  </Link>
                  {!isActuallyFlashSaleActive && !showFlashConfig && (
                    <button
                      onClick={() => setShowFlashConfig(true)}
                      className="bg-red-500/10 border border-red-500/20 text-red-400 font-black py-4 rounded-3xl flex flex-col items-center justify-center gap-1 hover:bg-red-500/20 transition-all group"
                    >
                      <div className="flex items-center gap-2">
                        <Timer className="w-4 h-4 text-red-500 group-hover:animate-pulse" />
                        <span className="text-[10px] uppercase tracking-widest">Oferta Flash</span>
                      </div>
                      <span className="text-[8px] text-red-400/40 font-bold uppercase tracking-tighter">Venta de 24 horas</span>
                    </button>
                  )}
                  {isActuallyFlashSaleActive && (
                    <div className="bg-red-600 text-white font-black py-4 rounded-3xl flex flex-col items-center justify-center gap-1 uppercase tracking-widest shadow-lg shadow-red-600/20">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span className="text-[10px] uppercase tracking-widest">Activa</span>
                      </div>
                      <span className="text-[8px] text-gray-500 dark:text-white/55 font-bold uppercase tracking-tighter">Promoción en Curso</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-slow-fade">
                {generatedOptionsPost.length > 0 && (
                  <div className="w-full bg-white dark:bg-[#080808] border border-brand/30 rounded-[2rem] p-6 backdrop-blur-3xl shadow-2xl">
                    <div className="flex gap-2 mb-5 overflow-x-auto pb-2 scrollbar-hide">
                      {generatedOptionsPost.map((opt, i) => (
                        <button key={i} onClick={() => setActivePostIndex(i)} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${activePostIndex === i ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/55'}`}>{opt.label}</button>
                      ))}
                    </div>
                    <p className="text-xs text-gray-800 dark:text-white/85 whitespace-pre-wrap leading-relaxed mb-6 font-medium italic">"{generatedOptionsPost[activePostIndex]?.text}"</p>
                    <div className="flex gap-3">
                      <button onClick={() => { navigator.clipboard.writeText(generatedOptionsPost[activePostIndex].text); toast.success("Copiado"); }} className="flex-1 bg-gray-100 dark:bg-white/10 text-foreground font-black text-[10px] py-4 rounded-2xl border border-gray-200 dark:border-white/10 uppercase tracking-widest hover:bg-gray-200 dark:hover:bg-white/15 transition-colors">COPIAR TEXTO</button>
                      <button onClick={() => setShowSocialPreview(true)} className="flex-1  dark:bg-white text-white dark:text-black font-black text-[10px] py-4 rounded-2xl uppercase tracking-widest hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors">VISTA PREVIA</button>
                    </div>
                  </div>
                )}
                {generatedOptionsScript.length > 0 && (
                  <div className="w-full bg-white dark:bg-[#080808] border border-green-500/30 rounded-[2rem] p-6 backdrop-blur-3xl shadow-2xl">
                    <div className="flex gap-2 mb-5 overflow-x-auto pb-2 scrollbar-hide">
                      {generatedOptionsScript.map((opt, i) => (
                        <button key={i} onClick={() => setActiveScriptIndex(i)} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${activeScriptIndex === i ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/55'}`}>{opt.label}</button>
                      ))}
                    </div>
                    <p className="text-xs text-green-400 font-mono whitespace-pre-wrap leading-tight mb-6">{generatedOptionsScript[activeScriptIndex]?.text}</p>
                    <div className="flex gap-3">
                      <button onClick={() => { navigator.clipboard.writeText(generatedOptionsScript[activeScriptIndex].text); toast.success("Copiado"); }} className="flex-1 bg-gray-100 dark:bg-white/5 text-foreground font-black text-[10px] py-4 rounded-2xl border border-gray-200 dark:border-white/10 uppercase tracking-widest">COPIAR</button>
                      <button onClick={() => setShowTeleprompter(true)} className="flex-[2]  dark:bg-white text-white dark:text-black font-black text-[10px] py-4 rounded-2xl flex items-center justify-center gap-2 uppercase tracking-widest shadow-xl shadow-gray-900/10 dark:shadow-white/5 hover:scale-105 transition-transform">
                        <Video className="w-4 h-4" /> GRABAR VIDEO
                      </button>
                    </div>
                  </div>
                )}
                <button onClick={() => { setGeneratedOptionsPost([]); setGeneratedOptionsScript([]); }} className="w-full py-2 text-[9px] font-black text-gray-400 dark:text-white/35 hover:text-gray-900 dark:hover:text-white transition-all uppercase tracking-[0.3em]">CERRAR ASISTENTE</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showTeleprompter && generatedOptionsScript[activeScriptIndex] && (
        <Teleprompter
          script={generatedOptionsScript[activeScriptIndex].text}
          onClose={() => setShowTeleprompter(false)}
        />
      )}

      {showSocialPreview && generatedOptionsPost[activePostIndex] && (
        <SocialPreview
          businessName={profile?.nombre_negocio || "Mi Negocio"}
          businessLogo={profile?.logo_url}
          productImage={item.asset_renderizado_url}
          postText={generatedOptionsPost[activePostIndex].text}
          onClose={() => setShowSocialPreview(false)}
        />
      )}
    </motion.div>
  );
}
