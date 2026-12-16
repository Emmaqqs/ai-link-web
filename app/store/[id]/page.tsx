import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import StoreClient from "./StoreClient";

export const dynamic = "force-dynamic";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export default async function StorePage({ params }: { params: { id: string } }) {
    const resolvedParams = await Promise.resolve(params);
    const identifier = resolvedParams.id;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier);

    const businessQuery = supabaseAdmin
        .from("perfiles_negocio")
        .select("*")
        .limit(1);

    const { data: business, error: businessError } = isUuid
        ? await businessQuery.eq("id", identifier).single()
        : await businessQuery.eq("store_username", identifier).single();

    if (businessError || !business) return notFound();

    // Fetch all completed products for this business
    const { data: products } = await supabaseAdmin
        .from("inventario_ia")
        .select("*")
        .eq("negocio_id", business.id)
        .eq("estado", "completado")
        .order("created_at", { ascending: false });

    return <StoreClient business={business} products={products || []} storePath={`/store/${business.store_username || business.id}`} />;
}

