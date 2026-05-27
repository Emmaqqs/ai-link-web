import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { llmComplete } from '@/lib/services/llm';
import { buildBrainContext, brainToPrompt } from '@/lib/services/brain';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

function getGoogleMapsApiKey() {
    return (
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
        ''
    );
}

function getGoogleMapsSecretKey() {
    return process.env.NEXT_PUBLIC_GOOGLE_MAPS_SECRET_KEY || '';
}

// Mapeo rubro → includedTypes Google Places (Places API New)
// https://developers.google.com/maps/documentation/places/web-service/place-types
const RUBRO_TO_PLACE_TYPES: Record<string, string[]> = {
    comida: ['restaurant', 'bakery', 'cafe', 'fast_food_restaurant', 'food_court'],
    ropa: ['clothing_store', 'shoe_store'],
    belleza: ['beauty_salon', 'hair_salon', 'spa', 'nail_salon'],
    artesania: ['gift_shop', 'home_goods_store'],
    servicios: ['laundry', 'car_repair'],
    tecnologia: ['electronics_store', 'cell_phone_store'],
    salud: ['pharmacy', 'doctor', 'dental_clinic'],
    hogar: ['furniture_store', 'hardware_store', 'home_goods_store'],
    otro: ['store'],
};

interface PlaceLite {
    displayName?: { text?: string };
    formattedAddress?: string;
    rating?: number;
    userRatingCount?: number;
    primaryTypeDisplayName?: { text?: string };
    location?: { latitude: number; longitude: number };
}

interface CompetidorResumen {
    nombre: string;
    direccion: string;
    rating: number | null;
    reviews: number;
    tipo: string;
    distancia_km: number | null;
}

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const MOCK_RESPONSE = {
    mock: true,
    resumen: `## 🗺️ Densidad de competencia\nConfigura NEXT_PUBLIC_GOOGLE_MAPS_API_KEY para hacer la consulta y NEXT_PUBLIC_GOOGLE_MAPS_SECRET_KEY para habilitar la consulta real, además de GROQ_API_KEY/GEMINI_API_KEY para ver datos reales.\n\n## 🎯 Diferenciadores sugeridos\n- Atención personalizada\n- Entrega rápida\n- Precio competitivo`,
    competidores: [] as CompetidorResumen[],
    cached: false,
};

