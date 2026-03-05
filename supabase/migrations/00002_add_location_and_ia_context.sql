-- Migration: Add location and AI context fields to business profiles
-- Description: Adds fields for physical location, coordinates, and AI context to the perfiles_negocio table.

ALTER TABLE public.perfiles_negocio 
ADD COLUMN IF NOT EXISTS ubicacion TEXT,
ADD COLUMN IF NOT EXISTS contexto_ia TEXT,
ADD COLUMN IF NOT EXISTS latitude NUMERIC,
ADD COLUMN IF NOT EXISTS longitude NUMERIC;

-- Add comments for documentation
COMMENT ON COLUMN public.perfiles_negocio.ubicacion IS 'Dirección física o descripción de la ubicación del negocio';
COMMENT ON COLUMN public.perfiles_negocio.contexto_ia IS 'Contexto adicional sobre el negocio para mejorar las respuestas de la IA';
COMMENT ON COLUMN public.perfiles_negocio.latitude IS 'Latitud geográfica para geolocalización';
COMMENT ON COLUMN public.perfiles_negocio.longitude IS 'Longitud geográfica para geolocalización';
