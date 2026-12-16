import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { inventoryService, Product } from "@/lib/services/inventory";

export function useInventory(negocioId?: string) {
  const [history, setHistory] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!negocioId) return;
    setLoading(true);
    try {
      const data = await inventoryService.getProducts(negocioId);
      setHistory(data as Product[]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [negocioId]);

  // Realtime: re-fetch when inventory changes for this negocio
  useEffect(() => {
    if (!negocioId) return;

    const channel = supabase
      .channel(`inventory-${negocioId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventario_ia", filter: `negocio_id=eq.${negocioId}` },
        () => { fetchHistory(); }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "metricas_clicks" },
        () => { fetchHistory(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [negocioId, fetchHistory]);

  const addProduct = useCallback((product: Product) => {
    setHistory((prev) => [product, ...prev]);
  }, []);

  const updateProductOptimistic = useCallback(async (id: string, updates: Partial<Product>) => {
    const originalHistory = [...history];
    
    // Optimistic update
    setHistory((prev) => 
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );

    try {
      const updatedData = await inventoryService.updateProduct(id, updates);
      // Sync with server data to ensure consistency (especially for timestamps/computed fields)
      setHistory((prev) => 
        prev.map((item) => (item.id === id ? updatedData : item))
      );
      return updatedData;
    } catch (err: any) {
      // Rollback on error
      setHistory(originalHistory);
      throw err;
    }
  }, [history]);

  const deleteProduct = useCallback(async (id: string) => {
    const originalHistory = [...history];
    setHistory((prev) => prev.filter((item) => item.id !== id));
    try {
      await inventoryService.deleteProduct(id);
    } catch (err: any) {
      setHistory(originalHistory);
      throw err;
    }
  }, [history]);

  const handleFlashSale = useCallback(async (id: string, discount: string, duration: string) => {
    setLoading(true);
    try {
      const updatedData = await inventoryService.handleFlashSale(id, discount, duration);
      setHistory((prev) =>
        prev.map((item) => (item.id === id ? { ...item, metadata_ia: updatedData.metadata_ia } : item))
      );
      return updatedData;
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    history,
    setHistory,
    loading,
    error,
    fetchHistory,
    addProduct,
    updateProductOptimistic,
    deleteProduct,
    handleFlashSale,
  };
}
