import { supabase } from "@/lib/supabase";
import { Product } from "@/lib/services/inventory";

export type CatalogType = "digital" | "print" | "wholesale";

export interface CatalogConfig {
  brandColor?: string;
  description?: string;
  showPrices?: boolean;
  showQr?: boolean;
  showWholesale?: boolean;
}

export interface Catalog {
  id: string;
  negocio_id: string;
  slug: string;
  titulo: string;
  tipo: CatalogType;
  template: string;
  product_ids: string[];
  config: CatalogConfig;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

type ProductLike = {
  metadata_ia?: Partial<Product["metadata_ia"]>;
  landing_page_slug?: string;
  precio_original?: number;
};

export function getProductName(product: ProductLike) {
  return product.metadata_ia?.nombre_producto || product.landing_page_slug || "Producto";
}

export function getProductCategory(product: ProductLike) {
  return product.metadata_ia?.categoria || "Destacados";
}

export function getProductSku(product: ProductLike) {
  return product.metadata_ia?.sku || product.landing_page_slug?.toUpperCase() || "SKU";
}

export function getActivePrice(product: ProductLike & { precio_original: number }) {
  const isFlashActive = product.metadata_ia?.flash_sale_active &&
    (!product.metadata_ia?.flash_sale_expires_at || new Date(product.metadata_ia.flash_sale_expires_at) > new Date());

  return isFlashActive ? product.metadata_ia?.flash_sale_price || product.precio_original : product.precio_original;
}

export function formatPrice(value?: number | string | null) {
  const numeric = Number(value || 0);
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
  }).format(numeric);
}

export function buildCatalogSlug(title: string) {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36) || "catalogo";

  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export const catalogService = {
  async createCatalog(input: {
    negocio_id: string;
    titulo: string;
    tipo: CatalogType;
    template: string;
    product_ids: string[];
    config?: CatalogConfig;
    is_public?: boolean;
  }) {
    const { data, error } = await supabase
      .from("catalogos")
      .insert([{
        ...input,
        slug: buildCatalogSlug(input.titulo),
        config: input.config || {},
        is_public: input.is_public ?? true,
      }])
      .select()
      .single();

    if (error) throw error;
    return data as Catalog;
  },

  async listCatalogs(negocioId: string) {
    const { data, error } = await supabase
      .from("catalogos")
      .select("*")
      .eq("negocio_id", negocioId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []) as Catalog[];
  },
};
