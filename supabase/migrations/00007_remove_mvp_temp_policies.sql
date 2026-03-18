-- Eliminar políticas MVP temporales que permiten acceso anónimo sin restricciones
-- IMPORTANTE: Asegúrate de que las políticas de producción estén activas antes de ejecutar esto

drop policy if exists "MVP_Temp_Select_Inventario" on public.inventario_ia;
drop policy if exists "MVP_Temp_Insert_Inventario" on public.inventario_ia;

-- También eliminar la política pública de 00004 si existe
drop policy if exists "Public_Select_Inventario" on public.inventario_ia;

-- Asegurar que las políticas de aislamiento por negocio cubran el delete
drop policy if exists "Aislamiento por Negocio Delete" on public.inventario_ia;

create policy "Aislamiento por Negocio Delete"
on public.inventario_ia
for delete
using (
  negocio_id in (
    select id
    from public.perfiles_negocio
    where owner_id = auth.uid()
  )
);