export async function POST(req: Request) {
    try {
        const { negocio_id, force } = await req.json();
        if (!negocio_id) {
            return NextResponse.json({ error: 'negocio_id requerido' }, { status: 400 });
        }

        console.log('[analisis-zona] request', { negocio_id, force });

        // 1. Cargar perfil
        const { data: profile, error: profileErr } = await supabaseAdmin
            .from('perfiles_negocio')
            .select('*')
            .eq('id', negocio_id)
            .single();

        if (profileErr || !profile) {
            return NextResponse.json({ error: 'Negocio no encontrado' }, { status: 404 });
        }

        const brain = buildBrainContext(profile);
        const lat = brain.zone.lat;
        const lng = brain.zone.lng;
        const radiusKm = brain.zone.radiusKm;
        const radioMetros = Math.min(50000, Math.round(radiusKm * 1000));

        console.log('[analisis-zona] context', {
            rubro: brain.rubro,
            lat,
            lng,
            radiusKm,
            radioMetros,
            hasGoogleMapsApiKey: !!getGoogleMapsApiKey(),
            hasGoogleMapsSecretKey: !!getGoogleMapsSecretKey(),
        });

        if (!lat || !lng) {
            return NextResponse.json({
                error: 'Tu negocio no tiene lat/lng configurado. Ve a Ajustes > Mi Negocio y obtén tu ubicación GPS.',
                missingLocation: true,
            }, { status: 400 });
        }

        const rubro = brain.rubro || 'otro';

        // 2. Cache hit? El force se ignora para respetar la ventana de 7 días.
        const { data: cache } = await supabaseAdmin
            .from('analisis_zona')
            .select('*')
            .eq('negocio_id', negocio_id)
            .gt('expira_at', new Date().toISOString())
            .order('generado_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (cache && cache.resumen_ia) {
            return NextResponse.json({
                resumen: cache.resumen_ia,
                competidores: cache.competidores_resumen || [],
                cached: true,
                cache_locked: true,
                generado_at: cache.generado_at,
                expira_at: cache.expira_at,
            });
        }

        // 3. Google Places Nearby Search (Places API New)
        const googleMapsApiKey = getGoogleMapsApiKey();
        const googleMapsSecretKey = getGoogleMapsSecretKey();

        if (!googleMapsApiKey || !googleMapsSecretKey) {
            console.warn('⚠️ Google Maps config incomplete - returning mock');
            return NextResponse.json(MOCK_RESPONSE);
        }

        const includedTypes = RUBRO_TO_PLACE_TYPES[rubro] || RUBRO_TO_PLACE_TYPES.otro;
        console.log('[analisis-zona] places query', { rubro, includedTypes });

        const placesRes = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': googleMapsApiKey,
                'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.location',
            },
            body: JSON.stringify({
                includedTypes,
                maxResultCount: 20,
                locationRestriction: {
                    circle: {
                        center: { latitude: lat, longitude: lng },
                        radius: radioMetros,
                    },
                },
            }),
        });

        if (!placesRes.ok) {
            const errBody = await placesRes.text();
            console.error('[analisis-zona] Places API error:', {
                status: placesRes.status,
                statusText: placesRes.statusText,
                body: errBody,
            });
            return NextResponse.json({
                error: 'Error consultando Google Places',
                details: errBody,
                status: placesRes.status,
                statusText: placesRes.statusText,
            }, { status: placesRes.status });
        }

        console.log('[analisis-zona] places ok', { status: placesRes.status });

        const placesData = await placesRes.json();
        const places: PlaceLite[] = placesData.places || [];

        const competidores = places.map(p => ({
            nombre: p.displayName?.text || 'Sin nombre',
            direccion: p.formattedAddress || '',
            rating: p.rating || null,
            reviews: p.userRatingCount || 0,
            tipo: p.primaryTypeDisplayName?.text || '',
            distancia_km: p.location ? Number(distanceKm(lat, lng, p.location.latitude, p.location.longitude).toFixed(2)) : null,
        }));

        // 4. Análisis IA
        const competidoresStr = competidores
            .slice(0, 15)
            .map((c, i) => `${i + 1}. ${c.nombre} (${c.tipo || 'sin tipo'}) — ⭐${c.rating ?? 'N/A'} (${c.reviews} reviews) — ${c.distancia_km ?? '?'}km`)
            .join('\n');

        const prompt = `Eres analista de marketing local.

${brainToPrompt(brain)}

Competidores cercanos detectados (radio ${radiusKm}km):
${competidoresStr || '(ninguno detectado)'}

Genera un análisis breve en Markdown con estas 4 secciones EXACTAS:

## 🗺️ Densidad de competencia
Estima saturación y oportunidades. Menciona cuántos competidores hay, su rating promedio, y zonas saturadas vs vacías.

## 🎯 Diferenciadores sugeridos
3 diferenciadores concretos basados en el contexto del negocio y en la competencia detectada.

## 💡 Estrategia de marketing local
3 acciones tácticas (no genéricas) ejecutables esta semana. Menciona competidores por nombre cuando aplique.

## ⚠️ Riesgos
Riesgos o señales de saturación a vigilar.

ESTILO: Directo, específico, sin relleno. Sin disclaimers.`;

        const result = await llmComplete({
            provider: 'groq',
            prompt,
            temperature: 0.6,
        });

        const resumen = result?.text || MOCK_RESPONSE.resumen;

        // 5. Guardar cache
        const { data: stored, error: storeError } = await supabaseAdmin.from('analisis_zona').insert({
            negocio_id,
            lat,
            lng,
            radio_metros: radioMetros,
            rubro_buscado: rubro,
            raw_places: placesData,
            resumen_ia: resumen,
            competidores_resumen: competidores,
        }).select('*').single();

        if (storeError) {
            throw storeError;
        }

        return NextResponse.json({
            resumen,
            competidores,
            cached: false,
            cache_locked: true,
            generado_at: stored?.generado_at,
            expira_at: stored?.expira_at,
            provider: result?.provider,
        });

    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Error inesperado';
        console.error('[analisis-zona]', error);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
