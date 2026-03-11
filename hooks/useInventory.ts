import { useState, useCallback } from "react";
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
    try {
      const updatedData = await inventoryService.handleFlashSale(id, discount, duration);
      setHistory((prev) => 
        prev.map((item) => (item.id === id ? { ...item, metadata_ia: updatedData.metadata_ia } : item))
      );
      return updatedData;
    } catch (err: any) {
      throw err;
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
