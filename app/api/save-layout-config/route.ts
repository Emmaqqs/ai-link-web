import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export async function POST(req: Request) {
    try {
        const authHeader = req.headers.get("Authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }
        const token = authHeader.slice(7);

        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !user) {
            return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });
        }

        const { rubro, layout_config } = await req.json();

        const updatePayload: Record<string, unknown> = { rubro, layout_config };
        if (layout_config?.accent) updatePayload.color_marca = layout_config.accent;

        const { data, error } = await supabaseAdmin
            .from("perfiles_negocio")
            .update(updatePayload)
            .eq("owner_id", user.id)
            .select("id")
            .single();

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        if (!data) return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });

        return NextResponse.json({ ok: true });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
