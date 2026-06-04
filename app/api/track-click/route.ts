import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

// Server-only admin client — Supabase JS stays out of the public bundle.
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""
);

export async function POST(req: NextRequest) {
    try {
        const { inventarioId, canal } = await req.json();

        if (!inventarioId) {
            return Response.json({ error: "inventarioId is required" }, { status: 400 });
        }

        // Best-effort insert — analytics should never block the user flow
        await supabaseAdmin.from("metricas_clicks").insert([
            {
                inventario_id: inventarioId,
                navegador: req.headers.get("user-agent") ?? "unknown",
                canal_origen: canal ?? "qr_directo",
                ip_address: "IP protegida",
                pais: "Detectando...",
                ciudad: "Desconocida",
            },
        ]);

        return Response.json({ ok: true });
    } catch (err) {
        // Never surface internal errors to the client
        console.error("[track-click] Error:", err);
        return Response.json({ ok: false }, { status: 200 }); // 200 so client doesn't retry
    }
}
