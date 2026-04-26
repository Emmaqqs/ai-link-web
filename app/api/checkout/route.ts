import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

// Initialize Stripe (requires STRIPE_SECRET_KEY in .env.local)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
    apiVersion: "2025-02-24.acacia" as any,
});

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { items, negocioId, customerName, customerContact } = body;

        if (!items || !negocioId) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // Fetch business info to check stripe config
        const { data: business } = await supabaseAdmin
            .from("perfiles_negocio")
            .select("*")
            .eq("id", negocioId)
            .single();

        if (!business) {
            return NextResponse.json({ error: "Store not found" }, { status: 404 });
        }

        const stripeAccountId = business.stripe_config?.account_id;

        // Calculate total
        const total = items.reduce((acc: number, item: any) => acc + (item.precio * item.cantidad), 0);

        // 1. Create Order in DB as pending
        const { data: order, error: orderError } = await supabaseAdmin
            .from("pedidos")
            .insert([{
                negocio_id: negocioId,
                cliente_nombre: customerName || "Anónimo",
                cliente_contacto: customerContact || "",
                items: items,
                total: total,
                estado: "pendiente",
                metodo_pago: "stripe"
            }])
            .select()
            .single();

        if (orderError) throw orderError;

        // 2. Create Stripe Checkout Session
        const line_items = items.map((item: any) => ({
            price_data: {
                currency: "mxn",
                product_data: {
                    name: item.nombre,
                    images: item.imagen ? [item.imagen] : [],
                },
                unit_amount: Math.round(item.precio * 100),
            },
            quantity: item.cantidad,
        }));

        const storeUrl = `${req.headers.get("origin")}/store/${business.store_username}`;

        const sessionConfig: Stripe.Checkout.SessionCreateParams = {
            payment_method_types: ["card"],
            line_items,
            mode: "payment",
            success_url: `${storeUrl}?success=true`,
            cancel_url: `${storeUrl}?canceled=true`,
            client_reference_id: order.id,
            metadata: {
                negocio_id: negocioId,
                pedido_id: order.id
            }
        };

        // If they use Stripe Connect, we specify stripeAccount
        const requestOptions = stripeAccountId ? { stripeAccount: stripeAccountId } : undefined;

        const session = await stripe.checkout.sessions.create(sessionConfig, requestOptions);

        // 3. Log the pending payment
        await supabaseAdmin.from("pagos_stripe").insert([{
            negocio_id: negocioId,
            pedido_id: order.id,
            stripe_session_id: session.id,
            amount: total,
            status: "pending"
        }]);

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        console.error("Stripe Checkout Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
