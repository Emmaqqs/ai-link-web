import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import StoreClient from "./StoreClient";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export default async function StorePage({ params }: { params: { id: string } }) {
    const resolvedParams = await Promise.resolve(params);
    const negocioId = resolvedParams.id;

    // Fetch Business Info with new fields
    const { data: business, error: businessError } = await supabaseAdmin
        .from("perfiles_negocio")
        .select("*")
        .eq("id", negocioId)
        .single();

    if (businessError || !business) return notFound();

    // Fetch all completed products for this business
    const { data: products } = await supabaseAdmin
        .from("inventario_ia")
        .select("*")
        .eq("negocio_id", negocioId)
        .eq("estado", "completado")
        .order("created_at", { ascending: false });

    return <StoreClient business={business} products={products || []} />;
}

