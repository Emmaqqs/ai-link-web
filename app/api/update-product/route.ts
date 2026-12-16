import { createClient } from "@supabase/supabase-js";
import { NextResponse } from 'next/server';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export async function POST(req: Request) {
    try {
        const { id, newPrice, newDescription, imageUrl, newName } = await req.json();

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 });
        }

        // Generate new Cloudinary asset URL with new price
        let newAssetUrl = undefined;
        if (newPrice && imageUrl) {
            const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
            const priceText = encodeURIComponent(newPrice || '$0.00');
            newAssetUrl = `https://res.cloudinary.com/${cloudName}/image/fetch/w_1024,f_webp,q_auto/co_white,l_text:Arial_80_bold:${priceText}/fl_layer_apply,g_south_east,x_40,y_40/${imageUrl}`;
        }

        // Build update payload dynamically
        const updatePayload: any = {};
        if (newPrice) updatePayload.precio_original = parseFloat(newPrice.replace(/[^0-9.-]+/g, ""));
        if (newDescription) updatePayload.copy_generado = newDescription;
        if (newAssetUrl) updatePayload.asset_renderizado_url = newAssetUrl;
        if (newName !== undefined) updatePayload.metadata_ia = { nombre_producto: newName };
        if (imageUrl) updatePayload.imagen_original_url = imageUrl;

        const { data, error } = await supabaseAdmin
            .from("inventario_ia")
            .update(updatePayload)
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
