export interface ClientAiCacheRecord<T = unknown> {
    fingerprint: string;
    generatedAt: string;
    expiresAt: string;
    data: T;
}

function storageKey(feature: string, businessId: string, range: string) {
    return `ai-link:${feature}:${businessId}:${range}`;
}

export function buildClientAiCacheKey(feature: string, businessId: string, range: string) {
    return storageKey(feature, businessId, range);
}

export function readClientAiCache<T>(key: string): ClientAiCacheRecord<T> | null {
    if (typeof window === "undefined") return null;

    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;

        const record = JSON.parse(raw) as ClientAiCacheRecord<T>;
        if (!record?.expiresAt || Date.now() > new Date(record.expiresAt).getTime()) {
            window.localStorage.removeItem(key);
            return null;
        }

        return record;
    } catch {
        return null;
    }
}

export function writeClientAiCache<T>(key: string, record: ClientAiCacheRecord<T>) {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(key, JSON.stringify(record));
    } catch {
        // Ignore quota / serialization issues.
    }
}
