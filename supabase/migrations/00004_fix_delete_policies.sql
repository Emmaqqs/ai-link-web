-- Add delete policy for inventario_ia
CREATE POLICY "Aislamiento por Negocio Delete" ON public.inventario_ia
  FOR DELETE USING (negocio_id IN (SELECT id FROM public.perfiles_negocio WHERE owner_id = auth.uid()));

-- Also ensure public can see but not delete (for landing pages)
-- This might already exist as MVP_Temp_Select_Inventario but let's be explicit
CREATE POLICY "Public_Select_Inventario" ON public.inventario_ia FOR SELECT TO public USING (true);
