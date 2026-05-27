import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { haversineKm, bboxDelta } from '@/lib/geo';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get('lat') || '');
  const lng = parseFloat(searchParams.get('lng') || '');
  const radius = Math.min(parseFloat(searchParams.get('radius') || '20'), 50);

  if (isNaN(lat) || isNaN(lng)) {
    return NextResponse.json({ error: 'lat y lng requeridos' }, { status: 400 });
  }

  const { lat: dLat, lng: dLng } = bboxDelta(radius);

  const { data, error } = await supabaseAdmin
    .from('perfiles_negocio')
    .select('id, nombre_negocio, store_username, logo_url, color_marca, latitude, longitude, ubicacion')
    .gte('latitude', lat - dLat)
    .lte('latitude', lat + dLat)
    .gte('longitude', lng - dLng)
    .lte('longitude', lng + dLng)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Filter: only businesses with at least one completed product
  const negocioIds = (data ?? []).map((b: any) => b.id);
  let completedIds = new Set<string>();

  if (negocioIds.length > 0) {
    const { data: products } = await supabaseAdmin
      .from('inventario_ia')
      .select('negocio_id')
      .in('negocio_id', negocioIds)
      .eq('estado', 'completado');

    (products ?? []).forEach((p: any) => completedIds.add(p.negocio_id));
  }

  // Haversine exact filter + distance
  const nearby = (data ?? [])
    .filter((b: any) => completedIds.has(b.id))
    .map((b: any) => ({
      ...b,
      distance_km: haversineKm(lat, lng, b.latitude, b.longitude),
    }))
    .filter((b: any) => b.distance_km <= radius)
    .sort((a: any, b: any) => a.distance_km - b.distance_km);

  return NextResponse.json(nearby);
}
