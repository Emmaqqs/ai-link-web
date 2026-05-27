// Capa de proveedor de LLM. Permite cambiar de proveedor por route sin tocar prompts.
// Adaptadores: gemini (multimodal, default histórico) y groq (texto, gratis/rápido).
// Si el proveedor pedido no tiene API key, degrada silenciosamente a gemini, y si
// gemini tampoco está, devuelve null para que el caller use su mock.

export type LlmProvider = 'gemini' | 'groq';

export interface LlmImage {
  base64: string;
  mime: string;
}

export interface LlmRequest {
  provider: LlmProvider;
  model?: string;
  system?: string;
  prompt: string;
  json?: boolean;
  image?: LlmImage;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmResult {
  text: string;
  provider: LlmProvider;
  model: string;
  mock: boolean;
}

const GEMINI_DEFAULT = 'gemini-2.5-flash';
const GROQ_DEFAULT = 'llama-3.3-70b-versatile';

function hasGemini() {
  return Boolean(process.env.GEMINI_API_KEY);
}

function hasGroq() {
  return Boolean(process.env.GROQ_API_KEY);
}

async function callGemini(req: LlmRequest): Promise<LlmResult> {
  const model = req.model || GEMINI_DEFAULT;
  const parts: any[] = [{ text: req.prompt }];
  if (req.image) {
    parts.push({
      inline_data: { mime_type: req.image.mime, data: req.image.base64 }
    });
  }
  const body: any = {
    contents: [{ parts }],
    generationConfig: {
      temperature: req.temperature ?? 0.7,
    }
  };
  if (req.system) {
    body.systemInstruction = { parts: [{ text: req.system }] };
  }
  if (req.json) {
    body.generationConfig.responseMimeType = 'application/json';
  }
  if (req.maxTokens) {
    body.generationConfig.maxOutputTokens = req.maxTokens;
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    console.error('[llm.gemini] error:', data);
    throw new Error(data?.error?.message || 'Gemini request failed');
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return { text, provider: 'gemini', model, mock: false };
}

async function callGroq(req: LlmRequest): Promise<LlmResult> {
  const model = req.model || GROQ_DEFAULT;
  const messages: any[] = [];
  if (req.system) {
    messages.push({ role: 'system', content: req.system });
  }
  if (req.json && !req.system) {
    messages.push({
      role: 'system',
      content: 'Responde ÚNICAMENTE con un objeto JSON válido, sin markdown ni explicaciones.'
    });
  }
  messages.push({ role: 'user', content: req.prompt });

  const body: any = {
    model,
    messages,
    temperature: req.temperature ?? 0.7,
  };
  if (req.json) {
    body.response_format = { type: 'json_object' };
  }
  if (req.maxTokens) {
    body.max_tokens = req.maxTokens;
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    console.error('[llm.groq] error:', data);
    throw new Error(data?.error?.message || 'Groq request failed');
  }
  const text = data?.choices?.[0]?.message?.content ?? '';
  return { text, provider: 'groq', model, mock: false };
}

/**
 * llmComplete enruta el request al proveedor pedido con fallbacks.
 * Devuelve null si ningún proveedor está configurado.
 */
export async function llmComplete(req: LlmRequest): Promise<LlmResult | null> {
  if (req.image && req.provider !== 'gemini') {
    if (hasGemini()) {
      return callGemini({ ...req, provider: 'gemini' });
    }
    return null;
  }

  if (req.provider === 'groq') {
    if (hasGroq()) {
      try {
        return await callGroq(req);
      } catch (e) {
        console.warn('[llm] groq failed, falling back to gemini', e);
      }
    }
    if (hasGemini()) {
      return callGemini({ ...req, provider: 'gemini' });
    }
    return null;
  }

  if (hasGemini()) {
    return callGemini(req);
  }
  if (hasGroq() && !req.image) {
    return callGroq(req);
  }
  return null;
}

/** Parsea JSON con tolerancia a fences ```json ... ```. */
export function safeJsonParse<T = any>(text: string): T | null {
  if (!text) return null;
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/[\[{][\s\S]*[\]}]/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}
