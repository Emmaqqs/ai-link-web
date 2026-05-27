import { createHash } from "crypto";

export type AiFeatureName = "diagnostico_ventas" | "smart_insights";

export interface AiCacheRow {
    id: string;
    feature: AiFeatureName;
    negocio_id: string;
    request_hash: string;
    request_payload: Record<string, unknown>;
    request_summary: Record<string, unknown>;
    response_markdown: string;
    comparison_summary: string | null;
    previous_cache_id: string | null;
    generated_at: string;
    expires_at: string;
}

function normalize(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(normalize);
    }

    if (value && typeof value === "object") {
        return Object.keys(value as Record<string, unknown>)
            .sort()
            .reduce<Record<string, unknown>>((acc, key) => {
                acc[key] = normalize((value as Record<string, unknown>)[key]);
                return acc;
            }, {});
    }

    return value;
}

function stableStringify(value: unknown) {
    return JSON.stringify(normalize(value));
}

export function createAiRequestHash(feature: AiFeatureName, payload: unknown) {
    return createHash("sha256").update(stableStringify({ feature, payload })).digest("hex");
}

export function isCacheFresh(expiresAt: string | null | undefined) {
    if (!expiresAt) return false;
    return new Date(expiresAt).getTime() > Date.now();
}

function formatDelta(previous: number, current: number) {
    const delta = current - previous;
    const sign = delta > 0 ? "+" : "";
    const percent = previous !== 0 ? ` (${sign}${((delta / previous) * 100).toFixed(1)}%)` : "";
    return `${previous} → ${current} (${sign}${delta}${percent})`;
}

export function buildComparisonSummary(
    previousSummary: Record<string, unknown> | null | undefined,
    currentSummary: Record<string, unknown> | null | undefined
) {
    if (!previousSummary || !currentSummary) {
        return null;
    }

    const parts: string[] = [];

    const numericFields: Array<{ key: string; label: string }> = [
        { key: "totalClicks", label: "Clicks" },
        { key: "totalLeads", label: "Leads" },
        { key: "conversionPct", label: "Conversión" },
        { key: "inventoryCount", label: "Inventario" },
        { key: "activeItems", label: "Items activos" },
        { key: "topItemClicks", label: "Clicks del top" },
    ];

    for (const field of numericFields) {
        const previousValue = previousSummary[field.key];
        const currentValue = currentSummary[field.key];

        if (typeof previousValue === "number" && typeof currentValue === "number" && previousValue !== currentValue) {
            parts.push(`${field.label}: ${formatDelta(previousValue, currentValue)}`);
        }
    }

    const previousTopItem = previousSummary.topItemName;
    const currentTopItem = currentSummary.topItemName;
    if (typeof previousTopItem === "string" && typeof currentTopItem === "string" && previousTopItem !== currentTopItem) {
        parts.push(`Artículo top: ${previousTopItem} → ${currentTopItem}`);
    }

    if (parts.length === 0) {
        return "Sin cambios relevantes vs. la última ejecución.";
    }

    return parts.join(" · ");
}

export async function getFreshAiCache(client: any, feature: AiFeatureName, negocioId: string, requestHash: string) {
    const nowIso = new Date().toISOString();
    const { data, error } = await client
        .from("ai_report_cache")
        .select("*")
        .eq("feature", feature)
        .eq("negocio_id", negocioId)
        .eq("request_hash", requestHash)
        .gt("expires_at", nowIso)
        .order("generated_at", { ascending: false })
        .limit(1);

    if (error) throw error;
    return data?.[0] ?? null;
}

export async function getLatestFreshAiCache(client: any, feature: AiFeatureName, negocioId: string) {
    const { data, error } = await client
        .from("ai_report_cache")
        .select("*")
        .eq("feature", feature)
        .eq("negocio_id", negocioId)
        .gt("expires_at", new Date().toISOString())
        .order("generated_at", { ascending: false })
        .limit(1);

    if (error) throw error;
    return data?.[0] ?? null;
}

export async function getLatestAiCache(client: any, feature: AiFeatureName, negocioId: string) {
    const { data, error } = await client
        .from("ai_report_cache")
        .select("*")
        .eq("feature", feature)
        .eq("negocio_id", negocioId)
        .order("generated_at", { ascending: false })
        .limit(1);

    if (error) throw error;
    return data?.[0] ?? null;
}

export async function storeAiCache(
    client: any,
    params: {
        feature: AiFeatureName;
        negocioId: string;
        requestHash: string;
        requestPayload: Record<string, unknown>;
        requestSummary: Record<string, unknown>;
        responseMarkdown: string;
        comparisonSummary: string | null;
        previousCacheId: string | null;
    }
) {
    const { data, error } = await client
        .from("ai_report_cache")
        .insert({
            feature: params.feature,
            negocio_id: params.negocioId,
            request_hash: params.requestHash,
            request_payload: params.requestPayload,
            request_summary: params.requestSummary,
            response_markdown: params.responseMarkdown,
            comparison_summary: params.comparisonSummary,
            previous_cache_id: params.previousCacheId,
        })
        .select("*")
        .single();

    if (error) throw error;
    return data as AiCacheRow;
}
