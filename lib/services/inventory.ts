import { supabase } from "@/lib/supabase";

export type MarketplacePlatform = 'mercado_libre' | 'amazon' | 'shopee' | 'otro';

export interface MarketplaceLink {
  platform: MarketplacePlatform;
  url: string;
  label?: string;
}

export interface LayoutConfig {
  sections: string[];
  accent: string | null;
  emphasis: 'price' | 'copy' | 'image';
  density: 'compact' | 'spacious';
  rubro: string;
  generated_at: string;
}

export interface MetricaClick {
  id: string;
  inventario_id: string;
  ip_address?: string;
  pais?: string;
  ciudad?: string;
  navegador?: string;
  canal_origen: string;
  created_at: string;
}

export type InventarioTipo = 'producto' | 'servicio';
export type ServicioModalidad = 'presencial' | 'domicilio' | 'online' | 'mixto';

export interface Product {
  id: string;
  negocio_id: string;
  tipo: InventarioTipo;
  imagen_original_url: string;
  precio_original: number;
  copy_generado: string;
  asset_renderizado_url: string;
  landing_page_slug: string;
  metadata_ia: {
    nombre_producto?: string;
    flash_sale_active?: boolean;
    flash_sale_price?: number;
    flash_sale_discount?: number;
    flash_sale_expires_at?: string;
    brand_color?: string;
    categoria?: string;
    tags?: string[];
    sku?: string;
    precio_mayoreo?: number;
    min_mayoreo?: number;
    destacado?: boolean;
    descripcion_larga?: string;
    colors?: string[];
    detected_colors?: string[];
    // Campos exclusivos de servicios
    duracion_min?: number;
    modalidad?: ServicioModalidad;
    area_servicio?: string;
    beneficios?: string[];
  };
  estado: string;
  created_at: string;
  marketplace_links?: MarketplaceLink[];
  layout_config?: LayoutConfig | null;
  metricas_clicks?: MetricaClick[];
}

export const inventoryService = {
  async getProducts(negocioId: string) {
    const { data, error } = await supabase
      .from("inventario_ia")
      .select(`
        *,
        metricas_clicks (*)
      `)
      .eq("negocio_id", negocioId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data;
  },

  async getProductsByIds(ids: string[]) {
    const { data, error } = await supabase
      .from("inventario_ia")
      .select("*")
      .in("id", ids);

    if (error) throw error;
    return data;
  },

  async createProduct(product: Partial<Product>) {
    const { data, error } = await supabase
      .from("inventario_ia")
      .insert([product])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateProduct(id: string, updates: Partial<Product>) {
    const { data, error } = await supabase
      .from("inventario_ia")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteProduct(id: string) {
    const { error } = await supabase
      .from("inventario_ia")
      .delete()
      .eq("id", id);
    if (error) throw error;
  },

  async handleFlashSale(id: string, discount: string, duration: string) {
    const res = await fetch("/api/action-flash-sale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        discountPercent: discount,
        durationHours: duration
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Error al aplicar Oferta Flash");
    return json.data;
  }
};
