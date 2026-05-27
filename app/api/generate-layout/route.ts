import { NextResponse } from 'next/server';
import type { LayoutConfig } from '@/lib/services/inventory';

const MOCK_LAYOUTS: Record<string, Omit<LayoutConfig, 'rubro' | 'generated_at'>> = {
  comida: {
    sections: ['cover', 'price_badge', 'social_proof', 'badges', 'copy', 'trust_box', 'ctas', 'marketplaces', 'footer', 'reviews', 'chatbot'],
    accent: '#FF6B35',
    emphasis: 'image',
    density: 'spacious',
  },
  ropa: {
    sections: ['cover', 'price_badge', 'badges', 'copy', 'marketplaces', 'trust_box', 'ctas', 'social_proof', 'footer', 'reviews', 'chatbot'],
    accent: '#6C63FF',
    emphasis: 'copy',
    density: 'spacious',
  },
  belleza: {
    sections: ['cover', 'price_badge', 'badges', 'social_proof', 'copy', 'trust_box', 'ctas', 'marketplaces', 'footer', 'reviews', 'chatbot'],
    accent: '#FF69B4',
    emphasis: 'image',
    density: 'spacious',
  },
  artesania: {
    sections: ['cover', 'price_badge', 'badges', 'copy', 'social_proof', 'trust_box', 'marketplaces', 'ctas', 'footer', 'reviews', 'chatbot'],
    accent: '#C0853B',
    emphasis: 'copy',
    density: 'spacious',
  },
  servicios: {
    sections: ['cover', 'badges', 'copy', 'trust_box', 'price_badge', 'ctas', 'social_proof', 'marketplaces', 'footer', 'reviews', 'chatbot'],
    accent: '#0EA5E9',
    emphasis: 'copy',
    density: 'compact',
  },
  tecnologia: {
    sections: ['cover', 'price_badge', 'badges', 'copy', 'trust_box', 'marketplaces', 'ctas', 'social_proof', 'footer', 'reviews', 'chatbot'],
    accent: '#00D4FF',
    emphasis: 'price',
    density: 'compact',
  },
  salud: {
    sections: ['cover', 'badges', 'social_proof', 'copy', 'trust_box', 'price_badge', 'ctas', 'marketplaces', 'footer', 'reviews', 'chatbot'],
    accent: '#22C55E',
    emphasis: 'copy',
    density: 'spacious',
  },
  hogar: {
    sections: ['cover', 'price_badge', 'badges', 'copy', 'social_proof', 'marketplaces', 'trust_box', 'ctas', 'footer', 'reviews', 'chatbot'],
    accent: '#F59E0B',
    emphasis: 'image',
    density: 'spacious',
  },
  otro: {
    sections: ['cover', 'price_badge', 'badges', 'title', 'copy', 'social_proof', 'trust_box', 'ctas', 'marketplaces', 'footer', 'reviews', 'chatbot'],
    accent: null,
    emphasis: 'price',
    density: 'spacious',
  },
};

export async function POST(req: Request) {
  try {
    const { rubro, productName, copy, brandColor, contexto_ia } = await req.json();

    const generated_at = new Date().toISOString();

    if (!process.env.GEMINI_API_KEY) {
      const mock = MOCK_LAYOUTS[rubro] ?? MOCK_LAYOUTS['otro'];
      return NextResponse.json({
        ...mock,
        rubro,
        generated_at,
        mock: true,
      } satisfies LayoutConfig & { mock: boolean });
    }

    const prompt = `Eres un experto en diseño de páginas de producto para e-commerce LATAM.
Negocio de rubro: ${rubro}
Contexto del negocio: ${contexto_ia || 'No especificado'}
Producto: ${productName || 'Sin nombre'}
Copy: ${copy || 'Sin copy'}
Color de marca actual: ${brandColor || '#A855F7'}

Diseña el orden óptimo de secciones para la landing page del producto y el color de acento ideal para este tipo de negocio.

Las secciones disponibles son exactamente estas claves (úsalas sin modificar):
cover, price_badge, badges, title, copy, social_proof, trust_box, ctas, marketplaces, footer, reviews, chatbot

Reglas:
- "chatbot" y "footer" siempre al final
- "cover" siempre al inicio
- Elige "emphasis": 'price' | 'copy' | 'image' según qué convierte más en este rubro
- Elige "density": 'compact' | 'spacious'
- "accent": código HEX del color ideal para este rubro (puede diferir del color de marca)

Responde ÚNICAMENTE con JSON válido, sin markdown ni explicaciones:
{"sections":["cover",...],"accent":"#XXXXXX","emphasis":"price","density":"spacious"}`;

    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );

    const aiData = await aiResponse.json();

    if (!aiResponse.ok) {
      throw new Error(aiData.error?.message || 'Error al contactar Gemini');
    }

    const rawText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const cleaned = rawText.replace(/```json|```/g, '').trim();

    let parsed: any = {};
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const mock = MOCK_LAYOUTS[rubro] ?? MOCK_LAYOUTS['otro'];
      return NextResponse.json({ ...mock, rubro, generated_at });
    }

    const layout: LayoutConfig = {
      sections: parsed.sections ?? MOCK_LAYOUTS['otro'].sections,
      accent: parsed.accent ?? null,
      emphasis: parsed.emphasis ?? 'price',
      density: parsed.density ?? 'spacious',
      rubro,
      generated_at,
    };

    return NextResponse.json(layout);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
