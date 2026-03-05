import { createClient } from "@supabase/supabase-js";
import { NextResponse } from 'next/server';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export async function POST(req: Request) {
    try {
        const { id, discountPercent = 20, durationHours = 24 } = await req.json();

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 });
        }

        // Fetch current product to merge metadata instead of overwriting it
        const { data: currentProduct, error: fetchError } = await supabaseAdmin
            .from("inventario_ia")
            .select("precio_original, metadata_ia")
            .eq("id", id)
            .single();

        if (fetchError) throw fetchError;

        const currentMetadata = currentProduct.metadata_ia || {};
        const originalPrice = parseFloat(currentProduct.precio_original);

        const discountedPriceNum = originalPrice - (originalPrice * (parseFloat(discountPercent) / 100));

        // Create expiration timestamp based on provided duration
        const expirationDate = new Date();
        expirationDate.setHours(expirationDate.getHours() + parseFloat(durationHours));

        const newMetadata = {
            ...currentMetadata,
            flash_sale_active: true,
            flash_sale_price: discountedPriceNum,
            flash_sale_discount: parseFloat(discountPercent),
            flash_sale_expires_at: expirationDate.toISOString(),
        };

        const { data, error } = await supabaseAdmin
            .from("inventario_ia")
            .update({
                metadata_ia: newMetadata
            })
            .eq("id", id)
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({
            success: true,
            data
        });

    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
