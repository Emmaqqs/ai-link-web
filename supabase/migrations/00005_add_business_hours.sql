-- Migration: Add business hours and slogan to business profiles
-- Description: Adds fields for business hours (JSONB) and a marketing slogan to the perfiles_negocio table.

ALTER TABLE public.perfiles_negocio 
ADD COLUMN IF NOT EXISTS horarios_atencion JSONB DEFAULT '{"mon": {"open": "09:00", "close": "18:00"}, "tue": {"open": "09:00", "close": "18:00"}, "wed": {"open": "09:00", "close": "18:00"}, "thu": {"open": "09:00", "close": "18:00"}, "fri": {"open": "09:00", "close": "18:00"}, "sat": {"open": "10:00", "close": "14:00"}, "sun": null}'::jsonb,
ADD COLUMN IF NOT EXISTS eslogan TEXT;

-- Add comments for documentation
COMMENT ON COLUMN public.perfiles_negocio.horarios_atencion IS 'Objeto JSON con los horarios de apertura y cierre por día de la semana';
COMMENT ON COLUMN public.perfiles_negocio.eslogan IS 'Frase corta de marketing o propuesta de valor del negocio';
